// 浏览器半边：微信风格的工作台面板（会话列表 + 消息 + 发送）。
window.__ModuleLoader__.load({
  id: '@apetd/dsh-ymbot',
  factory(require) {
    const React = require('react');
    const z = require('zod');
    const h = React.createElement;

    const NS = 'ymbot';
    const PANEL_ID = 'ymbot';

    const dict = {
      zh: {
        panel: '猿媒BOT',
        pick: '从左边选一个会话',
        pickHint: '群聊和私聊都在这里，也可以从左上角切换机器人。',
        empty: '这个会话还没有消息',
        emptyHint: '在下面写一条，或者在对话里让 agent 发。',
        loading: '读取中…',
        loadingRobots: '正在读取机器人…',
        loadingConversations: '正在读取会话和最近消息…',
        loadingMessages: '正在读取消息…',
        loadingPreviews: '正在读取最近消息…',
        error: '读取失败',
        retry: '重试',
        refresh: '刷新',
        refreshAll: '刷新机器人与会话',
        refreshMessages: '刷新消息',
        noRobots: '还没有可用的机器人',
        noRobotsHint: '先在猿媒BOT里接入机器人，再回到这里刷新。',
        noConversations: '还没有会话',
        noConversationsHint: '在猿媒BOT里同步群聊或联系人后再来。',
        noMatch: '没有符合条件的会话',
        noMatchHint: '换个关键词，或切回“全部”。',
        group: '群聊',
        direct: '私聊',
        groupTag: '群',
        directTag: '私',
        robot: '机器人',
        chooseRobot: '选择机器人',
        search: '搜索会话',
        searchPlaceholder: '搜索名称、ID 或最近一条消息',
        waiting: '待回',
        all: '全部',
        groupsFilter: '群聊',
        directsFilter: '私聊',
        sent: '已入队，稍后刷新查看是否送达',
        placeholder: '写点什么…',
        send: '发送',
        confirm: '确认发送',
        cancel: '取消',
        sending: '发送中…',
        confirmSend: '确认发送给「{name}」？机器人：{robot}。会进入真实会话，且不可撤回。',
        you: '我',
        askAi: '让 AI 起草回复',
        aiPrompt:
          '请读取会话 {id}（{name}，机器人 {robot} / {robotId}）最近的消息。调用 read_messages 时请带上 robot_id。判断对方是否在等回复，并起草一条回复草稿。先不要发送，把草稿给我看。',
        me: '我：',
        colon: '：',
        noMessages: '还没有消息',
        chats: '个会话',
        waitingUnit: '个待回',
      },
      en: {
        panel: 'YuanmeiBot',
        pick: 'Pick a conversation',
        pickHint: 'Group chats and direct messages are all here; switch bots at the top left.',
        empty: 'No messages yet',
        emptyHint: 'Write one below, or ask the agent to send it.',
        loading: 'Loading…',
        loadingRobots: 'Loading bots…',
        loadingConversations: 'Loading chats and latest messages…',
        loadingMessages: 'Loading messages…',
        loadingPreviews: 'Loading latest messages…',
        error: 'Failed to load',
        retry: 'Retry',
        refresh: 'Refresh',
        refreshAll: 'Refresh bots and chats',
        refreshMessages: 'Refresh messages',
        noRobots: 'No bots available yet',
        noRobotsHint: 'Connect a bot in YuanmeiBot, then refresh here.',
        noConversations: 'No conversations yet',
        noConversationsHint: 'Sync your groups or contacts in YuanmeiBot, then come back.',
        noMatch: 'No conversations match',
        noMatchHint: 'Try another keyword, or switch back to “All”.',
        group: 'Group',
        direct: 'Direct',
        groupTag: 'Group',
        directTag: 'DM',
        robot: 'Bot',
        chooseRobot: 'Choose a bot',
        search: 'Search chats',
        searchPlaceholder: 'Search name, ID, or latest message',
        waiting: 'To reply',
        all: 'All',
        groupsFilter: 'Groups',
        directsFilter: 'Direct',
        sent: 'Queued. Refresh later to check delivery.',
        placeholder: 'Write a message…',
        send: 'Send',
        confirm: 'Confirm send',
        cancel: 'Cancel',
        sending: 'Sending…',
        confirmSend: 'Send to “{name}”? Bot: {robot}. It posts into a real conversation and cannot be undone.',
        you: 'Me',
        askAi: 'Draft a reply with AI',
        aiPrompt:
          'Read the recent messages of conversation {id} ({name}, bot {robot} / {robotId}). Pass robot_id to read_messages. Decide whether a reply is expected, and draft one. Do not send it; show me the draft first.',
        me: 'Me: ',
        colon: ': ',
        noMessages: 'No messages',
        chats: 'chats',
        waitingUnit: 'waiting',
      },
    };

    const CSS = `
      .ymbot-root { display: flex; flex: 1; min-height: 0; color: var(--dsw-alias-label-primary, inherit); }
      .ymbot-list { width: 280px; flex: none; display: flex; flex-direction: column; min-height: 0; border-right: 1px solid var(--dsw-alias-border-l1, #ececec); }
      .ymbot-head { display: flex; flex-direction: column; gap: 8px; padding: 12px 12px 10px; border-bottom: 1px solid var(--dsw-alias-border-l1, #ececec); }
      .ymbot-robot { display: flex; align-items: center; gap: 6px; min-width: 0; font-size: 11px; color: var(--dsw-alias-label-secondary, #888); }
      .ymbot-select, .ymbot-search { box-sizing: border-box; font: inherit; font-size: 12px; color: var(--dsw-alias-label-primary, inherit); background: var(--dsw-alias-bg-base, transparent); border: 1px solid var(--dsw-alias-border-l1, #e0e0e0); border-radius: 6px; padding: 5px 8px; min-width: 0; }
      .ymbot-select { flex: 1; cursor: pointer; }
      .ymbot-select:disabled { cursor: default; opacity: 0.65; }
      .ymbot-search { width: 100%; outline: none; }
      .ymbot-search::placeholder, .ymbot-textarea::placeholder { color: var(--dsw-alias-label-secondary, #999); }
      .ymbot-select option { background: var(--dsw-alias-bg-overlay, #fff); color: var(--dsw-alias-label-primary, #111); }
      .ymbot-filters { display: flex; flex-wrap: wrap; gap: 4px; }
      .ymbot-chip { appearance: none; cursor: pointer; font: inherit; font-size: 11px; padding: 2px 8px; border-radius: 10px; border: none; background: transparent; color: var(--dsw-alias-label-secondary, #888); }
      .ymbot-chip:hover:not(:disabled) { color: var(--dsw-alias-label-primary, inherit); }
      .ymbot-chip:disabled { cursor: default; opacity: 0.45; }
      .ymbot-chip[aria-pressed="true"] { background: var(--dsw-alias-bg-layer-2, rgba(0, 0, 0, 0.08)); background: color-mix(in srgb, var(--dsw-alias-brand-primary, #07c160) 16%, transparent); color: var(--dsw-alias-label-primary, inherit); font-weight: 500; }
      .ymbot-icon-btn { appearance: none; cursor: pointer; border: 0; background: transparent; color: var(--dsw-alias-label-secondary, #888); font: inherit; font-size: 12px; padding: 3px 6px; border-radius: 6px; }
      .ymbot-icon-btn:hover:not(:disabled) { background: var(--dsw-alias-bg-layer-2, rgba(0, 0, 0, 0.06)); color: var(--dsw-alias-label-primary, inherit); }
      .ymbot-icon-btn:disabled { cursor: default; opacity: 0.45; }
      .ymbot-outline-btn { appearance: none; cursor: pointer; font: inherit; font-size: 12px; padding: 3px 10px; border-radius: 12px; border: 1px solid var(--dsw-alias-border-l1, #ddd); background: transparent; color: inherit; white-space: nowrap; }
      .ymbot-outline-btn:hover:not(:disabled) { background: var(--dsw-alias-bg-layer-2, rgba(0, 0, 0, 0.06)); }
      .ymbot-outline-btn:disabled { cursor: default; opacity: 0.55; }
      .ymbot-row { appearance: none; width: 100%; display: flex; align-items: center; gap: 10px; cursor: pointer; text-align: left; font: inherit; color: inherit; padding: 8px 10px; border: 0; border-radius: 6px; background: transparent; }
      .ymbot-row:hover:not(:disabled) { background: var(--dsw-alias-bg-layer-2, rgba(0, 0, 0, 0.04)); }
      .ymbot-row[aria-current="true"], .ymbot-row[aria-current="true"]:hover:not(:disabled) { background: var(--dsw-alias-bg-layer-2, rgba(0, 0, 0, 0.08)); background: color-mix(in srgb, var(--dsw-alias-brand-primary, #07c160) 14%, transparent); box-shadow: inset 2px 0 0 var(--dsw-alias-brand-primary, #07c160); }
      .ymbot-row:disabled { cursor: default; }
      .ymbot-kind { flex: none; font-size: 11px; line-height: 1; padding: 2px 4px; border-radius: 3px; background: var(--dsw-alias-bg-layer-2, rgba(0, 0, 0, 0.06)); background: color-mix(in srgb, var(--dsw-alias-label-secondary, #888) 16%, transparent); color: var(--dsw-alias-label-secondary, #888); font-weight: 400; }
      .ymbot-list-body { flex: 1; min-height: 0; overflow-y: auto; padding: 0 6px 12px; display: flex; flex-direction: column; }
      .ymbot-messages { flex: 1; min-height: 0; overflow-y: auto; padding: 18px 20px; display: flex; flex-direction: column; }
      .ymbot-empty { flex: 1; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 6px; padding: 24px; text-align: center; color: var(--dsw-alias-label-secondary, #999); }
      .ymbot-send { appearance: none; cursor: pointer; font: inherit; font-size: 12px; padding: 5px 14px; border-radius: 4px; border: none; background: #07c160; color: #fff; white-space: nowrap; }
      .ymbot-send:hover:not(:disabled) { filter: brightness(0.94); }
      .ymbot-send:disabled { cursor: default; background: var(--dsw-alias-bg-layer-2, #ededed); color: var(--dsw-alias-label-secondary, #999); }
      .ymbot-textarea { box-sizing: border-box; width: 100%; resize: none; border: none; outline: none; background: transparent; color: inherit; font: inherit; font-size: 13.5px; line-height: 1.55; }
      .ymbot-row:focus-visible, .ymbot-chip:focus-visible, .ymbot-icon-btn:focus-visible, .ymbot-outline-btn:focus-visible, .ymbot-send:focus-visible, .ymbot-search:focus-visible, .ymbot-select:focus-visible {
        outline: 2px solid var(--dsw-alias-brand-primary, #07c160);
        outline-offset: 1px;
      }
    `;

    const stringParam = (name) => ({
      name,
      wire: name,
      source: 'json',
      codec: {mode: 'strict', typeSymbol: `@apetd/dsh-ymbot#${name}`, create: () => z.string()},
    });
    const numberParam = (name) => ({
      name,
      wire: name,
      source: 'json',
      codec: {mode: 'strict', typeSymbol: `@apetd/dsh-ymbot#${name}`, create: () => z.number()},
    });
    const direct = (method, parameters = []) => ({
      id: `@apetd/dsh-ymbot#ymbot/${method}`,
      service: 'ymbot',
      namespace: 'ymbot',
      method,
      invocation: {kind: 'direct'},
      result: {mode: 'src-json'},
      parameters,
      invoke(remote, input) {
        const args = (parameters || []).map((parameter) => input[parameter.wire]);
        return remote.ymbot[method](...args);
      },
    });

    const contribution = {
      package: '@apetd/dsh-ymbot',
      descriptors: [
        direct('listRobots'),
        direct('listGroups', [stringParam('robotId')]),
        direct('listGroupsQuick', [stringParam('robotId')]),
        direct('readMessages', [stringParam('conversationId'), numberParam('limit'), stringParam('robotId')]),
        direct('sendMessage', [stringParam('conversationId'), stringParam('content'), stringParam('robotId')]),
      ],
      methods: {
        'ymbot/listRobots': {invoke: (remote) => remote.ymbot.listRobots()},
        'ymbot/listGroups': {invoke: (remote, input) => remote.ymbot.listGroups(input.robotId)},
        'ymbot/listGroupsQuick': {invoke: (remote, input) => remote.ymbot.listGroupsQuick(input.robotId)},
        'ymbot/readMessages': {
          invoke: (remote, input) => remote.ymbot.readMessages(input.conversationId, input.limit, input.robotId),
        },
        'ymbot/sendMessage': {
          invoke: (remote, input) => remote.ymbot.sendMessage(input.conversationId, input.content, input.robotId),
        },
      },
    };

    const bridge = {api: null, error: null};
    const app = {workspace: null};

    const AVATARS = ['#5b8def', '#e58a5b', '#7f6bd6', '#3aa675', '#d4698a', '#c9a227'];

    function avatarColor(name) {
      let sum = 0;
      const text = String(name || '');
      for (let index = 0; index < text.length; index += 1) sum += text.charCodeAt(index);
      return AVATARS[sum % AVATARS.length];
    }

    function firstChar(name) {
      const chars = Array.from(String(name || '?').trim());
      return (chars[0] || '?').toUpperCase();
    }

    function Avatar({name, size = 40}) {
      return h(
        'div',
        {
          style: {
            width: size,
            height: size,
            borderRadius: size / 2,
            flex: 'none',
            background: avatarColor(name),
            color: '#fff',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            fontSize: Math.round(size * 0.42),
            fontWeight: 600,
            userSelect: 'none',
          },
        },
        firstChar(name),
      );
    }

    function pad2(value) {
      return String(value).padStart(2, '0');
    }

    function clockOf(date) {
      return pad2(date.getHours()) + ':' + pad2(date.getMinutes());
    }

    function shortStampOf(value) {
      const date = new Date(value);
      if (Number.isNaN(date.getTime())) return '';
      const now = new Date();
      if (date.toDateString() === now.toDateString()) return clockOf(date);
      if (date.getFullYear() === now.getFullYear()) return pad2(date.getMonth() + 1) + '-' + pad2(date.getDate());
      return date.getFullYear() + '-' + pad2(date.getMonth() + 1) + '-' + pad2(date.getDate());
    }

    function fullStampOf(value) {
      const date = new Date(value);
      if (Number.isNaN(date.getTime())) return '';
      const now = new Date();
      if (date.toDateString() === now.toDateString()) return clockOf(date);
      if (date.getFullYear() === now.getFullYear()) {
        return pad2(date.getMonth() + 1) + '-' + pad2(date.getDate()) + ' ' + clockOf(date);
      }
      return date.getFullYear() + '-' + pad2(date.getMonth() + 1) + '-' + pad2(date.getDate()) + ' ' + clockOf(date);
    }

    function callError(result, fallback) {
      const error = result && result.error;
      if (error === undefined || error === null) return fallback;
      if (typeof error === 'string') return error;
      return String(error.message ?? JSON.stringify(error));
    }

    function fillTemplate(template, vars) {
      return String(template).replace(/\{(\w+)\}/g, (_, key) => vars[key] ?? '');
    }

    function ChatMark({size = 28}) {
      return h(
        'svg',
        {
          width: size,
          height: size,
          viewBox: '0 0 24 24',
          fill: 'none',
          stroke: 'currentColor',
          strokeWidth: 1.5,
          strokeLinecap: 'round',
          strokeLinejoin: 'round',
          'aria-hidden': 'true',
          style: {opacity: 0.5},
        },
        h('path', {d: 'M20 12a7.5 7.5 0 0 1-10.9 6.7L4 20l1.4-4.5A7.5 7.5 0 1 1 20 12Z'}),
      );
    }

    function CenterState({title, hint, actionLabel, onAction, tone, icon}) {
      return h(
        'div',
        {
          className: 'ymbot-empty',
          role: tone === 'error' ? 'alert' : undefined,
        },
        icon ? h(ChatMark) : null,
        h(
          'div',
          {
            style: {
              fontSize: 13,
              color: tone === 'error' ? 'var(--dsw-alias-state-error-primary, #c0392b)' : 'inherit',
            },
          },
          title,
        ),
        hint ? h('div', {style: {fontSize: 12, opacity: 0.8, lineHeight: 1.5, maxWidth: 360}}, hint) : null,
        actionLabel ? h('button', {type: 'button', className: 'ymbot-outline-btn', onClick: onAction}, actionLabel) : null,
      );
    }

    function InlineError({text, retryLabel, onRetry}) {
      return h(
        'div',
        {
          role: 'alert',
          style: {
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 8,
            padding: '8px 12px',
            fontSize: 12,
            color: 'var(--dsw-alias-state-error-primary, #c0392b)',
          },
        },
        h('span', {style: {minWidth: 0, wordBreak: 'break-word'}}, text),
        onRetry
          ? h('button', {type: 'button', className: 'ymbot-outline-btn', onClick: onRetry, style: {flexShrink: 0}}, retryLabel)
          : null,
      );
    }

    function Bubble({item, t}) {
      const mine = item.direction === 'out';
      const content = String(item.content ?? '').trim() || '[' + (item.type || 'message') + ']';
      return h(
        'div',
        {
          style: {
            display: 'flex',
            gap: 10,
            alignItems: 'flex-start',
            flexDirection: mine ? 'row-reverse' : 'row',
            marginBottom: 14,
            width: '100%',
          },
        },
        h(Avatar, {name: mine ? t('you') : item.sender, size: 34}),
        h(
          'div',
          {
            style: {
              display: 'flex',
              flexDirection: 'column',
              alignItems: mine ? 'flex-end' : 'flex-start',
              minWidth: 0,
            },
          },
          h(
            'div',
            {
              style: {
                fontSize: 11,
                color: 'var(--dsw-alias-label-secondary, #999)',
                marginBottom: 3,
              },
            },
            (mine ? t('you') : item.sender || '—') + '  ' + fullStampOf(item.time),
          ),
          h(
            'div',
            {
              style: {
                maxWidth: '68%',
                padding: '8px 12px',
                borderRadius: 10,
                fontSize: 13.5,
                lineHeight: 1.5,
                whiteSpace: 'pre-wrap',
                wordBreak: 'break-word',
                background: mine ? '#95ec69' : 'var(--dsw-alias-bg-layer-2, #f2f2f2)',
                color: mine ? '#111' : 'inherit',
              },
            },
            content,
          ),
        ),
      );
    }

    function ConversationRow({group, active, disabled, previewPlaceholder, t, onOpen}) {
      const last = group.last || null;
      const waiting = last !== null && last.direction === 'in';
      const preview =
        last === null
          ? (previewPlaceholder ?? t('noMessages'))
          : (last.direction === 'out' ? t('me') : last.sender ? String(last.sender) + t('colon') : '') + (last.content || '');
      return h(
        'button',
        {
          type: 'button',
          className: 'ymbot-row',
          disabled,
          onClick: onOpen,
          title: group.id,
          'aria-current': active ? 'true' : undefined,
        },
        h(
          'div',
          {style: {position: 'relative', flex: 'none'}},
          h(Avatar, {name: group.name, size: 38}),
          waiting
            ? h('span', {
                title: t('waiting'),
                style: {
                  position: 'absolute',
                  top: -2,
                  right: -2,
                  width: 9,
                  height: 9,
                  borderRadius: 9,
                  background: 'var(--dsw-alias-state-error-primary, #fa5151)',
                  border: '2px solid var(--dsw-alias-bg-base, #fff)',
                },
              })
            : null,
        ),
        h(
          'div',
          {style: {minWidth: 0, flex: 1}},
          h(
            'div',
            {
              style: {
                display: 'flex',
                justifyContent: 'space-between',
                gap: 8,
                alignItems: 'center',
              },
            },
            h(
              'span',
              {
                style: {
                  display: 'flex',
                  alignItems: 'center',
                  gap: 5,
                  minWidth: 0,
                  fontSize: 13.5,
                  fontWeight: active ? 600 : 500,
                },
              },
              h(
                'span',
                {
                  style: {
                    overflow: 'hidden',
                    textOverflow: 'ellipsis',
                    whiteSpace: 'nowrap',
                    minWidth: 0,
                  },
                },
                group.name,
              ),
              h('span', {className: 'ymbot-kind'}, t(group.kind === 'direct' ? 'directTag' : 'groupTag')),
            ),
            h(
              'span',
              {
                style: {
                  fontSize: 11,
                  color: 'var(--dsw-alias-label-secondary, #999)',
                  flex: 'none',
                },
              },
              last === null ? '' : shortStampOf(last.time),
            ),
          ),
          h(
            'div',
            {
              style: {
                marginTop: 1,
                fontSize: 11.5,
                color: 'var(--dsw-alias-label-secondary, #999)',
                overflow: 'hidden',
                textOverflow: 'ellipsis',
                whiteSpace: 'nowrap',
              },
            },
            preview,
          ),
        ),
      );
    }

    function Panel({t}) {
      const [robots, setRobots] = React.useState({status: 'loading', items: [], error: null});
      const [robotId, setRobotId] = React.useState('');
      const [groups, setGroups] = React.useState({status: 'idle', items: [], error: null, previews: false});
      const [selected, setSelected] = React.useState(null);
      const [messages, setMessages] = React.useState({status: 'idle', items: [], error: null});
      const [draft, setDraft] = React.useState('');
      const [confirming, setConfirming] = React.useState(false);
      const [sending, setSending] = React.useState(false);
      const [sendState, setSendState] = React.useState({error: null, sent: false});
      const [filter, setFilter] = React.useState('all');
      const [query, setQuery] = React.useState('');
      const scrollRef = React.useRef(null);
      const groupsSeq = React.useRef(0);
      const messagesSeq = React.useRef(0);
      const sendingRef = React.useRef(false);
      const draftMemory = React.useRef(new Map());

      const loadRobots = React.useCallback(() => {
        if (!bridge.api) {
          setRobots({status: 'error', items: [], error: bridge.error || 'bridge missing'});
          return;
        }
        setRobots((prev) => ({status: 'loading', items: prev.items, error: null}));
        Promise.resolve(bridge.api.listRobots()).then(
          (result) => {
            if (result && result.ok) {
              const items = Array.isArray(result.value?.robots) ? result.value.robots : [];
              setRobots({status: 'ready', items, error: null});
              setRobotId((prev) => (items.some((robot) => robot.id === prev) ? prev : (items[0]?.id ?? '')));
            } else {
              setRobots((prev) => ({
                status: 'error',
                items: prev.items,
                error: callError(result, 'failed to load bots'),
              }));
            }
          },
          (error) =>
            setRobots((prev) => ({
              status: 'error',
              items: prev.items,
              error: String((error && error.message) || error),
            })),
        );
      }, []);

      const loadGroups = React.useCallback((targetRobotId, keepItems) => {
        const seq = (groupsSeq.current += 1);
        if (!bridge.api) {
          setGroups({status: 'error', items: [], error: bridge.error || 'bridge missing', previews: false});
          return;
        }
        setGroups((prev) => ({
          status: 'loading',
          items: keepItems ? prev.items : [],
          error: null,
          previews: keepItems ? prev.previews : false,
        }));

        const applyFull = () =>
          Promise.resolve(bridge.api.listGroups(targetRobotId)).then(
            (result) => {
              if (seq !== groupsSeq.current) return;
              if (result && result.ok) {
                const items = Array.isArray(result.value?.groups) ? result.value.groups : [];
                setGroups({status: 'ready', items, error: null, previews: true});
                setSelected((prev) => (prev ? (items.find((group) => group.id === prev.id) ?? null) : null));
              } else {
                setGroups((prev) => ({
                  status: 'error',
                  items: prev.items,
                  error: callError(result, 'failed to load conversations'),
                  previews: prev.previews,
                }));
              }
            },
            (error) => {
              if (seq !== groupsSeq.current) return;
              setGroups((prev) => ({
                status: 'error',
                items: prev.items,
                error: String((error && error.message) || error),
                previews: prev.previews,
              }));
            },
          );

        if (keepItems) return applyFull();
        return Promise.resolve(bridge.api.listGroupsQuick(targetRobotId)).then(
          (quick) => {
            if (seq !== groupsSeq.current) return;
            if (quick && quick.ok) {
              const items = Array.isArray(quick.value?.groups) ? quick.value.groups : [];
              if (items.length > 0) {
                setGroups((prev) => (prev.previews ? prev : {status: 'loading', items, error: null, previews: false}));
              }
            }
            return applyFull();
          },
          () => (seq === groupsSeq.current ? applyFull() : undefined),
        );
      }, []);

      const loadMessages = React.useCallback((group, targetRobotId, keepItems) => {
        const seq = (messagesSeq.current += 1);
        if (!bridge.api) {
          setMessages({status: 'error', items: [], error: bridge.error || 'bridge missing'});
          return;
        }
        setMessages((prev) => ({status: 'loading', items: keepItems ? prev.items : [], error: null}));
        Promise.resolve(bridge.api.readMessages(group.id, 30, targetRobotId)).then(
          (result) => {
            if (seq !== messagesSeq.current) return;
            if (result && result.ok) {
              setMessages({
                status: 'ready',
                items: Array.isArray(result.value?.messages) ? result.value.messages : [],
                error: null,
              });
            } else {
              setMessages((prev) => ({
                status: 'error',
                items: keepItems ? prev.items : [],
                error: callError(result, 'failed to load messages'),
              }));
            }
          },
          (error) => {
            if (seq !== messagesSeq.current) return;
            setMessages((prev) => ({
              status: 'error',
              items: keepItems ? prev.items : [],
              error: String((error && error.message) || error),
            }));
          },
        );
      }, []);

      React.useEffect(() => {
        loadRobots();
      }, [loadRobots]);

      React.useEffect(() => {
        if (!robotId) {
          groupsSeq.current += 1;
          setGroups({status: 'idle', items: [], error: null, previews: false});
          return;
        }
        loadGroups(robotId, false);
      }, [robotId, loadGroups]);

      React.useEffect(() => {
        const node = scrollRef.current;
        if (node) node.scrollTop = node.scrollHeight;
      }, [messages.items]);

      const selectedRobot = robots.items.find((robot) => robot.id === robotId) || null;
      const waitingCount = groups.items.filter((group) => group.last && group.last.direction === 'in').length;
      const q = query.trim().toLowerCase();
      const visible = groups.items.filter((group) => {
        if (filter === 'waiting' && !(group.last && group.last.direction === 'in')) return false;
        if (filter === 'group' && group.kind !== 'group') return false;
        if (filter === 'direct' && group.kind !== 'direct') return false;
        if (q === '') return true;
        const haystack = [group.name, group.id, group.last && group.last.content].filter(Boolean).join('\n').toLowerCase();
        return haystack.includes(q);
      });
      const narrowed = filter !== 'all' || q !== '' || query.trim() !== '';

      function draftKey(ownerRobotId, group) {
        return ownerRobotId + '\n' + group.id;
      }

      function rememberDraft() {
        if (!selected) return;
        const key = draftKey(robotId, selected);
        if (draft.trim() === '') draftMemory.current.delete(key);
        else draftMemory.current.set(key, draft);
      }

      function switchRobot(nextId) {
        if (!nextId || nextId === robotId || sending) return;
        rememberDraft();
        groupsSeq.current += 1;
        messagesSeq.current += 1;
        setRobotId(nextId);
        setSelected(null);
        setMessages({status: 'idle', items: [], error: null});
        setDraft('');
        setConfirming(false);
        setSendState({error: null, sent: false});
        setFilter('all');
        setQuery('');
      }

      function refreshAll() {
        if (sending) return;
        loadRobots();
        if (robotId) loadGroups(robotId, true);
      }

      function openConversation(group) {
        if (sending) return;
        const same = selected !== null && selected.id === group.id;
        if (!same) {
          rememberDraft();
          setDraft(draftMemory.current.get(draftKey(robotId, group)) || '');
          setConfirming(false);
          setSendState({error: null, sent: false});
        }
        setSelected(group);
        loadMessages(group, robotId, same);
      }

      function refreshMessages() {
        if (!selected || sending) return;
        loadMessages(selected, robotId, true);
      }

      function retryMessages() {
        if (!selected) return;
        loadMessages(selected, robotId, messages.items.length > 0);
      }

      function doSend() {
        if (!selected || !bridge.api || draft.trim() === '' || sending || sendingRef.current) return;
        const body = draft.trim();
        const target = selected;
        const targetRobotId = robotId;
        sendingRef.current = true;
        setSending(true);
        setSendState({error: null, sent: false});
        Promise.resolve(bridge.api.sendMessage(target.id, body, targetRobotId)).then(
          (result) => {
            sendingRef.current = false;
            setSending(false);
            setConfirming(false);
            if (result && result.ok) {
              // 只清空这次真正提交的草稿，避免误伤发送期间可能写入的新内容。
              setDraft((prev) => (prev.trim() === body ? '' : prev));
              draftMemory.current.delete(draftKey(targetRobotId, target));
              setSendState({error: null, sent: true});
              const sentPreview = {
                content: body.replace(/\s+/g, ' ').slice(0, 80),
                time: new Date().toISOString(),
                direction: 'out',
                sender: '',
              };
              setGroups((prev) => ({
                ...prev,
                items: prev.items.map((group) => (group.id === target.id ? {...group, last: sentPreview} : group)),
              }));
              setSelected((prev) => (prev && prev.id === target.id ? {...prev, last: sentPreview} : prev));
              loadMessages(target, targetRobotId, true);
            } else {
              setSendState({
                error: callError(result, 'send failed'),
                sent: false,
              });
            }
          },
          (error) => {
            sendingRef.current = false;
            setSending(false);
            setConfirming(false);
            setSendState({
              error: String((error && error.message) || error),
              sent: false,
            });
          },
        );
      }

      function askAi() {
        if (!selected || !app.workspace) return;
        const prompt = fillTemplate(t('aiPrompt'), {
          id: selected.id,
          name: selected.name,
          robot: selectedRobot ? selectedRobot.name : '',
          robotId: selectedRobot ? selectedRobot.id : '',
        });
        try {
          const started = app.workspace.startSession(undefined, {prompt, whenDraftExists: 'append'});
          if (started && typeof started.catch === 'function') {
            started.catch((error) => console.error('[dsh-ymbot] start session failed', error));
          }
        } catch (error) {
          console.error('[dsh-ymbot] start session failed', error);
        }
      }

      let summary;
      if (robots.status === 'error' && robots.items.length === 0) summary = t('error');
      else if (groups.status === 'error' && groups.items.length === 0) summary = t('error');
      else if (groups.items.length === 0) {
        summary =
          robots.status === 'loading' || groups.status === 'loading' || groups.status === 'idle' ? t('loading') : t('noConversations');
      } else if (!groups.previews) {
        summary = groups.items.length + ' ' + t('chats') + ' · ' + (groups.status === 'error' ? t('error') : t('loadingPreviews'));
      } else if (narrowed) {
        summary = visible.length + ' / ' + groups.items.length + ' ' + t('chats');
      } else {
        summary = groups.items.length + ' ' + t('chats') + ' · ' + waitingCount + ' ' + t('waitingUnit');
      }

      const filters = [
        ['all', t('all')],
        ['waiting', t('waiting')],
        ['group', t('groupsFilter')],
        ['direct', t('directsFilter')],
      ];

      const chips = filters.map(([key, label]) =>
        h(
          'button',
          {
            key,
            type: 'button',
            className: 'ymbot-chip',
            'aria-pressed': filter === key ? 'true' : 'false',
            disabled: key === 'waiting' && !groups.previews,
            onClick: () => setFilter(key),
          },
          label,
        ),
      );

      const listChildren = [];
      if (robots.status === 'error' && robots.items.length > 0) {
        listChildren.push(
          h(InlineError, {
            key: 'robots-error',
            text: robots.error || t('error'),
            retryLabel: t('retry'),
            onRetry: loadRobots,
          }),
        );
      }
      if (groups.status === 'error' && groups.items.length > 0) {
        listChildren.push(
          h(InlineError, {
            key: 'groups-error',
            text: groups.error || t('error'),
            retryLabel: t('retry'),
            onRetry: () => loadGroups(robotId, true),
          }),
        );
      }

      if (robots.status === 'loading' && robots.items.length === 0) {
        listChildren.push(h(CenterState, {key: 'state', title: t('loadingRobots')}));
      } else if (robots.status === 'error' && robots.items.length === 0) {
        listChildren.push(
          h(CenterState, {
            key: 'state',
            title: t('error'),
            hint: robots.error || undefined,
            tone: 'error',
            actionLabel: t('retry'),
            onAction: loadRobots,
          }),
        );
      } else if (robots.items.length === 0) {
        listChildren.push(
          h(CenterState, {
            key: 'state',
            title: t('noRobots'),
            hint: t('noRobotsHint'),
            actionLabel: t('refresh'),
            onAction: loadRobots,
          }),
        );
      } else if (groups.items.length === 0) {
        if (groups.status === 'loading' || groups.status === 'idle') {
          listChildren.push(h(CenterState, {key: 'state', title: t('loadingConversations')}));
        } else if (groups.status === 'error') {
          listChildren.push(
            h(CenterState, {
              key: 'state',
              title: t('error'),
              hint: groups.error || undefined,
              tone: 'error',
              actionLabel: t('retry'),
              onAction: () => loadGroups(robotId, false),
            }),
          );
        } else {
          listChildren.push(
            h(CenterState, {
              key: 'state',
              title: t('noConversations'),
              hint: t('noConversationsHint'),
              actionLabel: t('refresh'),
              onAction: () => loadGroups(robotId, false),
            }),
          );
        }
      } else if (visible.length === 0) {
        listChildren.push(
          h(CenterState, {
            key: 'state',
            title: t('noMatch'),
            hint: narrowed ? t('noMatchHint') : undefined,
          }),
        );
      } else {
        for (const group of visible) {
          listChildren.push(
            h(ConversationRow, {
              key: group.id,
              group,
              active: selected !== null && selected.id === group.id,
              disabled: sending,
              previewPlaceholder: !groups.previews ? (groups.status === 'error' ? t('error') : t('loading')) : null,
              t,
              onOpen: () => openConversation(group),
            }),
          );
        }
      }

      let body;
      let inlineMessageError = null;
      if (robots.status === 'loading' && robots.items.length === 0) {
        body = h(CenterState, {title: t('loadingRobots')});
      } else if (robots.status === 'error' && robots.items.length === 0) {
        body = h(CenterState, {
          title: t('error'),
          hint: robots.error || undefined,
          tone: 'error',
          actionLabel: t('retry'),
          onAction: loadRobots,
        });
      } else if (robots.items.length === 0) {
        body = h(CenterState, {
          title: t('noRobots'),
          hint: t('noRobotsHint'),
          actionLabel: t('refresh'),
          onAction: loadRobots,
        });
      } else if (!selected) {
        body = h(CenterState, {title: t('pick'), hint: t('pickHint'), icon: true});
      } else if (messages.items.length === 0) {
        if (messages.status === 'loading' || messages.status === 'idle') {
          body = h(CenterState, {title: t('loadingMessages')});
        } else if (messages.status === 'error') {
          body = h(CenterState, {
            title: t('error'),
            hint: messages.error || undefined,
            tone: 'error',
            actionLabel: t('retry'),
            onAction: retryMessages,
          });
        } else {
          body = h(CenterState, {title: t('empty'), hint: t('emptyHint')});
        }
      } else {
        if (messages.status === 'error') inlineMessageError = messages.error || t('error');
        body = messages.items.map((item) => h(Bubble, {key: item.id, item, t}));
      }

      const cancelButton = h(
        'button',
        {
          type: 'button',
          className: 'ymbot-outline-btn',
          disabled: sending,
          onClick: () => setConfirming(false),
        },
        t('cancel'),
      );

      const canSend = draft.trim() !== '' && !sending;
      const confirmButton = h(
        'button',
        {type: 'button', className: 'ymbot-send', disabled: !canSend, onClick: doSend},
        sending ? t('sending') : t('confirm'),
      );
      const sendButton = confirming
        ? null
        : h(
            'button',
            {
              type: 'button',
              className: 'ymbot-send',
              disabled: !canSend,
              onClick: () => setConfirming(true),
            },
            t('send'),
          );
      const bottomRow = confirming
        ? null
        : h('div', {style: {display: 'flex', alignItems: 'center', justifyContent: 'flex-end', gap: 8}}, sendButton);

      // 确认条放在输入框上方，而不是把原发送按钮原地改成“确认发送”：
      // 这样双击发送的落点不会覆盖最终确认按钮。
      const confirmBar = confirming
        ? h(
            'div',
            {
              role: 'group',
              'aria-label': t('confirm'),
              style: {
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                flexWrap: 'wrap',
                gap: 10,
                marginBottom: 8,
                padding: '8px 10px',
                borderRadius: 8,
                background: 'color-mix(in srgb, var(--dsw-alias-state-warn-primary, #b26a00) 10%, transparent)',
              },
            },
            h(
              'span',
              {
                style: {
                  flex: '1 1 220px',
                  minWidth: 0,
                  fontSize: 12,
                  lineHeight: 1.5,
                  color: 'var(--dsw-alias-state-warn-primary, #b26a00)',
                },
              },
              fillTemplate(t('confirmSend'), {
                name: selected ? selected.name : '',
                robot: selectedRobot ? selectedRobot.name : '',
              }),
            ),
            h('div', {style: {display: 'flex', gap: 8, flexShrink: 0}}, cancelButton, confirmButton),
          )
        : null;

      const input = h('textarea', {
        className: 'ymbot-textarea',
        value: draft,
        readOnly: sending,
        'aria-busy': sending ? 'true' : undefined,
        'aria-label': t('placeholder'),
        placeholder: t('placeholder'),
        rows: 2,
        onChange: (event) => {
          if (sending) return;
          setDraft(event.target.value);
          setConfirming(false);
          if (sendState.error || sendState.sent) setSendState({error: null, sent: false});
        },
        onKeyDown: (event) => {
          if (event.nativeEvent && event.nativeEvent.isComposing) return;
          if (event.key === 'Enter' && !event.shiftKey) {
            event.preventDefault();
            if (draft.trim() !== '' && !confirming && !sending) setConfirming(true);
          }
        },
      });

      const inputBox = h(
        'div',
        {
          style: {
            border: '1px solid var(--dsw-alias-border-l1, #e0e0e0)',
            borderRadius: 8,
            padding: '8px 10px',
            display: 'flex',
            flexDirection: 'column',
            gap: 6,
          },
        },
        input,
        bottomRow,
      );

      let notice = null;
      if (sendState.error) {
        notice = h(
          'div',
          {
            role: 'alert',
            style: {
              fontSize: 12,
              color: 'var(--dsw-alias-state-error-primary, #c0392b)',
              marginBottom: 6,
            },
          },
          sendState.error,
        );
      } else if (sendState.sent) {
        notice = h(
          'div',
          {
            role: 'status',
            style: {
              fontSize: 12,
              color: 'var(--dsw-alias-state-success-primary, #2d8659)',
              marginBottom: 6,
            },
          },
          t('sent'),
        );
      }

      const composer = selected
        ? h(
            'div',
            {
              style: {
                borderTop: '1px solid var(--dsw-alias-border-l1, #ececec)',
                // DSH 在右下角有一个全局悬浮按钮，给发送按钮留出空间，避免被盖住。
                padding: '10px 64px 14px 16px',
              },
            },
            notice,
            confirmBar,
            inputBox,
          )
        : null;

      let robotControl = null;
      if (robots.items.length > 1) {
        robotControl = h(
          'select',
          {
            className: 'ymbot-select',
            value: robotId,
            disabled: sending,
            'aria-label': t('chooseRobot'),
            onChange: (event) => switchRobot(event.target.value),
          },
          robots.items.map((robot) => h('option', {key: robot.id, value: robot.id}, robot.name || robot.id)),
        );
      } else if (selectedRobot) {
        robotControl = h(
          'span',
          {
            title: selectedRobot.name,
            style: {
              flex: 1,
              minWidth: 0,
              fontSize: 12,
              fontWeight: 500,
              color: 'var(--dsw-alias-label-primary, inherit)',
              overflow: 'hidden',
              textOverflow: 'ellipsis',
              whiteSpace: 'nowrap',
            },
          },
          selectedRobot.name,
        );
      } else if (robots.status === 'loading') {
        robotControl = h('span', {style: {flex: 1}}, t('loading'));
      }

      return h(
        'div',
        {className: 'ymbot-root', style: {display: 'flex', flex: 1, minHeight: 0}},
        h('style', null, CSS),
        h(
          'div',
          {className: 'ymbot-list'},
          h(
            'div',
            {className: 'ymbot-head'},
            h(
              'div',
              {className: 'ymbot-robot'},
              h('span', {style: {flex: 'none'}}, t('robot')),
              robotControl,
              h(
                'button',
                {
                  type: 'button',
                  className: 'ymbot-icon-btn',
                  disabled: sending || robots.status === 'loading' || groups.status === 'loading',
                  title: t('refreshAll'),
                  'aria-label': t('refreshAll'),
                  onClick: refreshAll,
                },
                '↻',
              ),
            ),
            h('input', {
              className: 'ymbot-search',
              type: 'search',
              value: query,
              placeholder: t('searchPlaceholder'),
              'aria-label': t('search'),
              spellCheck: false,
              onChange: (event) => setQuery(event.target.value),
            }),
            h(
              'div',
              {
                style: {
                  display: 'flex',
                  justifyContent: 'space-between',
                  gap: 8,
                  alignItems: 'baseline',
                },
              },
              h(
                'span',
                {
                  style: {
                    fontSize: 11,
                    color: 'var(--dsw-alias-label-secondary, #999)',
                    overflow: 'hidden',
                    textOverflow: 'ellipsis',
                    whiteSpace: 'nowrap',
                  },
                },
                summary,
              ),
            ),
            h('div', {className: 'ymbot-filters'}, chips),
          ),
          h('div', {className: 'ymbot-list-body'}, listChildren),
        ),
        h(
          'div',
          {
            style: {
              flex: 1,
              minWidth: 0,
              display: 'flex',
              flexDirection: 'column',
              minHeight: 0,
            },
          },
          h(
            'div',
            {
              style: {
                padding: '14px 20px',
                borderBottom: '1px solid var(--dsw-alias-border-l1, #ececec)',
                display: 'flex',
                alignItems: 'center',
                gap: 10,
                minWidth: 0,
              },
            },
            h(
              'span',
              {
                style: {
                  fontSize: 15,
                  fontWeight: 600,
                  overflow: 'hidden',
                  textOverflow: 'ellipsis',
                  whiteSpace: 'nowrap',
                  minWidth: 0,
                },
              },
              selected ? selected.name : t('panel'),
            ),
            selected ? h('span', {className: 'ymbot-kind'}, t(selected.kind === 'direct' ? 'direct' : 'group')) : null,
            selected
              ? h(
                  'span',
                  {
                    title: selected.id,
                    style: {
                      fontSize: 11,
                      color: 'var(--dsw-alias-label-secondary, #999)',
                      overflow: 'hidden',
                      textOverflow: 'ellipsis',
                      whiteSpace: 'nowrap',
                      minWidth: 0,
                    },
                  },
                  selected.id,
                )
              : null,
            h(
              'div',
              {style: {marginLeft: 'auto', display: 'flex', gap: 6, flexShrink: 0}},
              selected
                ? h(
                    'button',
                    {
                      type: 'button',
                      className: 'ymbot-icon-btn',
                      disabled: sending || messages.status === 'loading',
                      title: t('refreshMessages'),
                      'aria-label': t('refreshMessages'),
                      onClick: refreshMessages,
                    },
                    '↻',
                  )
                : null,
              selected
                ? h(
                    'button',
                    {
                      type: 'button',
                      className: 'ymbot-outline-btn',
                      disabled: sending,
                      onClick: askAi,
                    },
                    t('askAi'),
                  )
                : null,
            ),
          ),
          h(
            'div',
            {className: 'ymbot-messages', ref: scrollRef},
            inlineMessageError
              ? h(InlineError, {
                  text: inlineMessageError,
                  retryLabel: t('retry'),
                  onRetry: retryMessages,
                })
              : null,
            body,
          ),
          composer,
        ),
      );
    }

    function registerUi(uiCtx, t) {
      uiCtx.slots.inject('main', () => uiCtx.slots.register({name: 'main', key: PANEL_ID, locale: NS}, Panel));
      uiCtx.slots.inject('sidebar.panellist', () =>
        uiCtx.slots.register({name: 'sidebar.panellist', id: PANEL_ID, order: 1, label: () => t('panel'), locale: NS}, ({size}) =>
          h(ChatMark, {size: Math.round(size * 0.72)}),
        ),
      );
    }

    return {
      inject: ['slots', 'locale', 'remote', 'uiWorkspace'],
      async apply(ctx) {
        app.workspace = ctx.uiWorkspace;
        ctx.effect(() => ctx.locale.register(NS, dict), 'ymbot: dictionaries');
        const t = ctx.locale.bind(NS);
        try {
          const unmount = await ctx.remote.$mount(contribution);
          const ui = ctx.inject(['remote.ymbot', 'slots', 'locale', 'uiWorkspace'], (scope) => {
            app.workspace = scope.uiWorkspace;
            bridge.api = scope.remote.ymbot;
            bridge.error = null;
            registerUi(scope, t);
          });
          return async () => {
            bridge.api = null;
            await ui.dispose();
            await unmount();
          };
        } catch (error) {
          bridge.api = null;
          bridge.error = String((error && error.message) || error);
          console.error('[dsh-ymbot] remote mount failed:', error);
          registerUi(ctx, t);
          return async () => {
            bridge.api = null;
          };
        }
      },
    };
  },
});
