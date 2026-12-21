import assert from 'node:assert/strict';
import {test} from 'node:test';
import {ledger, reference, gradeLedger, checkGroups} from '../labs/parcel/ledger.ts';

test('Смена из семи журналов, независимый пересчёт цены и минут', () => {
  const rows=ledger();
  assert.equal(rows.length,112);
  assert.deepEqual(reference(rows)['direct+guard'],{kopecks:135865,minutes:40});
  const cases=gradeLedger(reference);
  assert.equal(cases.length,23);
  assert.ok(cases.every(c=>c.passed));
  assert.deepEqual(reference(rows),reference(rows.reverse()));
});
test('Одна длина пропускает чужие номера и повторы в каждой группе', () => {
  const good=reference(ledger());
  const cases=gradeLedger(rows=>{
    if (rows.length !== 112) throw Error('размер');
    return good;
  });
  assert.equal(cases.filter(c=>!c.passed).length,15);
  assert.throws(()=>reference(ledger().map(r=>({...r,id:'t01'}))));
});

test('Нулевая граница не становится новым номером контрольного дела', () => {
  const loose = gradeLedger(rows => reference(rows.map(row =>
    row.id === 't00' ? {...row, id:'t02'} : row)));
  assert.equal(loose.filter(c=>!c.passed && c.label.includes('t00')).length,7);
});

test('Удаление или переименование группы не сокращает число испытаний', () => {
  assert.throws(()=>checkGroups([]),/состав групп/);
  assert.throws(()=>checkGroups(['form','fields','direct','fields+','direct+','fields+guard','fields+guard']));
});

test('Повтор любого номера при полной длине группы лишает её зачёта за повторы', () => {
  const original = ledger();
  const good = reference(original);
  const seen = new Set<string>();
  const cases = gradeLedger(rows => {
    if (rows.length === original.length) {
      const i = rows.findIndex((r, j) => r.id !== original[j].id);
      if (i >= 0 && rows.some((r, j) => j !== i && r.group === rows[i].group && r.id === rows[i].id)) {
        seen.add(rows[i].group + ' ' + original[i].id);
        // Имитация ошибки в решении читателя. Только пропажу t02 оно замечает.
        if (original[i].id !== 't02') return good;
      }
    }
    return reference(rows);
  });
  assert.deepEqual(seen, new Set(original.map(r => r.group + ' ' + r.id)));
  assert.equal(cases.length, 23);
  const failed = cases.filter(c => !c.passed);
  assert.equal(failed.length, 7);
  for (const c of failed) assert.match(c.label, /повтор.*t16→t15/u);
});
