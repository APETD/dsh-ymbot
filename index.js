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
  static inject = ['tools', 'systemPrompt']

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

  /** 面板第一版用的演示数据；下一步换成真实 MCP 调用。 */
  listRobots() {
    return {
      robots: [
        { id: 'demo-1', name: '二哈同学', mode: 'live', groups: 51, users: 61 },
      ],
      demo: true,
    }
  }
}

Object.defineProperty(YmbotWorkspace.prototype, REMOTE_METHODS, {
  configurable: true,
  value: { version: 1, methods: [{ method: 'listRobots', invocation: { kind: 'direct' } }] },
})
