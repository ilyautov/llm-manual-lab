import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import { softmax } from '../src/toy-model.ts';
import { attentionRow } from '../src/tiny-attention.ts';
import { loraEntries } from '../src/math.ts';

interface MockElement {
  value: string;
  textContent: string;
  innerHTML: string;
  style: { width: string };
  attributes: Map<string, string>;
  listeners: Map<string, () => void>;
  addEventListener(event: string, callback: () => void): void;
  setAttribute(name: string, value: string): void;
}

function page() {
  const source = readFileSync(new URL('../interactive/index.html', import.meta.url), 'utf8');
  const match = source.match(/<script>([\s\S]*?)<\/script>/u);
  assert.ok(match, 'the offline page has an inline script');
  const elements = new Map<string, MockElement>();
  const get = (id: string): MockElement => {
    if (!elements.has(id)) elements.set(id, {
      value: id === 'temperature-range' ? '1' : id === 'position-range' ? '1' :
        id === 'matrix-size' ? '4096' : id === 'rank-range' ? '16' : '',
      textContent: '', innerHTML: '', style: { width: '' },
      attributes: new Map(), listeners: new Map(),
      addEventListener(event, callback) { this.listeners.set(event, callback); },
      setAttribute(name, value) { this.attributes.set(name, value); },
    });
    return elements.get(id)!;
  };
  runInNewContext(match[1], { document: { getElementById: get } });
  const change = (id: string, value: string, event = 'input') => {
    get(id).value = value;
    const callback = get(id).listeners.get(event);
    assert.ok(callback, `${id} responds to ${event}`);
    callback();
  };
  return { source, get, change };
}

test('temperature bars use the same softmax as the laboratory', () => {
  const ui = page();
  ui.change('temperature-range', '2');
  const actual = [...ui.get('temperature-bars').innerHTML.matchAll(/<output>([\d,]+)%<\/output>/gu)]
    .map((match) => Number(match[1].replace(',', '.')));
  const expected = softmax([2, 1, 0], 2).map((p) => Math.round(p * 1000) / 10);
  assert.deepEqual(actual, expected);
});

test('causal mask closes future input positions', () => {
  const ui = page();
  ui.change('position-range', '1');
  assert.match(ui.get('attention-rows').innerHTML, /чай.*−∞.*0,0%/u);
  const expected = attentionRow(1).probabilities;
  const shown = [...ui.get('attention-rows').innerHTML.matchAll(/<output>([\d,]+)%<\/output>/gu)]
    .map((match) => Number(match[1].replace(',', '.')));
  assert.deepEqual(shown, expected.map((p) => Math.round(p * 1000) / 10));
  ui.change('position-range', '2');
  assert.doesNotMatch(ui.get('attention-rows').innerHTML, /−∞/u);
});

test('LoRA count and percent respond to rank and matrix size', () => {
  const ui = page();
  ui.change('matrix-size', '1024', 'change');
  ui.change('rank-range', '32');
  assert.equal(ui.get('lora-count').textContent.replace(/\D/gu, ''), String(loraEntries(1024, 1024, 32)));
  assert.equal(ui.get('lora-percent').textContent, '6,25%');
  assert.match(ui.get('weight-track').attributes.get('aria-label') ?? '', /6,25 процента/u);
});

test('Подписи атласа учитывают округление, число закрытых позиций и смысл счётчика LoRA', () => {
  const ui = page();
  function tenths(id: string) {
    return [...ui.get(id).innerHTML.matchAll(/<output>([\d,]+)%<\/output>/gu)]
      .map(m => Math.round(Number(m[1].replace(',', '.')) * 10));
  }
  let rounded = 0;
  for (let i = 30; i <= 300; i += 5) {
    ui.change('temperature-range', String(i / 100));
    const shown = tenths('temperature-bars');
    assert.deepEqual(shown, softmax([2, 1, 0], i / 100).map(p => Math.round(p * 1000)));
    if (shown.reduce((a, b) => a + b) !== 1000) rounded++;
    assert.match(ui.get('temperature-explanation').textContent, /До округления.*100%/u);
  }
  assert.equal(rounded, 15);
  for (let i = 0; i < 3; i++) {
    ui.change('position-range', String(i));
    assert.deepEqual(tenths('attention-rows'), attentionRow(i).probabilities.map(p => Math.round(p * 1000)));
    const caption = ui.get('attention-explanation').textContent;
    if (i < 2) assert.match(caption, /Вес каждой закрытой позиции равен 0%/u);
    else assert.match(caption, /все три входные позиции доступны/iu);
  }
  assert.match(ui.source, /Число параметров в A и B/u);
  for (const size of [1024, 4096, 8192]) {
    ui.change('matrix-size', String(size), 'change');
    for (let rank = 1; rank <= 128; rank++) {
      ui.change('rank-range', String(rank));
      const count = ui.get('lora-count').textContent.replace(/\D/gu, '');
      assert.equal(Number(count), loraEntries(size, size, rank));
    }
  }
});

test('Сравнение моделей различает остановку по лимиту и недопустимое действие', () => {
  const html = readFileSync(new URL('../interactive/models.html', import.meta.url), 'utf8');
  const script = html.match(/<script>([\s\S]*?)<\/script>/u);
  assert.ok(script);
  class Element {
    children: Element[] = [];
    textContent = '';
    style = {};
    classList = {add() {}};
    dataset = {mode:''};
    value = '';
    onclick!: () => void;
    onchange!: () => void;
    setAttribute() {}
    focus() {}
    append(child: Element) { this.children.push(child); }
    replaceChildren() { this.children = []; }
  }
  const elements = new Map<string, Element>();
  function get(id: string) {
    if (!elements.has(id)) elements.set(id, new Element());
    return elements.get(id)!;
  }
  runInNewContext(script[1], {document:{getElementById:get, createElement:() => new Element()}});
  const answer = (i: number) => get('answers').children[i].children[1].textContent;
  const t02 = get('ids').children.find(btn => btn.textContent === 't02');
  assert.ok(t02);
  t02.onclick();
  assert.deepEqual([answer(0),answer(1)], ['Ошибка · ложное «ДА»','Ошибка · ?']);
  get('tabs').children.find(btn => btn.dataset.mode === 'plan')!.onclick();
  get('a').value = 'q3_4';
  get('a').onchange();
  for (const btn of [...get('ids').children]) {
    btn.onclick();
    assert.equal(answer(0),'Ошибка · достигнут лимит генерации, действие не получено');
  }
  get('a').value = 'q2_05';
  get('a').onchange();
  const statuses = get('ids').children.map(btn => { btn.onclick(); return answer(0); });
  assert.ok(statuses.includes('Ошибка · действие недопустимо'));
  assert.match(html, /В каких делах изменилась оценка\?/u);
  assert.match(html, /Без знака \+ или − оценка прежняя/u);
});
