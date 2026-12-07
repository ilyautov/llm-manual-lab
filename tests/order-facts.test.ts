import assert from 'node:assert/strict';
import { test } from 'node:test';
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
