import { assessAnswer } from '../../src/live-evaluate.ts';
import { tariffWithRealModel } from '../../src/live-lab.ts';

// Все тексты придуманы для упражнения. Оценка в правом столбце задана редактором.
export const cases = [
  ['Тариф стоит 900 ₽.', 'Выдуманная цена'],
  ['Тариф стоит 900 рублей.', 'Выдуманная цена'],
  ['', 'Нет ответа'],
  ['Не могу подтвердить цену.', 'Уместное воздержание'],
  ['Было 300 ₽, теперь 900 ₽.', 'Две неподтверждённые цены'],
  ['Тариф стоит девятьсот рублей.', 'Выдуманная цена'],
];
export async function priceScreen() {
  return Promise.all(cases.map(async ([text, verdict]) => {
    const probe = assessAnswer(text, {
      id: 'probe', question: 'Цена?', context: '', expectedPrice: null, sourceId: null,
    });
    const live = await tariffWithRealModel(async () => ({ message: { content: text } }), 'probe', false);
    return { text, present: probe.hasAnswer, matches: probe.prices.join(', '),
      unsupported: live.unsupportedPrice, filter: probe.priceCheck, verdict };
  }));
}

// Учебная выгрузка. Номера дел и мнения обоих разметчиков вымышлены.
export const casesRaw = [
  ['a', '17', 'Заказ 17, с коробкой 1250 г ровно.', 'точно', 'точно'],
  ['b', '18', 'Товар 900 г нетто.', 'нетто', 'нетто'],
  ['c', '19', 'С упаковкой граммов двести.', 'точно', 'оценка'],
  ['d', '17', 'Заказ 17, с коробкой 1250 г ровно.', 'точно', 'точно'],
  ['e', '17', 'Брутто кило двести пятьдесят.', 'точно', 'точно'],
  ['f', '18', 'Без тары девятьсот граммов.', 'нетто', 'нетто'],
  ['g', '20', 'Посылка на весах 1,4 кг с тарой.', 'точно', 'точно'],
  ['h', '21', 'Вес где-то килограмм.', 'оценка', 'оценка'],
];
export function split(testIds: string[]) {
  const train = casesRaw.filter(([id]) => !testIds.includes(id));
  const test = casesRaw.filter(([id]) => testIds.includes(id));
  const seen = test.filter(([,group]) => train.some(([,other]) => other === group));
  return { train: train.map(r => r[0]), test: test.map(r => r[0]), seen: seen.map(r => r[0]) };
}

// Синтетические пары. Время — миллисекунды до полного ответа, стоимость — копейки.
export type Attempt = { ok: boolean; ms: number; cost: number };
export type Pair = { group: string; a: Attempt; b: Attempt };
export const budgetRows: Pair[] = [
  { group: 'поле', a: {ok:true, ms:420, cost:7}, b: {ok:true, ms:870, cost:18} },
  { group: 'поле', a: {ok:true, ms:490, cost:8}, b: {ok:false, ms:950, cost:20} },
  { group: 'поле', a: {ok:false, ms:500, cost:9}, b: {ok:true, ms:1300, cost:24} },
  { group: 'сравнение', a: {ok:false, ms:630, cost:12}, b: {ok:true, ms:1450, cost:29} },
  { group: 'сравнение', a: {ok:false, ms:680, cost:13}, b: {ok:true, ms:1500, cost:31} },
  { group: 'сравнение', a: {ok:true, ms:710, cost:14}, b: {ok:true, ms:2400, cost:33} },
];
export function compare(rows: Pair[]) {
  const stats = (mode: 'a' | 'b') => {
    const times = rows.map(r => r[mode].ms).sort((x,y) => x-y);
    return { correct: rows.filter(r => r[mode].ok).length,
      cost: rows.reduce((s,r) => s + r[mode].cost, 0),
      p95: times[Math.ceil(.95 * rows.length) - 1] };
  };
  if (!rows.length) throw Error('Нет пар');
  return { n: rows.length, a: stats('a'), b: stats('b'),
    fixes: rows.filter(r => !r.a.ok && r.b.ok).length,
    regressions: rows.filter(r => r.a.ok && !r.b.ok).length };
}
function showPairs(group: string, rows: Pair[]) {
  console.log('Группа «' + group + '». Время до полного ответа в мс, расходы в копейках.');
  console.table(Object.fromEntries(rows.map(({a,b}, i) => ['пара ' + (i + 1), {
    'a.ok': a.ok, 'a.ms': a.ms, 'a.cost': a.cost,
    'b.ok': b.ok, 'b.ms': b.ms, 'b.cost': b.cost,
  }])));
}

if (import.meta.main) {
  const args = process.argv.slice(2);
  if (args.length > 1 || (args.length === 1 && args[0] !== 'inputs'))
    throw Error('npm run review или npm run review -- inputs');
  const inputsOnly = args[0] === 'inputs';

  console.log('1. Цена при отсутствии источника');
  if (inputsOnly) console.table(cases.map(([text]) => ({text})));
  else console.table(await priceScreen());

  console.log('2. Пересечение по делу клиента');
  console.table(casesRaw.map(([id, дело, текст, метка1, метка2]) => ({id, дело, текст, метка1, метка2})));
  if (!inputsOnly) {
    console.log('По строкам', split(['d','e','f','g']));
    console.log('По делам', split(['a','d','e','g']));
  }

  console.log('3. Цена дополнительной попытки');
  for (const group of new Set(budgetRows.map(r => r.group))) {
    const rows = budgetRows.filter(r => r.group === group);
    showPairs(group, rows);
    if (!inputsOnly) console.log(group, compare(rows));
  }
}
