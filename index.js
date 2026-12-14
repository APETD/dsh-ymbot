// 猿媒BOT 工作台（DSH-YMBOT）Host 半边。
//
// 工具由 cordis.patch.yml 里的 MCP 客户端行提供，名字形如 mcp__<serverName>__<tool>；
// 这里补三件 MCP 通道做不到的事：工作台语义提示、发送前确认、给面板用的数据接口。
//
// 契约：
//   - inject 声明依赖，缺任何一个就停在 PENDING；
//   - 所有注册都在构造期建立并挂到 ctx.effect 上，卸载时逆序撤销；
//   - 配置来自 cordis.patch.yml 该行的 config，非法值直接抛错让加载失败。
import { TypertRemoteService } from '@deepseek-ai/dsh-typert-protocol'

const REMOTE_METHODS = '@deepseek-ai/dsh-typert-protocol/remote-methods'

const MCP_URL = 'https://chatbot.apetd.com/mcp'

/** 限并发地跑一批异步任务。 */
async function mapLimit(items, limit, task) {
  const results = new Array(items.length)
  let cursor = 0
  const workers = Array.from({ length: Math.min(limit, items.length) }, async () => {
    while (cursor < items.length) {
      const index = cursor
      cursor += 1
      results[index] = await task(items[index], index)
    }
  })
  await Promise.all(workers)
  return results
}
const MCP_PROTOCOL = '2025-06-18'

/** 发一次 JSON-RPC POST，返回解析后的响应体与 session 头。 */
async function rpc(token, body, sessionId) {
  const headers = {
    'content-type': 'application/json',
    accept: 'application/json, text/event-stream',
    authorization: `Bearer ${token}`,
  }
  if (sessionId !== undefined) headers['mcp-session-id'] = sessionId
  const response = await fetch(MCP_URL, { method: 'POST', headers, body: JSON.stringify(body) })
  const text = await response.text()
  if (!response.ok) throw new Error(`MCP HTTP ${response.status}: ${text.slice(0, 200)}`)
  return { response, text, sessionId: response.headers.get('mcp-session-id') ?? sessionId }
}

/** 建立会话并调用一个工具，返回工具结果的 JSON。 */
async function callTool(token, name, args) {
  let sessionId
  const init = await rpc(token, {
    jsonrpc: '2.0', id: 1, method: 'initialize',
    params: { protocolVersion: MCP_PROTOCOL, capabilities: {}, clientInfo: { name: 'dsh-ymbot', version: '0.5.0' } },
  })
  sessionId = init.sessionId
  await rpc(token, { jsonrpc: '2.0', method: 'notifications/initialized' }, sessionId)
  const call = await rpc(token, {
    jsonrpc: '2.0', id: 2, method: 'tools/call',
    params: { name, arguments: args ?? {} },
  }, sessionId)
  const payload = JSON.parse(call.text)
  if (payload.error !== undefined) throw new Error(payload.error.message ?? JSON.stringify(payload.error))
  const content = payload.result?.content ?? []
  const textPart = content.find((part) => part && part.type === 'text')
  if (textPart === undefined) return payload.result
  try { return JSON.parse(textPart.text) } catch { return { text: textPart.text } }
}
export const name = 'dsh-ymbot'

const DEFAULTS = {
  serverName: 'ymbot',
  guardSends: true,
}

const MUTATING = new Set([
  'send_text',
  'send_image',
  'send_link',
  'schedule_message',
  'create_task',
  'confirm_task',
  'cancel_task',
])

/** 读并校验本行配置。 */
function resolveConfig(config) {
  const raw = config && typeof config === 'object' ? config : {}
  const serverName = raw.serverName === undefined ? DEFAULTS.serverName : raw.serverName
  if (typeof serverName !== 'string' || !/^[A-Za-z0-9_-]{1,32}$/.test(serverName)) {
    throw new Error(`dsh-ymbot: serverName 必须是 1–32 位的字母、数字、下划线或连字符，收到 ${JSON.stringify(serverName)}`)
  }
  const guardSends = raw.guardSends === undefined ? DEFAULTS.guardSends : raw.guardSends
  if (typeof guardSends !== 'boolean') {
    throw new Error(`dsh-ymbot: guardSends 必须是布尔值，收到 ${JSON.stringify(guardSends)}`)
  }
  return { serverName, guardSends }
}

function guideText(serverName) {
  return [
    '当前工作空间通过猿媒BOT 连接企业微信群，工具名以 mcp__' + serverName + '__ 开头。',
    '- 群聊会话 ID 以 R: 开头，私聊以 S: 开头；发送前先用 list_robots 或 list_conversations 确认目标会话。',
    '- 发送类工具发出的消息会进入真实客户群且不可撤回，执行前必须取得用户明确同意。',
    '- 发送返回 pending/accepted 只表示已入队，不代表已送达；需要终态时查询发送状态或等待回调。',
  ].join('\n')
}

/**
 * Host 插件：工作台语义、发送确认，以及面板用的 Remote。
 */
