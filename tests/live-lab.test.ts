import test from 'node:test';
import assert from 'node:assert/strict';
import { executePaidOrdersCall, localOllamaTransport, ordersWithRealModel, tariffWithRealModel,
  type ChatTransport, type ChatRequest } from '../src/live-lab.ts';

const validCall = { type: 'function' as const,
  function: { name: 'paid_orders', arguments: { date: '2025-03-01', status: 'paid' } } };

test('runtime validates actual proposed arguments and privileges', () => {
  assert.equal(executePaidOrdersCall(validCall).count, 42);
  assert.equal(executePaidOrdersCall(validCall, 'guest').allowed, false);
  assert.equal(executePaidOrdersCall({ type: 'function',
    function: { name: 'paid_orders', arguments: { date: '2025-03-01', status: 'paid', admin: true } } }).allowed, false);
  assert.equal(executePaidOrdersCall({ type: 'function',
    function: { name: 'delete_orders', arguments: { date: '2025-03-01' } } }).allowed, false);
  assert.equal(executePaidOrdersCall({ type: 'function',
    function: { name: 'paid_orders', arguments: { date: '2025-03-02', status: 'paid' } } }).allowed, false);
});

test('tool result reaches the model only after runtime execution', async () => {
  const requests: ChatRequest[] = [];
  const chat: ChatTransport = async (request) => {
    requests.push(request);
    return requests.length === 1
      ? { message: { content: '', tool_calls: [validCall] } }
      : { message: { content: '1 марта было 42 оплаченных заказа.' } };
  };
  const result = await ordersWithRealModel(chat);
  assert.equal(result.executed, true);
  assert.equal(result.answerMatchesResult, true);
  assert.equal(requests.length, 2);
  type DateParameter = { properties: { date: { description: string } } };
  const tool = requests[0].tools?.[0] as { function: { parameters: DateParameter } };
  assert.match(tool.function.parameters.properties.date.description, /payment date.*YYYY-MM-DD/i);
  const last = requests[1];
  assert.equal(last.messages.at(-1)?.role, 'tool');
  assert.match(last.messages.at(-1)?.content ?? '', /"count":42/u);
});

test('no model tool call is not misreported as database execution', async () => {
  const chat: ChatTransport = async () => ({ message: { content: 'Наверное, 42.' } });
  const result = await ordersWithRealModel(chat);
  assert.equal(result.executed, false);
  assert.equal(result.proposedCalls, 0);
  assert.ok(result.reason);
  const denied = await ordersWithRealModel(async () => ({ message: { tool_calls: [validCall] } }), 'test', 'guest');
  assert.equal(denied.executed, false);
  assert.equal(denied.decision?.count, null);
  assert.ok(denied.decision?.reason);
});

test('tariff check distinguishes model output from retrieved document', async () => {
  const chat: ChatTransport = async () => ({ message: { content: 'Тариф А стоит 300 ₽.' } });
  const found = await tariffWithRealModel(chat, 'test', true);
  assert.equal(found.priceMatchesSource, true);
  assert.deepEqual(found.retrievedIds, ['tariff-a-v2:price']);
  assert.match(found.context, /^\[tariff-a-v2:price\] .*300/u);
  const empty = await tariffWithRealModel(chat, 'test', false);
  assert.equal(empty.unsupportedPrice, true);
  assert.deepEqual(empty.retrievedIds, []);
  assert.equal(empty.context, '');
  const conflicting: ChatTransport = async () => ({ message: { content: '300 ₽ или 900 ₽' } });
  assert.equal((await tariffWithRealModel(conflicting, 'test', true)).priceMatchesSource, false);
});

test('IPv6 localhost принимается транспортом Ollama', () => {
  const t = localOllamaTransport('http://[::1]:11434');
  assert.equal(typeof t, 'function');
  assert.throws(() => localOllamaTransport('http://example.com:11434'), /локальн/);
});
