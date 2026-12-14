// 猿媒BOT 工作台（DSH-YMBOT）Host 半边。
//
// 工具由 cordis.patch.yml 里的 MCP 客户端行提供，名字形如 mcp__<serverName>__<tool>；
// 这里补三件 MCP 通道做不到的事：工作台语义提示、发送前确认、给面板用的数据接口。
//
// 契约：
//   - inject 声明依赖，缺任何一个就停在 PENDING；
//   - 所有注册都在构造期建立并挂到 ctx.effect 上，卸载时逆序撤销；
//   - 配置来自 cordis.patch.yml 该行的 config，非法值直接抛错让加载失败。
import {TypertRemoteService} from '@deepseek-ai/dsh-typert-protocol';
import {
  McpConnection,
  extractConversations,
  guideText,
  mapLimit,
  normalizeMessages,
  previewFrom,
  readMessagesArgs,
  resolveConfig,
  resolveRobot,
  sendTextArgs,
  sortConversations,
} from './lib.js';

const REMOTE_METHODS = '@deepseek-ai/dsh-typert-protocol/remote-methods';
const PREVIEW_CONCURRENCY = 24;

const MUTATING = new Set(['send_text', 'send_image', 'send_link', 'schedule_message', 'create_task', 'confirm_task', 'cancel_task']);

/**
 * Host 插件：工作台语义、发送确认，以及面板用的 Remote。
 */
export default class YmbotWorkspace extends TypertRemoteService {
  static inject = ['tools', 'systemPrompt', 'credentials'];

  constructor(ctx, config) {
    super(ctx, 'ymbot');
    const {serverName, guardSends} = resolveConfig(config);
    const prefix = `mcp__${serverName}__`;

    ctx.effect(
      () => ctx.systemPrompt.section({name: 'ymbot:workspace', order: 900, text: guideText(serverName)}),
      'dsh-ymbot.workspace-section',
    );

    if (!guardSends) return;

    ctx.effect(
      () =>
        ctx.on('tools/pre-execute', async (exec, next) => {
          const fullName = String(exec?.name ?? '');
          if (!fullName.startsWith(prefix)) return next();
          const tool = fullName.slice(prefix.length);
          if (!MUTATING.has(tool)) return next();
          const reason = `猿媒BOT：${tool} 会把消息发送到真实会话（群聊或私聊），且不可撤回。`;
          return {
            kind: 'ask',
            reason,
            displayReason: {
              en: `YuanmeiBot: ${tool} sends into a real conversation (group or direct) and cannot be undone.`,
              zh: reason,
            },
          };
        }),
      'dsh-ymbot.send-guard',
    );
  }

  /** 读凭据里的 MCP 令牌。 */
  async token() {
    const resolved = await this.ctx.credentials.resolve('YUANMEI_MCP_TOKEN');
    if (!resolved?.value) throw new Error('还没有配置 YUANMEI_MCP_TOKEN 凭据');
    return resolved.value;
  }

  /** 机器人列表（面板首屏）。 */
  async listRobots() {
    const client = new McpConnection(await this.token());
    const data = await client.call('whoami', {});
    const robots = (data?.data?.robots ?? []).map((robot) => ({
      id: robot.id,
      name: robot.name,
      mode: robot.mode,
      groups: robot.groups ?? 0,
      users: robot.users ?? 0,
    }));
    return {robots};
  }

  /**
   * 面板已经选好机器人时直接用 robotId 调接口，省掉一次 whoami；
   * 老调用方没传 robotId 时仍按原约定落到第一个机器人。
   */
  async targetRobot(client, robotId) {
    const wanted = typeof robotId === 'string' ? robotId.trim() : '';
    if (wanted !== '') return {id: wanted, name: ''};
    const who = await client.call('whoami', {});
    const robots = Array.isArray(who?.data?.robots) ? who.data.robots : [];
    const robot = resolveRobot(robots, '');
    return robot === null ? null : {id: robot.id, name: robot.name || ''};
  }

  /**
   * 某个机器人的群聊 + 私聊，附带最后一条消息用于预览、排序和“待回”标记。
   * robotId 省略时用该令牌的第一个机器人，保持老的调用方式可用。
   */
  async listGroups(robotId) {
    const client = new McpConnection(await this.token());
    const robot = await this.targetRobot(client, robotId);
    if (robot === null) return {robotId: null, robotName: '', groups: []};

    const conversationPayload = await client.call('list_conversations', {robot_id: robot.id});
    const robotName = robot.name || String(conversationPayload?.data?.robot ?? '');
    const entries = extractConversations(conversationPayload);
    const groups = await mapLimit(entries, PREVIEW_CONCURRENCY, async (entry) => {
      let last = null;
      try {
        const res = await client.call('read_messages', {
          robot_id: robot.id,
          conversation_id: entry.id,
          direction: 'all',
          limit: 1,
        });
        last = previewFrom(res?.data?.messages?.[0]);
      } catch {
        // 单个会话读不到最后一条时仍然保留它；真正无权访问/令牌失效会在上面的调用直接报错。
      }
      return {...entry, last};
    });

    return {robotId: robot.id, robotName, groups: sortConversations(groups)};
  }

  /**
   * 会话目录（先出名字，不等每个会话的最后一条消息）。
   * 面板拿到它就能先把完整会话列出来，再继续拉带预览的 listGroups。
   */
  async listGroupsQuick(robotId) {
    const client = new McpConnection(await this.token());
    const robot = await this.targetRobot(client, robotId);
    if (robot === null) return {robotId: null, robotName: '', groups: []};
    const conversationPayload = await client.call('list_conversations', {robot_id: robot.id});
    return {
      robotId: robot.id,
      robotName: robot.name || String(conversationPayload?.data?.robot ?? ''),
      groups: extractConversations(conversationPayload).map((entry) => ({...entry, last: null})),
    };
  }

  /** 某个会话的最近消息。 */
  async readMessages(conversationId, limit, robotId) {
    const client = new McpConnection(await this.token());
    const res = await client.call('read_messages', readMessagesArgs(conversationId, limit, robotId));
    return normalizeMessages(conversationId, res);
  }

  /** 往会话里发一条文本。 */
  async sendMessage(conversationId, content, robotId) {
    const args = sendTextArgs(conversationId, content, robotId);
    const client = new McpConnection(await this.token());
    const res = await client.call('send_text', args);
    if (res?.status !== true) throw new Error(res?.msg ?? '发送失败');
    return {conversationId: args.conversation_id, status: res?.data?.status ?? 'accepted'};
  }
}

Object.defineProperty(YmbotWorkspace.prototype, REMOTE_METHODS, {
  configurable: true,
  value: {
    version: 1,
    methods: [
      {method: 'listRobots', invocation: {kind: 'direct'}},
      {method: 'listGroups', invocation: {kind: 'direct'}},
      {method: 'listGroupsQuick', invocation: {kind: 'direct'}},
      {method: 'readMessages', invocation: {kind: 'direct'}},
      {method: 'sendMessage', invocation: {kind: 'direct'}},
    ],
  },
});
