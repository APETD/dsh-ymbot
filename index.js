// 猿媒BOT 工作台（DSH-YMBOT）Host 半边。
//
// 工具本身由 cordis.patch.yml 里的 MCP 客户端行提供，名字形如 mcp__<serverName>__<tool>；
// 这里只补 MCP 通道做不到的两件事：工作台语义提示、发送类动作前的确认。
//
// 契约：
//   - 只依赖 tools 与 systemPrompt 两个服务，缺任何一个就停在 PENDING，不带着半个能力启动；
//   - 所有注册都在 apply 内建立并挂到 ctx.effect 上，卸载或热重载时按注册顺序逆序撤销；
//   - 配置来自 cordis.patch.yml 该行的 config，非法值直接抛错让加载失败，不做静默兜底。

export const name = 'dsh-ymbot'

export const inject = ['tools', 'systemPrompt']

const DEFAULTS = {
  serverName: 'ymbot',
  guardSends: true,
}

// 真正会把消息发出去的动作；读消息、列机器人这类不拦。
const MUTATING = new Set([
  'send_text',
  'send_image',
  'send_link',
  'schedule_message',
  'create_task',
  'confirm_task',
  'cancel_task',
])

const GUIDE = [
  '当前工作空间通过猿媒BOT 连接企业微信群，工具名以 mcp__' + DEFAULTS.serverName + '__ 开头。',
  '- 群聊会话 ID 以 R: 开头，私聊以 S: 开头；发送前先用 list_robots 或 list_conversations 确认目标会话。',
  '- 发送类工具发出的消息会进入真实客户群且不可撤回，执行前必须取得用户明确同意。',
  '- 发送返回 pending/accepted 只表示已入队，不代表已送达；需要终态时查询发送状态或等待回调。',
].join('\n')

/**
 * 读取并校验本行的配置。
 * @param {unknown} config - cordis.patch.yml 中该行的 config。
 * @returns {{serverName: string, guardSends: boolean}}
 */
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

/**
 * 插件入口。
 * @param {import('@deepseek-ai/cordis').Context} ctx
 * @param {unknown} config
 */
export function apply(ctx, config) {
  const { serverName, guardSends } = resolveConfig(config)
  const prefix = `mcp__${serverName}__`

  // 语义提示：section 注册即 effect，插件卸载时自动撤下。
  ctx.effect(
    () =>
      ctx.systemPrompt.section({
        name: 'ymbot:workspace',
        order: 900,
        text: GUIDE.replace(DEFAULTS.serverName, serverName),
      }),
    'dsh-ymbot.workspace-section',
  )

  if (!guardSends) return

  // 发送前确认：tools/pre-execute 是 allow / deny / ask 的 waterfall，
  // 不属于本命名空间的调用一律 next() 交给下游，不能悄悄认领。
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
