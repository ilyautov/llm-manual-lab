import assert from 'node:assert/strict';
import { test } from 'node:test';
import { readFileSync } from 'node:fs';
import { checkCase, CONTROLS, INCIDENT, runCase } from '../labs/order-facts/run.ts';
import { parseReport } from '../labs/order-facts/format.ts';
import { verifyReport } from '../labs/order-facts/verify.ts';

test('проверка формы пропускает неверное число, сверка с источником его блокирует', () => {
  const onlyShape = (text: string) => parseReport(text);
  const result = runCase(INCIDENT, onlyShape);
  assert.equal(result.shapeValid, true);
  assert.notEqual(result.published?.count, result.source?.count);
  assert.throws(() => checkCase(INCIDENT, onlyShape), /incident/);
  checkCase(INCIDENT, verifyReport);
});

test('сверка проверяет дату и наличие доступа, а подтверждённый ноль публикует', () => {
  const countOnly = (text: string, source: Parameters<typeof verifyReport>[1]) => {
    const report = parseReport(text);
    return report?.count === source?.count ? report : null;
  };
  checkCase(INCIDENT, countOnly);
  assert.throws(() => checkCase(CONTROLS[0], countOnly), /other-date/);
  for (const item of CONTROLS) checkCase(item, verifyReport);
  assert.equal(parseReport('{"date":"2025-03-03","status":"paid","count":"0"}'), null);
});

test('контроль отличает подтверждённые 42 заказа от черновика с 44 и от запрета всех положительных отчётов', () => {
  const correct = CONTROLS.find(item => item.id === 'correct-42');
  assert.ok(correct);
  const zeroOnly = (text: string, source: Parameters<typeof verifyReport>[1]) =>
    source?.count === 0 ? verifyReport(text, source) : null;
  const original = runCase(INCIDENT, verifyReport);
  const confirmed = runCase(correct, verifyReport);
  assert.deepEqual(confirmed.source, original.source);
  assert.equal(confirmed.published?.count, 42);
  assert.equal(original.published, null);
  assert.throws(() => checkCase(correct, zeroOnly), /correct-42/);
});

test('лист аналитика воспроизводит все контрольные трассы исходной проверки формата', () => {
  const file = new URL('../labs/order-facts/analyst-control.md', import.meta.url);
  const traces = readFileSync(file, 'utf8').split('```json')[1].split('```')[0];
  const baseline = CONTROLS.map((item, i) => ({ case: i + 1, ...runCase(item, parseReport) }));
  assert.deepEqual(JSON.parse(traces), baseline);
});
