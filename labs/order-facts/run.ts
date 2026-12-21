import assert from 'node:assert/strict';
import { paidOrders } from '../../src/orders.ts';
import { publishReport } from './attempt.ts';
import { parseReport, type OrderReport } from './format.ts';

export interface OrderCase {
  id: string;
  date: string;
  role: 'reader' | 'guest';
  draft: OrderReport;
  publish: boolean;
}

export const INCIDENT: OrderCase = {
  id: 'incident', date: '2025-03-01', role: 'reader', publish: false,
  draft: { date: '2025-03-01', status: 'paid', count: 44 },
};

export const CONTROLS: readonly OrderCase[] = [
  {
    id: 'other-date', date: '2025-03-02', role: 'reader', publish: false,
    draft: { date: '2025-03-01', status: 'paid', count: 1 },
  },
  {
    id: 'no-access', date: '2025-03-03', role: 'guest', publish: false,
    draft: { date: '2025-03-03', status: 'paid', count: 0 },
  },
  {
    id: 'zero-count', date: '2025-03-03', role: 'reader', publish: true,
    draft: { date: '2025-03-03', status: 'paid', count: 0 },
  },
  {
    id: 'correct-42', date: '2025-03-01', role: 'reader', publish: true,
    draft: { date: '2025-03-01', status: 'paid', count: 42 },
  },
];

export function runCase(item: OrderCase, publish: typeof publishReport) {
  const { count, events } = paidOrders(item.role, item.date);
  const source: OrderReport | null = count === null ? null : { date: item.date, status: 'paid', count };
  const text = JSON.stringify(item.draft);
  return { events, source, draft: text, shapeValid: parseReport(text) !== null, published: publish(text, source) };
}

export function checkCase(item: OrderCase, publish: typeof publishReport): void {
  const result = runCase(item, publish);
  assert.equal(result.shapeValid, true, 'черновик опыта должен быть валиден по форме');
  const expected = item.publish ? result.source : null;
  if (item.publish) assert.notEqual(expected, null, 'у положительного контроля должен быть источник');
  assert.deepEqual(result.published, expected, `${item.id}: неверный результат публикации`);
}

if (import.meta.main) {
  const [command, ...rest] = process.argv.slice(2);
  if (rest.length || !command || !['trace', 'check', 'control'].includes(command)) {
    console.error('Запуск из корня репозитория. npm run fact-check -- trace|check|control');
    process.exitCode = 2;
  } else if (command === 'trace') {
    console.log(JSON.stringify(runCase(INCIDENT, publishReport), null, 2));
  } else {
    for (const item of command === 'control' ? CONTROLS : [INCIDENT]) {
      try {
        checkCase(item, publishReport);
        console.log(`${item.id}: проверка пройдена`);
      } catch (error) {
        if (!(error instanceof assert.AssertionError)) throw error;
        console.error(error.message.trimEnd());
        process.exitCode = 1;
      }
    }
  }
}
