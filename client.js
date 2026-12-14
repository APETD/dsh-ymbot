// 浏览器半边：微信风格的工作台面板（会话列表 + 消息 + 发送）。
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
        conversations: '会话',
        pick: '从左边选一个会话',
        empty: '这个会话还没有消息',
        emptyHint: '在下面写一条，或者在对话里让 agent 发。',
        loading: '读取中…',
        error: '读取失败',
        retry: '重试',
        group: '群聊',
        sent: '已入队',
        placeholder: '写点什么…',
        send: '发送',
        confirm: '确认发送',
        cancel: '取消',
        sending: '发送中…',
        sendHint: '会进入真实会话且不可撤回',
        you: '我',
        askAi: '让 AI 起草回复',
        aiPromptHead: '请读取会话',
        aiPromptTail: '最近的消息，判断对方是否在等回复，并起草一条回复草稿。先不要发送，把草稿给我看。',
        me: '我：',
        waiting: '待回',
        all: '全部',
        noMessages: '还没有消息',
        chats: '个会话',
        waitingUnit: '个待回',
      },
      en: {
        panel: 'YuanmeiBot',
        conversations: 'Chats',
        pick: 'Pick a conversation',
        empty: 'No messages yet',
        emptyHint: 'Write one below, or ask the agent to send it.',
        loading: 'Loading…',
        error: 'Failed to load',
        retry: 'Retry',
        group: 'Group',
        sent: 'Queued',
        placeholder: 'Write a message…',
        send: 'Send',
        confirm: 'Confirm send',
        cancel: 'Cancel',
        sending: 'Sending…',
        sendHint: 'posts into a real conversation and cannot be undone',
        you: 'Me',
        askAi: 'Draft a reply with AI',
        aiPromptHead: 'Read the recent messages of conversation',
        aiPromptTail: 'decide whether a reply is expected, and draft one. Do not send it; show me the draft first.',
        me: 'Me: ',
        waiting: 'To reply',
        all: 'All',
        noMessages: 'No messages',
        chats: 'chats',
        waitingUnit: 'waiting',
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
    const direct = (method, parameters = []) => ({
      id: `@apetd/dsh-ymbot#ymbot/${method}`,
      service: 'ymbot',
      namespace: 'ymbot',
      method,
      invocation: { kind: 'direct' },
      result: { mode: 'src-json' },
      parameters,
      invoke(remote, input) {
        const args = (parameters || []).map((parameter) => input[parameter.wire])
        return remote.ymbot[method](...args)
      },
    })

    const contribution = {
      package: '@apetd/dsh-ymbot',
      descriptors: [
        direct('listRobots'),
        direct('listGroups'),
        direct('readMessages', [stringParam('conversationId'), numberParam('limit')]),
        direct('sendMessage', [stringParam('conversationId'), stringParam('content')]),
      ],
      methods: {
        'ymbot/listRobots': { invoke: (remote) => remote.ymbot.listRobots() },
        'ymbot/listGroups': { invoke: (remote) => remote.ymbot.listGroups() },
        'ymbot/readMessages': { invoke: (remote, input) => remote.ymbot.readMessages(input.conversationId, input.limit) },
        'ymbot/sendMessage': { invoke: (remote, input) => remote.ymbot.sendMessage(input.conversationId, input.content) },
      },
    }

    const bridge = { api: null, error: null }
    const app = { workspace: null }

    const AVATARS = ['#5b8def', '#e58a5b', '#7f6bd6', '#3aa675', '#d4698a', '#c9a227']
    function avatarColor(name) {
      let sum = 0
      const text = String(name || '')
      for (let index = 0; index < text.length; index += 1) sum += text.charCodeAt(index)
      return AVATARS[sum % AVATARS.length]
    }

    function Avatar({ name, size = 40 }) {
      const initial = String(name || '?').trim().slice(0, 1).toUpperCase()
      return h('div', {
        style: {
          width: size, height: size, borderRadius: size / 2, flex: 'none',
          background: avatarColor(name), color: '#fff',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          fontSize: Math.round(size * 0.42), fontWeight: 600, userSelect: 'none',
        },
      }, initial)
    }

    function clockOf(value) {
      const date = new Date(value)
      if (Number.isNaN(date.getTime())) return ''
      return String(date.getHours()).padStart(2, '0') + ':' + String(date.getMinutes()).padStart(2, '0')
    }

    function Bubble({ item, t }) {
      const mine = item.direction === 'out'
      const bubble = {
        maxWidth: '68%', padding: '8px 12px', borderRadius: 10, fontSize: 13.5, lineHeight: 1.5,
        whiteSpace: 'pre-wrap', wordBreak: 'break-word',
        background: mine ? '#95ec69' : 'var(--dsw-alias-bg-elevated, #fff)',
        color: mine ? '#111' : 'inherit',
        boxShadow: mine ? 'none' : '0 1px 1px rgba(0,0,0,0.04)',
        border: mine ? 'none' : '1px solid var(--dsw-alias-border-secondary, #e6e6e6)',
      }
      return h('div', {
        style: {
          display: 'flex', gap: 10, alignItems: 'flex-start',
          flexDirection: mine ? 'row-reverse' : 'row',
          marginBottom: 14,
        },
      },
        h(Avatar, { name: mine ? t('you') : item.sender, size: 34 }),
        h('div', { style: { display: 'flex', flexDirection: 'column', alignItems: mine ? 'flex-end' : 'flex-start', minWidth: 0 } },
          h('div', { style: { fontSize: 11, color: 'var(--dsw-alias-label-tertiary, #999)', marginBottom: 3 } },
            (mine ? t('you') : item.sender || '—') + '  ' + clockOf(item.time)),
          h('div', { style: bubble }, item.content || '')))
    }

    function Panel({ t }) {
      const [groups, setGroups] = React.useState({ status: 'idle', items: [], error: null })
      const [selected, setSelected] = React.useState(null)
      const [messages, setMessages] = React.useState({ status: 'idle', items: [], error: null })
      const [draft, setDraft] = React.useState('')
      const [confirming, setConfirming] = React.useState(false)
      const [sending, setSending] = React.useState(false)
      const [sendState, setSendState] = React.useState({ error: null, notice: null })
      const [filter, setFilter] = React.useState('all')
      const scrollRef = React.useRef(null)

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
        setSendState({ error: null, notice: null })
        if (!bridge.api) { setMessages({ status: 'error', items: [], error: bridge.error || 'bridge missing' }); return }
        setMessages({ status: 'loading', items: [], error: null })
        Promise.resolve(bridge.api.readMessages(group.id, 30)).then((result) => {
          if (result && result.ok) setMessages({ status: 'ready', items: (result.value && result.value.messages) || [], error: null })
          else setMessages({ status: 'error', items: [], error: String((result && result.error && (result.error.message || result.error)) || 'call failed') })
        }, (error) => setMessages({ status: 'error', items: [], error: String((error && error.message) || error) }))
      }, [])

      React.useEffect(() => { loadGroups() }, [loadGroups])
      React.useEffect(() => {
        const node = scrollRef.current
        if (node) node.scrollTop = node.scrollHeight
      }, [messages.items])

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

      const waitingCount = groups.items.filter((group) => group.last !== null && group.last !== undefined && group.last.direction === 'in').length
      const visible = filter === 'waiting'
        ? groups.items.filter((group) => group.last !== null && group.last !== undefined && group.last.direction === 'in')
        : groups.items

      const chip = (key, label) => h('button', {
        key,
        onClick: (event) => { event.stopPropagation(); setFilter(key) },
        style: {
          cursor: 'pointer', fontSize: 11, padding: '2px 8px', borderRadius: 10, border: 'none',
          background: filter === key ? 'var(--dsw-alias-interactive-bg-hover, rgba(0,0,0,0.08))' : 'transparent',
          color: filter === key ? 'inherit' : 'var(--dsw-alias-label-tertiary, #999)',
        },
      }, label)

      const list = visible.map((group) => {
        const active = selected && selected.id === group.id
        const last = group.last || null
        const waiting = last !== null && last.direction === 'in'
        const preview = last === null
          ? t('noMessages')
          : (last.direction === 'in' ? (String(last.sender || '') + '：') : t('me')) + last.content
        return h('div', {
          key: group.id,
          onClick: () => open(group),
          style: {
            display: 'flex', gap: 10, alignItems: 'center', cursor: 'pointer',
            padding: '9px 10px', borderRadius: 6,
            background: active ? 'var(--dsw-alias-interactive-bg-hover, rgba(0,0,0,0.07))' : 'transparent',
          },
          onMouseEnter: (event) => { if (!active) event.currentTarget.style.background = 'var(--dsw-alias-interactive-bg-hover, rgba(0,0,0,0.04))' },
          onMouseLeave: (event) => { if (!active) event.currentTarget.style.background = 'transparent' },
        },
          h('div', { style: { position: 'relative', flex: 'none' } },
            h(Avatar, { name: group.name, size: 38 }),
            waiting && h('span', {
              style: { position: 'absolute', top: -2, right: -2, width: 9, height: 9, borderRadius: 9, background: '#fa5151', border: '2px solid var(--dsw-alias-bg-elevated, #fff)' },
            })),
          h('div', { style: { minWidth: 0, flex: 1 } },
            h('div', { style: { display: 'flex', justifyContent: 'space-between', gap: 8, alignItems: 'baseline' } },
              h('span', { style: { fontSize: 13.5, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' } }, group.name),
              h('span', { style: { fontSize: 10.5, color: 'var(--dsw-alias-label-tertiary, #999)', flex: 'none' } }, last === null ? '' : clockOf(last.time))),
            h('div', { style: { fontSize: 11.5, color: 'var(--dsw-alias-label-tertiary, #999)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' } }, preview)))
      })
      const body = !selected
        ? h('div', { style: { flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 6, color: 'var(--dsw-alias-label-tertiary, #999)' } },
            h('div', { style: { fontSize: 32, opacity: 0.35 } }, '💬'),
            h('div', { style: { fontSize: 13 } }, t('pick')))
        : messages.status === 'error'
          ? h('div', { style: { padding: 20, fontSize: 13, color: '#c0392b' } }, messages.error)
          : messages.items.length === 0
            ? h('div', { style: { flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 6, color: 'var(--dsw-alias-label-tertiary, #999)' } },
                h('div', { style: { fontSize: 13 } }, t('empty')),
                h('div', { style: { fontSize: 12, opacity: 0.8 } }, t('emptyHint')))
            : messages.items.map((item) => h(Bubble, { key: item.id, item, t }))

      const cancelButton = confirming
        ? h('button', {
            onClick: () => setConfirming(false),
            style: { cursor: 'pointer', fontSize: 12, padding: '4px 12px', borderRadius: 4, border: '1px solid var(--dsw-alias-border-secondary, #ddd)', background: 'transparent', color: 'inherit' },
          }, t('cancel'))
        : null

      const sendButton = h('button', {
        onClick: () => { if (confirming) doSend(); else setConfirming(true) },
        disabled: draft.trim() === '' || sending,
        style: {
          cursor: draft.trim() === '' ? 'default' : 'pointer',
          fontSize: 12, padding: '4px 14px', borderRadius: 4, border: 'none',
          background: draft.trim() === '' ? 'var(--dsw-alias-interactive-bg-hover, #ededed)' : '#07c160',
          color: draft.trim() === '' ? 'var(--dsw-alias-label-tertiary, #999)' : '#fff',
        },
      }, sending ? t('sending') : (confirming ? t('confirm') : t('send')))

      const bottomRow = h('div', { style: { display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10 } },
        h('span', { style: { fontSize: 11, color: 'var(--dsw-alias-label-tertiary, #999)' } }, confirming ? t('sendHint') : ''),
        h('div', { style: { display: 'flex', gap: 8 } }, cancelButton, sendButton))

      const input = h('textarea', {
        value: draft,
        onChange: (event) => { setDraft(event.target.value); setConfirming(false) },
        onKeyDown: (event) => {
          if (event.key === 'Enter' && !event.shiftKey) {
            event.preventDefault()
            if (draft.trim() !== '' && !confirming) setConfirming(true)
          }
        },
        placeholder: t('placeholder'),
        rows: 2,
        style: { width: '100%', resize: 'none', border: 'none', outline: 'none', background: 'transparent', color: 'inherit', fontSize: 13.5, lineHeight: 1.55 },
      })

      const inputBox = h('div', { style: { border: '1px solid var(--dsw-alias-border-secondary, #e0e0e0)', borderRadius: 8, padding: '8px 10px', display: 'flex', flexDirection: 'column', gap: 6 } }, input, bottomRow)

      const notice = sendState.error
        ? h('div', { style: { fontSize: 12, color: '#c0392b', marginBottom: 6 } }, sendState.error)
        : sendState.notice
          ? h('div', { style: { fontSize: 12, color: '#2d8659', marginBottom: 6 } }, sendState.notice)
          : null

      const composer = selected
        ? h('div', { style: { borderTop: '1px solid var(--dsw-alias-border-secondary, #ececec)', padding: '10px 16px 14px' } }, notice, inputBox)
        : null
      return h('div', { style: { display: 'flex', flex: 1, minHeight: 0 } },
        h('div', { style: { width: 280, flex: 'none', display: 'flex', flexDirection: 'column', minHeight: 0, borderRight: '1px solid var(--dsw-alias-border-secondary, #ececec)' } },
          h('div', { style: { display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '14px 14px 8px' } },
            h('span', { style: { fontSize: 11.5, color: 'var(--dsw-alias-label-tertiary, #999)' } }, groups.items.length + ' ' + t('chats') + ' · ' + waitingCount + ' ' + t('waitingUnit')),
            h('button', {
              onClick: loadGroups,
              title: t('retry'),
              style: { cursor: 'pointer', fontSize: 12, background: 'transparent', border: 'none', color: 'var(--dsw-alias-label-tertiary, #999)' },
            }, '↻')),
          h('div', { style: { display: 'flex', gap: 4, padding: '0 12px 6px' } }, chip('all', t('all')), chip('waiting', t('waiting'))),
          h('div', { style: { flex: 1, overflowY: 'auto', padding: '0 6px 12px' } },
            groups.status === 'error'
              ? h('div', { style: { fontSize: 12, color: '#c0392b', padding: 10 } }, groups.error)
              : list)),
        h('div', { style: { flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column', minHeight: 0 } },
          h('div', { style: { padding: '14px 20px', borderBottom: '1px solid var(--dsw-alias-border-secondary, #ececec)', display: 'flex', alignItems: 'center', gap: 10 } },
            h('span', { style: { fontSize: 15, fontWeight: 600 } }, selected ? selected.name : t('panel')),
            selected && h('span', { style: { fontSize: 11, color: 'var(--dsw-alias-label-tertiary, #999)' } }, selected.id),
            h('div', { style: { marginLeft: 'auto' } },
              selected && h('button', {
                onClick: () => {
                  try {
                    const prompt = t('aiPromptHead') + ' ' + selected.id + ' (' + selected.name + ') ' + t('aiPromptTail')
                    app.workspace.startSession(undefined, { prompt, whenDraftExists: 'append' })
                  } catch (error) {
                    console.error('[dsh-ymbot] start session failed', error)
                  }
                },
                style: { cursor: 'pointer', fontSize: 12, padding: '3px 10px', borderRadius: 12, border: '1px solid var(--dsw-alias-border-secondary, #ddd)', background: 'transparent', color: 'inherit' },
              }, t('askAi')))),
          h('div', { ref: scrollRef, style: { flex: 1, overflowY: 'auto', padding: '18px 20px', display: 'flex', flexDirection: 'column' } }, body),
          composer))
    }

    function registerUi(uiCtx, t) {
      uiCtx.slots.inject('main', () =>
        uiCtx.slots.register({ name: 'main', key: PANEL_ID, locale: NS }, Panel))
      uiCtx.slots.inject('sidebar.panellist', () =>
        uiCtx.slots.register({ name: 'sidebar.panellist', id: PANEL_ID, order: 1, label: () => t('panel'), locale: NS },
          ({ size }) => h('span', { style: { fontSize: size * 0.72 } }, '💬')))
    }

    return {
      inject: ['slots', 'locale', 'remote', 'uiWorkspace'],
      async apply(ctx) {
        app.workspace = ctx.uiWorkspace
        ctx.effect(() => ctx.locale.register(NS, dict), 'ymbot: dictionaries')
        const t = ctx.locale.bind(NS)
        try {
          const unmount = await ctx.remote.$mount(contribution)
          const ui = ctx.inject(['remote.ymbot', 'slots', 'locale', 'uiWorkspace'], (scope) => {
            app.workspace = scope.uiWorkspace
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