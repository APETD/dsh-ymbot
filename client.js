// 浏览器半边：左侧栏入口 + 主区页面。
// 由 DSH 的 Client module loader 加载；id 必须等于包名。
window.__ModuleLoader__.load({
  id: '@apetd/dsh-ymbot',
  factory(require) {
    const React = require('react')
    const h = React.createElement

    const NS = 'ymbot'
    const PANEL_ID = 'ymbot'

    const dict = {
      zh: { panel: '猿媒BOT', title: '猿媒BOT 工作台', lead: '面板正在搭建中：这里是机器人、群聊和消息的位置。', hint: '下一版会在这里列出机器人、群聊和最近消息。' },
      en: { panel: 'YuanmeiBot', title: 'YuanmeiBot workspace', lead: 'The panel is under construction: robots, groups and messages land here.', hint: 'The next iteration lists your robots, groups and recent messages.' },
    }

    function SidebarIcon({ size }) {
      return h('svg', { width: size, height: size, viewBox: '0 0 24 24', 'aria-hidden': true },
        h('path', {
          d: 'M4 4h16a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H9l-5 4v-4H4a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2Z',
          fill: 'currentColor',
        }))
    }

    function Page({ t }) {
      return h('div', {
        style: { display: 'flex', flexDirection: 'column', gap: 12, flex: 1, overflow: 'auto', padding: '24px 32px' },
      },
        h('h1', { style: { fontSize: 20, fontWeight: 600, margin: 0 } }, t('title')),
        h('p', { style: { margin: 0, color: 'var(--dsw-alias-label-secondary, #666)' } }, t('lead')),
        h('div', {
          style: {
            marginTop: 8,
            padding: '16px 20px',
            borderRadius: 12,
            border: '1px dashed var(--dsw-alias-border-secondary, #ccc)',
            color: 'var(--dsw-alias-label-tertiary, #999)',
            fontSize: 13,
          },
        }, t('hint')))
    }

    return {
      inject: ['slots', 'locale'],
      apply(ctx) {
        ctx.effect(() => ctx.locale.register(NS, dict), 'ymbot: dictionaries')
        const t = ctx.locale.bind(NS)

        // 主区页面：key 必须与侧边栏 id 一致，点击时才切得过去。
        ctx.slots.inject('main', () =>
          ctx.slots.register({ name: 'main', key: PANEL_ID, locale: NS }, Page))

        // 左侧栏入口：这个槽只渲染图标，文字来自 label。
        ctx.slots.inject('sidebar.panellist', () =>
          ctx.slots.register({
            name: 'sidebar.panellist',
            id: PANEL_ID,
            order: 1,
            label: () => t('panel'),
            locale: NS,
          }, SidebarIcon))
      },
    }
  },
})
