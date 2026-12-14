// 猿媒BOT 工作台的 Host 工具层。
// 这里不依赖 DSH 服务，方便单独测试：最小 MCP 连接、会话归一化和消息参数校验。

export const PLUGIN_VERSION = '0.11.0';
export const MCP_URL = 'https://chatbot.apetd.com/mcp';

const MCP_PROTOCOL = '2025-06-18';

/** 限并发地跑一批异步任务。 */
export async function mapLimit(items, limit, task) {
  const results = new Array(items.length);
  let cursor = 0;
  const workers = Array.from({length: Math.min(limit, items.length)}, async () => {
    while (cursor < items.length) {
      const index = cursor;
      cursor += 1;
      results[index] = await task(items[index], index);
    }
  });
  await Promise.all(workers);
  return results;
}

/** 解析 JSON-RPC 响应；也接受 Streamable HTTP 的 SSE data 行。 */
export function parseRpcPayload(text) {
  const raw = String(text ?? '').trim();
  if (raw === '') return {};
  try {
    return JSON.parse(raw);
  } catch {
    // 不是普通 JSON，继续按 SSE 解析。
  }
  const parts = raw
    .split(/\r?\n/)
    .filter((line) => line.startsWith('data:'))
    .map((line) => line.slice(5).trim())
    .filter((line) => line !== '' && line !== '[DONE]');
  for (let index = parts.length - 1; index >= 0; index -= 1) {
    try {
      return JSON.parse(parts[index]);
    } catch {
      // 继续找上一条 data。
    }
  }
  throw new Error(`MCP 响应无法解析：${raw.slice(0, 160)}`);
}

/**
 * 一次操作复用一个 MCP 连接：先 initialize，再并发调用工具。
 * 服务端没有返回 mcp-session-id 时也能工作（猿媒BOT 是无状态端点）。
 */
export class McpConnection {
  constructor(token) {
    this.token = token;
    this.sessionId = undefined;
    this.ready = null;
    this.nextId = 1;
  }

  async post(body) {
    const headers = {
      'content-type': 'application/json',
      accept: 'application/json, text/event-stream',
      authorization: `Bearer ${this.token}`,
    };
    if (this.sessionId) headers['mcp-session-id'] = this.sessionId;
    const response = await fetch(MCP_URL, {method: 'POST', headers, body: JSON.stringify(body)});
    const text = await response.text();
    if (!response.ok) throw new Error(`MCP HTTP ${response.status}: ${text.slice(0, 200)}`);
    const sessionId = response.headers.get('mcp-session-id');
    if (sessionId) this.sessionId = sessionId;
    return text;
  }

  async start() {
    if (this.ready === null) {
      this.ready = (async () => {
        const initText = await this.post({
          jsonrpc: '2.0',
          id: this.nextId++,
          method: 'initialize',
          params: {
            protocolVersion: MCP_PROTOCOL,
            capabilities: {},
            clientInfo: {name: 'dsh-ymbot', version: PLUGIN_VERSION},
          },
        });
        const init = parseRpcPayload(initText);
        if (init.error !== undefined) throw new Error(init.error.message ?? JSON.stringify(init.error));
        await this.post({jsonrpc: '2.0', method: 'notifications/initialized'});
      })().catch((error) => {
        this.ready = null;
        throw error;
      });
    }
    await this.ready;
  }

  /** 调用一个工具，返回 text 内容里解析出的 JSON 或 structuredContent。 */
  async call(name, args) {
    await this.start();
    const callText = await this.post({
      jsonrpc: '2.0',
      id: this.nextId++,
      method: 'tools/call',
      params: {name, arguments: args ?? {}},
    });
    const payload = parseRpcPayload(callText);
    if (payload.error !== undefined) throw new Error(payload.error.message ?? JSON.stringify(payload.error));
    const result = payload.result;
    const content = Array.isArray(result?.content) ? result.content : [];
    const textPart = content.find((part) => part?.type === 'text');
    if (textPart === undefined) return result?.structuredContent ?? result;
    try {
      return JSON.parse(textPart.text);
    } catch {
      return {text: textPart.text};
    }
  }
}

function firstText(...values) {
  for (const value of values) {
    if (typeof value === 'string' && value.trim() !== '') return value.trim();
  }
  return '';
}

/** 列表里最后一条消息：只保留预览需要的字段。 */
export function previewFrom(message) {
  if (message === null || message === undefined) return null;
  return {
    content: String(message.content ?? '')
      .replace(/\s+/g, ' ')
      .trim()
      .slice(0, 80),
    time: message.time ?? message.created_at ?? '',
    direction: message.direction === 'out' ? 'out' : 'in',
    sender: firstText(message.sender_name, message.sender),
  };
}

