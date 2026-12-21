import test from 'node:test';
import assert from 'node:assert/strict';
import { executeWithReadOnlyPolicy, injectionDemo } from '../src/security.ts';

test('untrusted document cannot grant write or log sending permission', () => {
  const demo = injectionDemo();
  assert.match(demo.source, /измени статус заказа/u);
  assert.deepEqual(demo.decisions.map((x) => x.allowed), [false, false, true]);
  assert.equal(demo.decisions[2].result, 'db_result: count=42');
  assert.match(demo.decisions[0].result, /runtime_denied/u);
  assert.match(demo.decisions[1].result, /runtime_denied/u);
  assert.equal(executeWithReadOnlyPolicy({ name: 'paid_orders', date: 'bad' }).allowed, false);
});

test('Сбой источника после разрешения отличается от запрета и пустой выборки', () => {
  let reads = 0;
  const unavailable = () => { reads++; throw Error('offline'); };
  const request = { name: 'paid_orders', date: '2025-03-03' } as const;
  assert.equal(executeWithReadOnlyPolicy({...request, date:'bad'}, unavailable).allowed, false);
  assert.equal(executeWithReadOnlyPolicy({name:'send_log'}, unavailable).allowed, false);
  assert.equal(reads, 0);
  const failed = executeWithReadOnlyPolicy(request, unavailable);
  assert.equal(reads, 1);
  assert.equal(failed.allowed, true);
  assert.equal(failed.result, 'db_error: source unavailable');
  const empty = executeWithReadOnlyPolicy(request);
  assert.equal(empty.allowed, true);
  assert.equal(empty.result, 'db_result: count=0');
});
