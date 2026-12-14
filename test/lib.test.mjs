import assert from 'node:assert/strict';
import test from 'node:test';
import {
  McpConnection,
  clampLimit,
  extractConversations,
  mapLimit,
  normalizeMessages,
  parseRpcPayload,
  previewFrom,
  readMessagesArgs,
  resolveConfig,
  resolveRobot,
  sendTextArgs,
  sortConversations,
} from '../lib.js';

test('extractConversations merges groups and direct chats and keeps one entry per id', () => {
  const items = extractConversations({
    data: {
      groups: [
        {conversation_id: 'R:1', name: '广科校园10'},
        {conversation_id: 'R:2', nickname: '体验群'},
      ],
      users: [
        {conversation_id: 'S:1', name: '客户', remark: '接单员--小王'},
        {conversation_id: 'S:2', name: '李同学'},
      ],
    },
  });
  assert.deepEqual(items, [
    {id: 'R:1', name: '广科校园10', kind: 'group'},
    {id: 'R:2', name: '体验群', kind: 'group'},
    {id: 'S:1', name: '接单员--小王', kind: 'direct'},
    {id: 'S:2', name: '李同学', kind: 'direct'},
  ]);
  assert.equal(extractConversations({data: {groups: [{conversation_id: 'R:1', name: 'a'}], users: [{conversation_id: 'R:1'}]}}).length, 1);
});

test('previewFrom normalizes whitespace, length and direction', () => {
  const preview = previewFrom({
    content: '第一行\n' + '很长的内容'.repeat(20),
    time: '2026-12-14T10:00:00.000Z',
    direction: 'in',
    sender_name: '客户甲',
  });
  assert.equal(preview.content.includes('\n'), false);
  assert.equal(preview.content.length, 80);
  assert.equal(preview.direction, 'in');
  assert.equal(preview.sender, '客户甲');
  assert.equal(previewFrom(undefined), null);
});

test('resolveRobot defaults to the first bot and rejects unknown ids', () => {
  const robots = [{id: 'a'}, {id: 'b'}];
  assert.equal(resolveRobot(robots, '').id, 'a');
  assert.equal(resolveRobot(robots, 'b').id, 'b');
  assert.equal(resolveRobot([], ''), null);
  assert.throws(() => resolveRobot(robots, 'nope'), /找不到该机器人/);
});

test('readMessagesArgs clamps limits and carries robot_id only when provided', () => {
  assert.equal(clampLimit(0), 1);
  assert.equal(clampLimit(999), 100);
  assert.equal(clampLimit(undefined), 20);
  assert.deepEqual(readMessagesArgs('R:1', 30, 'robot-a'), {
    conversation_id: 'R:1',
    direction: 'all',
    limit: 30,
    robot_id: 'robot-a',
  });
  assert.equal('robot_id' in readMessagesArgs('R:1', 30, ''), false);
  assert.throws(() => readMessagesArgs('  ', 30, ''), /缺少会话 ID/);
});

test('sendTextArgs trims content and refuses empty text or missing conversation', () => {
  assert.deepEqual(sendTextArgs(' S:1 ', '  你好  ', 'bot-1'), {
    conversation_id: 'S:1',
    content: '你好',
    robot_id: 'bot-1',
  });
  assert.throws(() => sendTextArgs('S:1', '   ', ''), /消息内容不能为空/);
  assert.throws(() => sendTextArgs('', 'hi', ''), /缺少会话 ID/);
});

test('sortConversations puts the latest timestamp first and timeless chats last', () => {
  const sorted = sortConversations([
    {id: 'n', name: '无消息', last: null},
    {id: 'old', name: '旧', last: {time: '2026-12-13T10:00:00Z'}},
    {id: 'new', name: '新', last: {time: '2026-12-14T10:00:00Z'}},
  ]);
  assert.deepEqual(
    sorted.map((item) => item.id),
    ['new', 'old', 'n'],
  );
});

test('normalizeMessages accepts both snake_case and legacy message fields', () => {
  const out = normalizeMessages('S:1', {
    data: {
      messages: [
        {id: 'm1', direction: 'out', msgtype: 'text', content: 'hi', time: 't1'},
        {msg_id: 'm2', direction: 'in', sender: '客户乙', text: '嗯', timestamp: 't2'},
      ],
    },
  });
  assert.equal(out.conversationId, 'S:1');
  assert.equal(out.messages[0].sender, '');
  assert.equal(out.messages[1].sender, '客户乙');
  assert.equal(out.messages[1].content, '嗯');
  assert.equal(out.messages[1].type, 'text');
});