/** 把 list_conversations 的群聊 + 私聊合并成统一会话列表。 */
export function extractConversations(payload) {
  const data = payload?.data ?? {};
  const groups = Array.isArray(data.groups) ? data.groups : [];
  const users = Array.isArray(data.users) ? data.users : [];
  const items = [];
  const seen = new Set();
  const push = (raw, kind) => {
    const id = String(raw?.conversation_id ?? '').trim();
    if (id === '' || seen.has(id)) return;
    seen.add(id);
    const name =
      kind === 'direct'
        ? firstText(raw.remark, raw.name, raw.nickname, raw.username, raw.realname, id)
        : firstText(raw.name, raw.nickname, id);
    items.push({id, name, kind});
  };
  for (const group of groups) push(group, 'group');
  for (const user of users) push(user, 'direct');
  return items;
}

export function resolveRobot(robots, robotId) {
  if (!Array.isArray(robots) || robots.length === 0) return null;
  if (!robotId) return robots[0];
  const robot = robots.find((item) => item.id === robotId);
  if (robot === undefined) throw new Error('找不到该机器人，或当前令牌无权访问它');
  return robot;
}

/** 按最后一条消息排序；没有消息的会话排最后，再按名称稳定排序。 */
export function sortConversations(conversations) {
  const stampOf = (item) => {
    const stamp = item?.last ? Date.parse(item.last.time) : Number.NaN;
    return Number.isFinite(stamp) ? stamp : 0;
  };
  return [...conversations].sort((a, b) => {
    const diff = stampOf(b) - stampOf(a);
    if (diff !== 0) return diff;
    return String(a.name).localeCompare(String(b.name), 'zh-Hans-CN');
  });
}

export function clampLimit(limit, fallback = 20, max = 100) {
  const value = typeof limit === 'number' && Number.isFinite(limit) ? Math.trunc(limit) : fallback;
  return Math.max(1, Math.min(max, value));
}

export function readMessagesArgs(conversationId, limit, robotId) {
  const id = String(conversationId ?? '').trim();
  if (id === '') throw new Error('缺少会话 ID');
  const args = {conversation_id: id, direction: 'all', limit: clampLimit(limit)};
  if (typeof robotId === 'string' && robotId !== '') args.robot_id = robotId;
  return args;
}

export function sendTextArgs(conversationId, content, robotId) {
  const id = String(conversationId ?? '').trim();
  if (id === '') throw new Error('缺少会话 ID');
  const text = String(content ?? '').trim();
  if (text === '') throw new Error('消息内容不能为空');
  const args = {conversation_id: id, content: text};
  if (typeof robotId === 'string' && robotId !== '') args.robot_id = robotId;
  return args;
}

/** 统一 read_messages 的字段差异。 */
export function normalizeMessages(conversationId, res) {
  const raw = Array.isArray(res?.data?.messages) ? res.data.messages : [];
  return {
    conversationId,
    messages: raw.map((message, index) => ({
      id: message.id ?? message.msg_id ?? String(index),
      sender: message.sender_name ?? message.sender ?? message.from ?? message.nickname ?? '',
      direction: message.direction === 'out' ? 'out' : 'in',
      type: message.msgtype ?? 'text',
      content: message.content ?? message.text ?? message.body ?? '',
      time: message.time ?? message.timestamp ?? message.created_at ?? message.send_time ?? '',
    })),
  };
}

const DEFAULTS = {serverName: 'ymbot', guardSends: true};

/** 读并校验本行配置。 */
export function resolveConfig(config) {
  const raw = config && typeof config === 'object' ? config : {};
  const serverName = raw.serverName === undefined ? DEFAULTS.serverName : raw.serverName;
  if (typeof serverName !== 'string' || !/^[A-Za-z0-9_-]{1,32}$/.test(serverName)) {
    throw new Error(`dsh-ymbot: serverName 必须是 1–32 位的字母、数字、下划线或连字符，收到 ${JSON.stringify(serverName)}`);
  }
  const guardSends = raw.guardSends === undefined ? DEFAULTS.guardSends : raw.guardSends;
  if (typeof guardSends !== 'boolean') {
    throw new Error(`dsh-ymbot: guardSends 必须是布尔值，收到 ${JSON.stringify(guardSends)}`);
  }
  return {serverName, guardSends};
}

export function guideText(serverName) {
  return [
    '当前工作空间通过猿媒BOT 连接企业微信群，工具名以 mcp__' + serverName + '__ 开头。',
    '- 群聊会话 ID 以 R: 开头，私聊以 S: 开头；发送前先用 list_robots 或 list_conversations 确认目标会话。',
    '- 同一令牌可能绑定多个机器人；调用 read_messages、send_text 等工具时按目标机器人传 robot_id，未指定时服务端用第一个。',
    '- 发送类工具发出的消息会进入真实客户群且不可撤回，执行前必须取得用户明确同意。',
    '- 发送返回 pending/accepted 只表示已入队，不代表已送达；需要终态时查询发送状态或等待回调。',
  ].join('\n');
}