export default class YmbotWorkspace extends TypertRemoteService {
  static inject = ['tools', 'systemPrompt', 'credentials']

  constructor(ctx, config) {
    super(ctx, 'ymbot')
    const { serverName, guardSends } = resolveConfig(config)
    const prefix = `mcp__${serverName}__`

    ctx.effect(
      () => ctx.systemPrompt.section({ name: 'ymbot:workspace', order: 900, text: guideText(serverName) }),
      'dsh-ymbot.workspace-section',
    )

    if (!guardSends) return

    ctx.effect(
      () =>
        ctx.on('tools/pre-execute', async (exec, next) => {
          const fullName = String(exec?.name ?? '')
          if (!fullName.startsWith(prefix)) return next()
          const tool = fullName.slice(prefix.length)
          if (!MUTATING.has(tool)) return next()
          const reason = `猿媒BOT：${tool} 会把消息发送到真实客户群，且不可撤回。`
          return {
            kind: 'ask',
            reason,
            displayReason: {
              en: `YuanmeiBot: ${tool} sends into a real customer group and cannot be undone.`,
              zh: reason,
            },
          }
        }),
      'dsh-ymbot.send-guard',
    )
  }

  /** 读凭据里的 MCP 令牌。 */
  async token() {
    const resolved = await this.ctx.credentials.resolve('YUANMEI_MCP_TOKEN')
    if (!resolved?.value) throw new Error('还没有配置 YUANMEI_MCP_TOKEN 凭据')
    return resolved.value
  }

  /** 机器人列表（面板首屏）。 */
  async listRobots() {
    const data = await callTool(await this.token(), 'whoami', {})
    const robots = (data?.data?.robots ?? []).map((robot) => ({
      id: robot.id,
      name: robot.name,
      mode: robot.mode,
      groups: robot.groups ?? 0,
      users: robot.users ?? 0,
    }))
    return { robots }
  }

  /** 群聊与私聊列表，附带最后一条消息用于排序和“待回”标记。 */
  async listGroups() {
    const token = await this.token()
    const who = await callTool(token, 'whoami', {})
    const robot = who?.data?.robots?.[0]
    const conv = await callTool(token, 'list_conversations', robot ? { robot_id: robot.id } : {})
    const raw = conv?.data?.groups ?? []

    const groups = await mapLimit(raw, 6, async (group) => {
      const id = String(group.conversation_id ?? '')
      let last = null
      try {
        const res = await callTool(token, 'read_messages', { conversation_id: id, direction: 'all', limit: 1 })
        const message = res?.data?.messages?.[0]
        if (message !== undefined) {
          last = {
            content: String(message.content ?? '').slice(0, 80),
            time: message.time ?? message.created_at ?? '',
            direction: message.direction === 'out' ? 'out' : 'in',
            sender: message.sender_name ?? message.sender ?? '',
          }
        }
      } catch {
        last = null
      }
      return {
        id,
        name: group.name || group.nickname || id,
        kind: id.startsWith('S:') ? 'direct' : 'group',
        last,
      }
    })

    groups.sort((a, b) => {
      const ta = a.last === null ? 0 : Number(new Date(a.last.time)) || 0
      const tb = b.last === null ? 0 : Number(new Date(b.last.time)) || 0
      return tb - ta
    })

    return { groups }
  }
  /** 某个会话的最近消息。 */
  async readMessages(conversationId, limit) {
    const res = await callTool(await this.token(), 'read_messages', {
      conversation_id: conversationId,
      direction: 'all',
      limit: typeof limit === 'number' ? limit : 20,
    })
    const messages = (res?.data?.messages ?? []).map((message, index) => ({
      id: message.id ?? message.msg_id ?? String(index),
      sender: message.sender_name ?? message.sender ?? message.from ?? message.nickname ?? '',
      direction: message.direction === 'out' ? 'out' : 'in',
      type: message.msgtype ?? 'text',
      content: message.content ?? message.text ?? message.body ?? '',
      time: message.time ?? message.timestamp ?? message.created_at ?? message.send_time ?? '',
    }))
    return { conversationId, messages }
  }

  /** 往会话里发一条文本。 */
  async sendMessage(conversationId, content) {
    const text = String(content ?? '').trim()
    if (text === '') throw new Error('消息内容不能为空')
    const res = await callTool(await this.token(), 'send_text', { conversation_id: conversationId, content: text })
    if (res?.status !== true) throw new Error(res?.msg ?? '发送失败')
    return { conversationId, status: res?.data?.status ?? 'accepted' }
  }
}

Object.defineProperty(YmbotWorkspace.prototype, REMOTE_METHODS, {
  configurable: true,
  value: {
    version: 1,
    methods: [
      { method: 'listRobots', invocation: { kind: 'direct' } },
      { method: 'listGroups', invocation: { kind: 'direct' } },
      { method: 'readMessages', invocation: { kind: 'direct' } },
      { method: 'sendMessage', invocation: { kind: 'direct' } },
    ],
  },
})