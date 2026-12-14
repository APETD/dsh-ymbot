// 浏览器半边：左侧栏入口 + 主区页面。
window.__ModuleLoader__.load({
  id: '@apetd/dsh-ymbot',
  factory(require) {
    const React = require('react')
    const h = React.createElement

    const NS = 'ymbot'
    const PANEL_ID = 'ymbot'

    const dict = {
      zh: {
        panel: '猿媒BOT',
        title: '猿媒BOT 工作台',
        loading: '正在读取机器人…',
        empty: '还没有连接任何机器人。',
        error: '读取失败',
        demo: '这是演示数据，下一步接真实接口。',
        retry: '重试',
      },
      en: {
        panel: 'YuanmeiBot',
        title: 'YuanmeiBot workspace',
        loading: 'Loading bots…',
        empty: 'No bot connected yet.',
        error: 'Failed to load',
        demo: 'Demo data; the real API is next.',
        retry: 'Retry',
      },
    }

    // apply 里挂载完成后写入，页面通过它调用 Host。
    const bridge = { api: null, error: null }

    // Remote 贡献对象直接内联，避免客户端模块表要额外提供 <pkg>/remote 这个子模块。
    const contribution = {
      package: '@apetd/dsh-ymbot',
      descriptors: [
        {
          id: '@apetd/dsh-ymbot#ymbot/listRobots',
          service: 'ymbot',
          namespace: 'ymbot',
          method: 'listRobots',
          description: '列出这个工作空间连接着的机器人。',
          invocation: { kind: 'direct' },
          parameters: [],
          result: { mode: 'src-json' },
          invoke(remote) {
            const receiver = Reflect.get(remote, 'ymbot')
            const call = Reflect.get(receiver, 'listRobots')
            return call.apply(receiver, [])
          },
        },
      ],
      methods: {
        'ymbot/listRobots': {
          invoke(remote) {
            const receiver = Reflect.get(remote, 'ymbot')
            const call = Reflect.get(receiver, 'listRobots')
            return call.apply(receiver, [])
          },
        },
      },
    }


    function SidebarIcon({ size }) {
      return h('svg', { width: size, height: size, viewBox: '0 0 24 24', 'aria-hidden': true, fill: 'none' },
        h('path', {
          d: 'M5 5.5h14a1.5 1.5 0 0 1 1.5 1.5v8a1.5 1.5 0 0 1-1.5 1.5h-6.2L8 20.2V16.5H5A1.5 1.5 0 0 1 3.5 15V7A1.5 1.5 0 0 1 5 5.5Z',
          stroke: 'currentColor', strokeWidth: 1.6, strokeLinejoin: 'round',
        }),
        h('circle', { cx: 8.5, cy: 11, r: 1.1, fill: 'currentColor' }),
        h('circle', { cx: 12, cy: 11, r: 1.1, fill: 'currentColor' }),
        h('circle', { cx: 15.5, cy: 11, r: 1.1, fill: 'currentColor' }))
    }

    function Card({ children }) {
      return h('div', {
        style: {
          padding: '14px 16px',
          borderRadius: 12,
          border: '1px solid var(--dsw-alias-border-secondary, #e5e5e5)',
          background: 'var(--dsw-alias-bg-elevated, transparent)',
        },
      }, children)
    }

    function Page({ t }) {
      const [state, setState] = React.useState({ status: 'idle', robots: [], error: null })

      const load = React.useCallback(() => {
        if (!bridge.api) {
          setState({ status: 'error', robots: [], error: bridge.error || 'bridge missing' })
          return
        }
        setState({ status: 'loading', robots: [], error: null })
        Promise.resolve(bridge.api.listRobots()).then((result) => {
          if (result && result.ok) setState({ status: 'ready', robots: (result.value && result.value.robots) || [], error: null })
          else setState({ status: 'error', robots: [], error: String((result && result.error && (result.error.message || result.error)) || 'remote call failed') })
        }, (error) => setState({ status: 'error', robots: [], error: String((error && error.message) || error) }))
      }, [])

      React.useEffect(() => { load() }, [load])

      const body = state.status === 'loading'
        ? h('p', { style: { color: 'var(--dsw-alias-label-secondary, #666)' } }, t('loading'))
        : state.status === 'error'
          ? h(Card, null,
              h('div', { style: { fontWeight: 600, marginBottom: 4 } }, t('error')),
              h('code', { style: { fontSize: 12, opacity: 0.8, wordBreak: 'break-all' } }, state.error),
              h('div', { style: { marginTop: 10 } },
                h('button', { onClick: load, style: { cursor: 'pointer' } }, t('retry'))))
          : state.robots.length === 0
            ? h('p', { style: { color: 'var(--dsw-alias-label-secondary, #666)' } }, t('empty'))
            : h('div', { style: { display: 'flex', flexDirection: 'column', gap: 10 } },
                state.robots.map((robot) => h(Card, { key: robot.id },
                  h('div', { style: { display: 'flex', alignItems: 'center', gap: 8 } },
                    h('strong', null, robot.name),
                    h('span', { style: { fontSize: 12, color: 'var(--dsw-alias-label-tertiary, #999)' } }, robot.mode)),
                  h('div', { style: { marginTop: 4, fontSize: 13, color: 'var(--dsw-alias-label-secondary, #666)' } },
                    '群 ' + robot.groups + ' · 联系人 ' + robot.users))))

      return h('div', {
        style: { display: 'flex', flexDirection: 'column', gap: 14, flex: 1, overflow: 'auto', padding: '24px 32px' },
      },
        h('h1', { style: { fontSize: 20, fontWeight: 600, margin: 0 } }, t('title')),
        body)
    }

    // 槽位注册：既用于正常路径（带 remote.ymbot 依赖的 scope），也用于挂载失败时的降级显示。
    function registerUi(uiCtx, t) {
      uiCtx.slots.inject('main', () =>
        uiCtx.slots.register({ name: 'main', key: PANEL_ID, locale: NS }, Page))

      uiCtx.slots.inject('sidebar.panellist', () =>
        uiCtx.slots.register({
          name: 'sidebar.panellist',
          id: PANEL_ID,
          order: 1,
          label: () => t('panel'),
          locale: NS,
        }, SidebarIcon))
    }

    return {
      inject: ['slots', 'locale', 'remote'],
      async apply(ctx) {
        ctx.effect(() => ctx.locale.register(NS, dict), 'ymbot: dictionaries')
        const t = ctx.locale.bind(NS)

        try {
          const unmount = await ctx.remote.$mount(contribution)
          // 挂载完成后 remote.ymbot 才存在，必须在声明了该依赖的子上下文里取用。
          const ui = ctx.inject(['remote.ymbot', 'slots', 'locale'], (scope) => {
            bridge.api = scope.remote.ymbot
            bridge.error = null
            registerUi(scope, t)
          })
          return async () => {
            bridge.api = null
            await ui.dispose()
            await unmount()
          }
        } catch (error) {
          bridge.api = null
          bridge.error = String((error && error.message) || error)
          console.error('[dsh-ymbot] remote mount failed:', error)
          registerUi(ctx, t)
          return async () => { bridge.api = null }
        }
      },
    }
  },
})