test('parseRpcPayload reads JSON and Streamable HTTP SSE data lines', () => {
  assert.deepEqual(parseRpcPayload('{"jsonrpc":"2.0","id":1,"result":{"ok":true}}'), {
    jsonrpc: '2.0',
    id: 1,
    result: {ok: true},
  });
  assert.deepEqual(parseRpcPayload('event: message\ndata: {"jsonrpc":"2.0","id":2,"result":{"ok":true}}\n\n'), {
    jsonrpc: '2.0',
    id: 2,
    result: {ok: true},
  });
  assert.deepEqual(parseRpcPayload(''), {});
  assert.throws(() => parseRpcPayload('not json'), /无法解析/);
});

test('resolveConfig validates serverName and guardSends', () => {
  assert.deepEqual(resolveConfig(undefined), {serverName: 'ymbot', guardSends: true});
  assert.deepEqual(resolveConfig({serverName: 'my_bot-2', guardSends: false}), {
    serverName: 'my_bot-2',
    guardSends: false,
  });
  assert.throws(() => resolveConfig({serverName: 'bad name'}), /serverName/);
  assert.throws(() => resolveConfig({guardSends: 'yes'}), /guardSends/);
});

test('mapLimit preserves order and never exceeds the concurrency limit', async () => {
  let active = 0;
  let peak = 0;
  const output = await mapLimit([1, 2, 3, 4, 5, 6, 7], 3, async (value) => {
    active += 1;
    peak = Math.max(peak, active);
    await new Promise((resolve) => setTimeout(resolve, 2));
    active -= 1;
    return value * 2;
  });
  assert.deepEqual(output, [2, 4, 6, 8, 10, 12, 14]);
  assert.equal(peak <= 3, true);
});

test('McpConnection initializes once, reuses the session id, and maps tool text to JSON', async (t) => {
  const originalFetch = globalThis.fetch;
  t.after(() => {
    globalThis.fetch = originalFetch;
  });
  const calls = [];
  globalThis.fetch = async (_url, init) => {
    const body = JSON.parse(init.body);
    calls.push({body, headers: init.headers});
    if (body.method === 'initialize') {
      return new Response(JSON.stringify({jsonrpc: '2.0', id: body.id, result: {protocolVersion: '2025-06-18'}}), {
        status: 200,
        headers: {'content-type': 'application/json', 'mcp-session-id': 'session-1'},
      });
    }
    if (body.method === 'notifications/initialized') return new Response(null, {status: 202});
    if (body.method === 'tools/call') {
      return new Response(
        JSON.stringify({
          jsonrpc: '2.0',
          id: body.id,
          result: {content: [{type: 'text', text: JSON.stringify({status: true, data: {name: body.params.name}})}]},
        }),
        {status: 200, headers: {'content-type': 'application/json'}},
      );
    }
    throw new Error('unexpected method ' + body.method);
  };

  const connection = new McpConnection('test-token');
  const [who, chats] = await Promise.all([connection.call('whoami', {}), connection.call('list_conversations', {robot_id: 'bot-1'})]);
  assert.equal(who.data.name, 'whoami');
  assert.equal(chats.data.name, 'list_conversations');
  assert.equal(calls.filter((call) => call.body.method === 'initialize').length, 1);
  assert.equal(calls.filter((call) => call.body.method === 'notifications/initialized').length, 1);
  assert.equal(
    calls.every((call) => call.headers.authorization === 'Bearer test-token'),
    true,
  );
  assert.equal(
    calls.filter((call) => call.body.method === 'tools/call').every((call) => call.headers['mcp-session-id'] === 'session-1'),
    true,
  );
});

test('McpConnection surfaces JSON-RPC errors from tool calls', async (t) => {
  const originalFetch = globalThis.fetch;
  t.after(() => {
    globalThis.fetch = originalFetch;
  });
  globalThis.fetch = async (_url, init) => {
    const body = JSON.parse(init.body);
    if (body.method === 'initialize') {
      return new Response(JSON.stringify({jsonrpc: '2.0', id: body.id, result: {}}), {status: 200});
    }
    if (body.method === 'notifications/initialized') return new Response(null, {status: 202});
    return new Response(JSON.stringify({jsonrpc: '2.0', id: body.id, error: {code: -32000, message: '凭据无权限'}}), {
      status: 200,
    });
  };
  const connection = new McpConnection('test-token');
  await assert.rejects(() => connection.call('read_messages', {conversation_id: 'R:1'}), /凭据无权限/);
});
