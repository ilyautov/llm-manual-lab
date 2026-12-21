import test from 'node:test';
import assert from 'node:assert/strict';
import { assessAnswer, runLiveEvaluation, type LiveCase } from '../src/live-evaluate.ts';

const grounded: LiveCase = { id: 'x', question: 'Цена?', context: '[src] 300 ₽',
  expectedPrice: 300, sourceId: 'src' };

test('automatic screen requires both price and source ID', () => {
  assert.deepEqual([assessAnswer('300 ₽ [src]', grounded).priceCheck,
    assessAnswer('300 ₽ [src]', grounded).citationCheck], [true, true]);
  assert.equal(assessAnswer('300 ₽', grounded).citationCheck, false);
  assert.equal(assessAnswer('900 ₽ [src]', grounded).priceCheck, false);
});

test('an unsupported currency figure fails an abstention case', () => {
  const noSource = { ...grounded, expectedPrice: null, sourceId: null };
  assert.equal(assessAnswer('Нет подтверждённой цены.', noSource).priceCheck, true);
  assert.equal(assessAnswer('Кажется, 300 ₽.', noSource).priceCheck, false);
  assert.equal(assessAnswer('Нет цены.', noSource).citationCheck, null);
});

test('Исторический фильтр совпадения ID по подстроке требует сверки полной метки', () => {
  const item = {...grounded, sourceId:'tariff-a-v2'};
  const candidate = '300 ₽ [tariff-a-v20]';
  assert.equal(assessAnswer(candidate, item).citationCheck, true);
  assert.ok(!candidate.includes('[' + item.sourceId + ']'));
});

test('В общий знаменатель попадают и исключённые ответы с ожидаемым ID', async () => {
  const cases = Array.from({length:12}, (_,i) => ({
    ...grounded, id:String(i), sourceId: i < 7 ? 'src' : null,
  }));
  let index = 0;
  const report = await runLiveEvaluation(cases, async () => ({
    model:'demo', done:true, done_reason:index++ === 0 ? 'length' : 'stop',
    message:{content:'300 ₽ [src]'},
  }), 'demo');
  assert.deepEqual(report.excluded, ['0']);
  assert.deepEqual([report.citationsPassed,report.citationsApplicable], [6,7]);
  const usable = report.cases.filter(r => r.usable && r.expectedSource);
  assert.equal(usable.length,6);
  assert.ok(usable.every(r => r.citationCheck));
  assert.match(report.note,/citationsApplicable.*исключён/u);
});
