// 浏览器半边：左侧栏入口 + 主区页面（机器人 / 群列表 / 消息时间线）。
window.__ModuleLoader__.load({
  id: '@apetd/dsh-ymbot',
  factory(require) {
    const React = require('react')
    const z = require('zod')
    const h = React.createElement

    const NS = 'ymbot'
    const PANEL_ID = 'ymbot'

    const dict = {
      zh: {
        panel: '猿媒BOT',
        title: '猿媒BOT 工作台',
        groups: '会话',
        messages: '消息',
        pick: '从左边选一个会话看消息。',
        empty: '这个会话还没有消息。',
        loading: '读取中…',
        error: '读取失败',
        retry: '重试',
        group: '群聊',
        direct: '私聊',
        placeholder: '写点什么发给这个会话…',
        send: '发送',
        confirm: '确认发送',
        cancel: '取消',
        sending: '发送中…',
        sent: '已入队',
        sendHint: '消息会进入真实会话且不可撤回，确认后再发。',
      },
      en: {
        panel: 'YuanmeiBot',
        title: 'YuanmeiBot workspace',
        groups: 'Conversations',
        messages: 'Messages',
        pick: 'Pick a conversation on the left.',
        empty: 'No messages in this conversation yet.',
        loading: 'Loading…',
        error: 'Failed to load',
        retry: 'Retry',
        group: 'Group',
        direct: 'Direct',
        placeholder: 'Write a message to this conversation…',
        send: 'Send',
        confirm: 'Confirm send',
        cancel: 'Cancel',
        sending: 'Sending…',
        sent: 'Queued',
        sendHint: 'This posts into a real conversation and cannot be undone.',
      },
    }

    const stringParam = (name) => ({
      name, wire: name, source: 'json',
      codec: { mode: 'strict', typeSymbol: `@apetd/dsh-ymbot#${name}`, create: () => z.string() },
    })
    const numberParam = (name) => ({
      name, wire: name, source: 'json',
      codec: { mode: 'strict', typeSymbol: `@apetd/dsh-ymbot#${name}`, create: () => z.number() },
    })

    const direct = (namespace, method) => ({
      id: `@apetd/dsh-ymbot#${namespace}/${method}`,
      service: namespace,
      namespace,
      method,
      invocation: { kind: 'direct' },
      result: { mode: 'src-json' },
      invoke(remote, input) {
        const receiver = Reflect.get(remote, namespace)
        const call = Reflect.get(receiver, method)
        return call.apply(receiver, Object.values(input ?? {}))
      },
    })

    const contribution = {
      package: '@apetd/dsh-ymbot',
      descriptors: [
        { ...direct('ymbot', 'listRobots'), parameters: [] },
        { ...direct('ymbot', 'listGroups'), parameters: [] },
        { ...direct('ymbot', 'readMessages'), parameters: [stringParam('conversationId'), numberParam('limit')] },
        { ...direct('ymbot', 'sendMessage'), parameters: [stringParam('conversationId'), stringParam('content')] },
      ],
      methods: {
        'ymbot/listRobots': { invoke: (remote, input) => direct('ymbot', 'listRobots').invoke(remote, input) },
        'ymbot/listGroups': { invoke: (remote, input) => direct('ymbot', 'listGroups').invoke(remote, input) },
        'ymbot/readMessages': { invoke: (remote, input) => remote.ymbot.readMessages(input.conversationId, input.limit) },
        'ymbot/sendMessage': { invoke: (remote, input) => remote.ymbot.sendMessage(input.conversationId, input.content) },
      },
    }

    const bridge = { api: null, error: null }

    function SidebarIcon({ size }) {
      return h('svg', { width: size, height: size, viewBox: '0 0 24 24', 'aria-hidden': true, fill: 'none' },
        h('path', {
          d: 'M5 5.5h14a1.5 1.5 0 0 1 1.5 1.5v8a1.5 1.5 0 0 1-1.5 1.5h-6.2L8 20.2V16.5H5A1.5 1.5 0 0 1 3.5 15V7A1.5 1.5 0 0 1 5 5.5Z',
          stroke: 'currentColor', strokeWidth: 1.6, strokeLinejoin: 'round',
        }))
    }

    const card = { border: '1px solid var(--dsw-alias-border-secondary, #e5e5e5)', borderRadius: 10 }

    function Message({ item }) {
      return h('div', { style: { padding: '10px 12px', ...card } },
        h('div', { style: { display: 'flex', justifyContent: 'space-between', gap: 12, marginBottom: 4 } },
          h('strong', { style: { fontSize: 13 } }, item.sender || '—'),
          h('span', { style: { fontSize: 11, color: 'var(--dsw-alias-label-tertiary, #999)' } }, item.time || '')),
        h('div', { style: { fontSize: 13, whiteSpace: 'pre-wrap', wordBreak: 'break-word' } }, item.content || ''))
    }

    function Page({ t }) {
      const [groups, setGroups] = React.useState({ status: 'idle', items: [], error: null })
      const [selected, setSelected] = React.useState(null)
      const [messages, setMessages] = React.useState({ status: 'idle', items: [], error: null })
      const [draft, setDraft] = React.useState('')
      const [confirming, setConfirming] = React.useState(false)
      const [sending, setSending] = React.useState(false)
      const [sendState, setSendState] = React.useState({ error: null, notice: null })

      const loadGroups = React.useCallback(() => {
        if (!bridge.api) { setGroups({ status: 'error', items: [], error: bridge.error || 'bridge missing' }); return }
        setGroups({ status: 'loading', items: [], error: null })
        Promise.resolve(bridge.api.listGroups()).then((result) => {
          if (result && result.ok) setGroups({ status: 'ready', items: (result.value && result.value.groups) || [], error: null })
          else setGroups({ status: 'error', items: [], error: String((result && result.error && (result.error.message || result.error)) || 'call failed') })
        }, (error) => setGroups({ status: 'error', items: [], error: String((error && error.message) || error) }))
      }, [])

      const open = React.useCallback((group) => {
        setSelected(group)
        if (!bridge.api) { setMessages({ status: 'error', items: [], error: bridge.error || 'bridge missing' }); return }
        setMessages({ status: 'loading', items: [], error: null })
        Promise.resolve(bridge.api.readMessages(group.id, 30)).then((result) => {
          if (result && result.ok) setMessages({ status: 'ready', items: (result.value && result.value.messages) || [], error: null })
          else setMessages({ status: 'error', items: [], error: String((result && result.error && (result.error.message || result.error)) || 'call failed') })
        }, (error) => setMessages({ status: 'error', items: [], error: String((error && error.message) || error) }))
      }, [])

      React.useEffect(() => { loadGroups() }, [loadGroups])

      const doSend = React.useCallback(() => {
        if (!selected || !bridge.api || draft.trim() === '') return
        setSending(true)
        setSendState({ error: null, notice: null })
        Promise.resolve(bridge.api.sendMessage(selected.id, draft)).then((result) => {
          setSending(false)
          setConfirming(false)
          if (result && result.ok) {
            setDraft('')
            setSendState({ error: null, notice: t('sent') })
            open(selected)
          } else {
            setSendState({ error: String((result && result.error && (result.error.message || result.error)) || 'send failed'), notice: null })
          }
        }, (error) => { setSending(false); setSendState({ error: String((error && error.message) || error), notice: null }) })
      }, [draft, open, selected, t])

      const left = h('div', { style: { width: 260, flex: 'none', display: 'flex', flexDirection: 'column', gap: 6, overflow: 'auto', paddingRight: 8 } },
        h('div', { style: { fontSize: 12, textTransform: 'uppercase', letterSpacing: 0.4, color: 'var(--dsw-alias-label-tertiary, #999)', padding: '0 4px 4px' } }, t('groups')),
        groups.status === 'error'
          ? h('div', { style: { fontSize: 12, color: '#c0392b', padding: 4 } }, groups.error)
          : groups.items.map((group) => h('button', {
              key: group.id,
              onClick: () => open(group),
              title: group.id,
              style: {
                textAlign: 'left', cursor: 'pointer', padding: '8px 10px', fontSize: 13,
                borderRadius: 8, border: 'none',
                background: selected && selected.id === group.id ? 'var(--dsw-alias-interactive-bg-hover, rgba(0,0,0,0.06))' : 'transparent',
                color: 'inherit',
              },
            },
              h('div', { style: { overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' } }, group.name),
              h('div', { style: { fontSize: 11, color: 'var(--dsw-alias-label-tertiary, #999)' } }, (group.kind === 'direct' ? t('direct') : t('group')) + ' · ' + group.id))))

      const right = h('div', { style: { flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column', gap: 10, overflow: 'auto' } },
        h('div', { style: { fontSize: 12, textTransform: 'uppercase', letterSpacing: 0.4, color: 'var(--dsw-alias-label-tertiary, #999)' } },
          selected ? t('messages') + ' · ' + selected.name : t('messages')),
        !selected
          ? h('p', { style: { color: 'var(--dsw-alias-label-secondary, #666)', fontSize: 13 } }, t('pick'))
          : messages.status === 'loading'
            ? h('p', { style: { color: 'var(--dsw-alias-label-secondary, #666)', fontSize: 13 } }, t('loading'))
            : messages.status === 'error'
              ? h('div', { style: { fontSize: 13, color: '#c0392b' } }, messages.error)
              : messages.items.length === 0
                ? h('p', { style: { color: 'var(--dsw-alias-label-secondary, #666)', fontSize: 13 } }, t('empty'))
                : messages.items.map((item) => h(Message, { key: item.id, item })),
        selected && h('div', { style: { ...card, padding: 12, display: 'flex', flexDirection: 'column', gap: 8 } },
          h('textarea', {
            value: draft,
            onChange: (event) => { setDraft(event.target.value); setConfirming(false) },
            placeholder: t('placeholder'),
            rows: 3,
            style: { width: '100%', resize: 'vertical', fontSize: 13, padding: 8, borderRadius: 8, border: '1px solid var(--dsw-alias-border-secondary, #e5e5e5)', background: 'transparent', color: 'inherit' },
          }),
          sendState.error && h('div', { style: { fontSize: 12, color: '#c0392b' } }, sendState.error),
          sendState.notice && h('div', { style: { fontSize: 12, color: '#2d8659' } }, sendState.notice),
          confirming
            ? h('div', { style: { display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' } },
                h('span', { style: { fontSize: 12, color: 'var(--dsw-alias-label-secondary, #666)' } }, t('sendHint')),
                h('button', { onClick: doSend, disabled: sending, style: { cursor: 'pointer' } }, sending ? t('sending') : t('confirm')),
                h('button', { onClick: () => setConfirming(false), style: { cursor: 'pointer' } }, t('cancel')))
            : h('div', { style: { display: 'flex', justifyContent: 'flex-end' } },
                h('button', { onClick: () => setConfirming(true), disabled: draft.trim() === '', style: { cursor: 'pointer' } }, t('send')))))

      return h('div', { style: { display: 'flex', flexDirection: 'column', gap: 14, flex: 1, minHeight: 0, padding: '24px 32px' } },
        h('div', { style: { display: 'flex', alignItems: 'center', gap: 10 } },
          h('h1', { style: { fontSize: 20, fontWeight: 600, margin: 0 } }, t('title')),
          h('button', { onClick: loadGroups, style: { cursor: 'pointer', fontSize: 12 } }, t('retry'))),
        h('div', { style: { display: 'flex', gap: 24, flex: 1, minHeight: 0 } }, left, right))
    }

    function registerUi(uiCtx, t) {
      uiCtx.slots.inject('main', () =>
        uiCtx.slots.register({ name: 'main', key: PANEL_ID, locale: NS }, Page))
      uiCtx.slots.inject('sidebar.panellist', () =>
        uiCtx.slots.register({ name: 'sidebar.panellist', id: PANEL_ID, order: 1, label: () => t('panel'), locale: NS }, SidebarIcon))
    }

    return {
      inject: ['slots', 'locale', 'remote'],
      async apply(ctx) {
        ctx.effect(() => ctx.locale.register(NS, dict), 'ymbot: dictionaries')
        const t = ctx.locale.bind(NS)
        try {
          const unmount = await ctx.remote.$mount(contribution)
          const ui = ctx.inject(['remote.ymbot', 'slots', 'locale'], (scope) => {
            bridge.api = scope.remote.ymbot
            bridge.error = null
            registerUi(scope, t)
          })
          return async () => { bridge.api = null; await ui.dispose(); await unmount() }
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