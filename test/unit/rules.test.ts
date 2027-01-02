// 計算だけの所の小さなテスト。本物の game.js を、絵を描かずに動かして見る。node --test で流す
import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs';
import { boot, type Booted, type Setup } from '../run.ts'; import { perfect } from '../bonus.ts';
const src = new URL('../../game.js', import.meta.url), MM = .068, KEY = 'mimihori.path5', HIGH = 'mimihori.high5', KEY2 = 'mimihori.path2', HIGH2 = 'mimihori.high2', OLD = 'mimihori.high';
const start = (o: Setup = {}) => boot({ blind: true, src, ...o }), press = (b: Booted, id: string) => { b.draw = true; b.tick(); const u = b.G.ui.find(u => u.id === id); assert.ok(u, `ボタン ${id} がある`); b.ev('pointerdown', u.x + u.w / 2, u.y + u.h / 2); b.ev('pointerup', u.x + u.w / 2, u.y + u.h / 2); };
const clear = (b: Booted) => { for (const i of b.G.above.items) i.where = 'gone'; b.tick(); }, plain = <T>(v: T): T => JSON.parse(JSON.stringify(v)); // clear: ぜんぶ取り終えたことにする
const upto = (n: number) => Array.from({ length: n }, (_, i) => i + 1), path = (done: number, owed: number, gear: string[], clear = upto(done)) => ({ done, clear, owed, gear }), saved = (v: unknown) => ({ [KEY]: typeof v === 'string' ? v : JSON.stringify(v) });

test('点: 大物は大きさ×長さ、小さいものは大きさ×40、薄いものは大きさの1.5乗×8。10点きざみ', () => {
  const { G } = start(), one = (i: object) => { G.tray.length = 0; G.tray.push(i as Got); return G.total; }, ten = (v: number) => Math.round(v / 10) * 10;
  assert.equal(one({ kind: 'big', area: 20000, mm: 20 }), ten(20000 * MM * MM * 20));
  assert.equal(one({ kind: 'flake', r: 20 }), ten(Math.PI * (20 * MM) ** 2 * 40));
  assert.equal(one({ kind: 'film', mm2: 50 }), ten(50 ** 1.5 * 8));
});
test('点: 割ると、合わせた点が減る', () => {
  const { G } = start(), sum = (a: object[]) => { G.tray.length = 0; G.tray.push(...a as Got[]); return G.total; };
  for (const area of [4000, 12000, 30000]) for (const mm of [8, 15, 30]) for (const k of [.2, .5]) assert.ok(sum([{ kind: 'big', area: area * k, mm: mm * k }, { kind: 'big', area: area * (1 - k), mm: mm * (1 - k) }]) < sum([{ kind: 'big', area, mm }]));
  for (const mm2 of [366, 760]) assert.ok(sum([{ kind: 'film', mm2: mm2 / 2, worth: .06 }, { kind: 'film', mm2: mm2 / 2, worth: .06 }]) < sum([{ kind: 'film', mm2, worth: .06 }]));
  for (const mm2 of [20, 60, 120]) assert.ok(sum([{ kind: 'film', mm2: mm2 / 2 }, { kind: 'film', mm2: mm2 / 2 }]) < sum([{ kind: 'film', mm2 }]));
});
test('最高点: 上がったときだけ、レベルごとに残る', () => {
  const b = start({ store: { [HIGH]: '{"1":500}' } }), play = (r: number) => { b.G.reset(undefined, 1); b.G.tray.push(b.G.above.chip(r)); const n = b.G.total; clear(b); return n; };
  assert.ok(play(8) < 500); assert.equal(JSON.parse(b.kept[HIGH])[1], 500); const n = play(60); assert.ok(n > 500); assert.deepEqual(JSON.parse(b.kept[HIGH]), { 1: n });
});
test('強化: 手触りの数字に、書いた倍率がそのまま掛かる。外すと元に戻る', () => {
  const b = start(), { G } = b; for (const q of G.GEARS) for (const [key, of] of [['above', G.above], ['sheet', G.film]] as ['above' | 'sheet', { T: Feel }][]) { G.path = path(5, 0, []); const was = plain(of.T); G.path = path(5, 0, [q.id]); const now = plain(of.T); G.path = path(5, 0, []);
    for (const k of Object.keys(was)) { const m = q[key]?.[k] ?? 1, want = [was[k]].flat().map(v => v * m); assert.deepEqual([now[k]].flat(), want, `${q.id} ${key}.${k}`); } assert.deepEqual(plain(of.T), was); }
});
test('強化: 倍率を書いた数字は、どれも本当にある', () => {
  const { G } = start(); G.enter(G.above.items.find(i => i.kind === 'big')!); const has = { side: G.side.T, above: G.above.T, sheet: G.film.T };
  for (const q of [...G.GEARS, ...G.ITEMS]) for (const [key, of] of Object.entries(has) as ['side' | 'above' | 'sheet', Feel][]) for (const k of Object.keys(q[key] ?? {})) assert.ok(k in of, `${q.id} の ${key}.${k}`);
});
test('液の量: レベルごとの量と、泡の液の1.25倍', () => {
  const { G } = start(), tanks = (gear: string[]) => [1, 2, 3, 4, 5].map(n => { G.path = path(5, 0, gear); G.reset(undefined, n); return G.tank; });
  assert.deepEqual(tanks([]), [20, 13, 12, 12, 10]); assert.deepEqual(tanks(['foam']), [25, 16, 15, 15, 13]);
});
test('保存: 進み具合は、開き直しても同じ', () => {
  const b = start({ path: null }); clear(b); assert.deepEqual(JSON.parse(b.kept[KEY]), path(1, 1, [])); const c = start({ path: null, store: b.kept }); assert.ok(c.G.picking); press(c, 'upmotor'); press(c, 'take'); assert.equal(c.G.level, 2);
  const d = start({ path: null, store: c.kept }); assert.deepEqual(plain(d.G.path), path(1, 0, ['motor'])); assert.equal(d.G.level, 2); assert.equal(d.G.picking, null);
});
test('保存: 並べ直す前から遊んでいた人は、前の記録も、開いていたレベルもなくならない', () => {
  for (const [store, clear, level] of [[{ [OLD]: '{"1":16500,"2":9000,"3":4000}' }, [1], 2], [{ [OLD]: '{"2":9000}' }, [], 1], [{ 'mimihori.longest': '31' }, [], 1]] as [Record<string, string>, number[], number][]) { const b = start({ path: null, store }); assert.deepEqual(plain(b.G.path), path(3, clear.length, [], clear)); assert.equal(b.G.level, level); if (clear.length) { press(b, 'upmotor'); press(b, 'take'); } b.G.reset(undefined, 4); assert.equal(b.G.level, 4); b.G.tray.push(b.G.above.chip(12)); clear.length && b.tick(); for (const i of b.G.above.items) i.where = 'gone'; b.tick(); assert.equal(b.kept[OLD], store[OLD]); assert.equal(b.kept['mimihori.longest'], store['mimihori.longest']); assert.equal(b.G.path.done, 4); }
  assert.equal(start({ path: null, store: { 'mimihori.longest': '31' } }).G.best, 31);
});
test('液の量: 大物が変わると、その大物の量になる', () => {
  const { G } = start(), A = G.above; G.reset(undefined, 4); const seen = []; for (const i of A.items.filter(i => i.kind === 'big')) { seen.push(G.tank); G.enter(i); G.side.keep(i); A.update(i, true); } seen.push(G.tank); assert.deepEqual(seen, [12, 6, 4, 12]);
});
test('保存: 壊れた中身でも始められる', () => {
  for (const v of ['', '{', 'null', '[]', '{"done":"x","owed":null,"gear":7}', '{"done":-3,"owed":-1,"gear":["ない"]}']) { const { G } = start({ path: null, store: saved(v) }); assert.deepEqual(plain(G.path), path(0, 0, []), v); assert.equal(G.level, 1); }
  assert.deepEqual(plain(start({ path: null, store: saved(path(99, 0, ['motor', 'motor', 'ない'])) }).G.path), path(5, 0, ['motor']));
});
test('保存: 7つの並びで遊んでいた人は、記録、開いていたレベル、強化が残る。新しい4と5は、まだ取り終えていない', () => {
  const all = ['motor', 'hold', 'spring', 'foam', 'fork', 'wide'];
  for (let done = 0; done <= 7; done++) { const gear = all.slice(0, done), high = JSON.stringify(Object.fromEntries(upto(done).map(n => [n, n * 1000]))), store = { [KEY2]: JSON.stringify(path(done, 0, gear)), [HIGH2]: high, 'mimihori.longest': '31' }, b = start({ path: null, store }), { G } = b;
    assert.deepEqual(plain(G.path), path(Math.min(done, 4), 0, gear, upto(Math.min(done, 3)))); assert.equal(G.level, Math.min(done, 3) + 1); assert.equal(G.picking, null); b.draw = true; b.tick(); for (let n = 1; n <= Math.min(done + 1, 5); n++) { press(b, `lv${n}`); assert.equal(G.level, n); }
    G.reset(undefined, 1); G.tray.push(G.above.chip(60)); const n = G.total; clear(b); assert.deepEqual(JSON.parse(b.kept[HIGH]), { ...(done > 1 && { 2: 2000 }), ...(done > 2 && { 3: 3000 }), 1: Math.max(n, done ? 1000 : 0) }); assert.equal(b.kept[HIGH2], high); assert.equal(b.kept[KEY2], store[KEY2]); assert.equal(b.kept['mimihori.longest'], '31'); }
});
test('保存: 途中まで開けていた人は、同じ所から続けられる', () => {
  for (let done = 0; done <= 4; done++) { const gear = ['motor', 'hold', 'spring', 'foam', 'fork'].slice(0, done > 3 ? 5 : done), b = start({ path: null, store: saved(path(done, 0, gear)) }); assert.deepEqual(plain(b.G.path), path(done, 0, gear)); assert.equal(b.G.level, done + 1); press(b, 'lv5'); assert.equal(b.G.level, done > 3 ? 5 : done + 1); }
});
test('保存: 使えない端末でも始められる', () => {
  const b = start({ path: null, shut: true }); assert.equal(b.G.level, 1); clear(b); assert.equal(b.G.path.done, 1);
});
test('大物の形: 同じ種なら同じ形で、大きさと長さがある', () => {
  const b = start(); for (let seed = 1; seed <= 200; seed++) for (const i of [0, 1, 2]) { const p = b.makePlug(seed, i); assert.deepEqual(plain(p), plain(b.makePlug(seed, i))); assert.ok(p.area! > 0 && p.len! > 0 && p.w.every(w => w > 0) && p.stick.every(([k]) => k >= 0 && k < p.w.length), `種 ${seed} の ${i}`); }
});
test('ページ: index.html は plugs.js、game.js の順に読み込む', () => assert.match(fs.readFileSync(new URL('../../index.html', import.meta.url), 'utf8'), /src="plugs\.js"[^]*src="game\.js"/));

test('ボーナス: ぜんぶまるごとなら率は100%。土台の点は変わらず、合計は土台とボーナスの和', () => {
  for (let level = 1; level <= 5; level++) { const { G } = start({ seed: level }); G.reset(undefined, level); perfect(G); const r = G.tally({ used: 0, spent: 0, winces: 0 }); assert.ok(r.rate > .999, `レベル${level}`); assert.equal(r.base, G.total); assert.equal(r.sum, r.base + r.lines.reduce((a, l) => a + l.gain, 0)); assert.ok(r.lines.every(l => l.gain > 0)); assert.ok(r.lines[0].gain > r.lines[1].gain && r.lines[1].gain > r.lines[2].gain && r.lines[2].gain > r.lines[3].gain); }
});
test('ボーナス: 痛がらせる、液を使う、遅いと、その分だけ減り、0より下がらない', () => {
  const { G } = start(); perfect(G); const gain = (n: number, o: { used?: number; spent?: number; winces?: number }) => G.tally({ used: 0, spent: 0, winces: 0, ...o }).lines[n].gain;
  assert.ok(gain(1, {}) > gain(1, { winces: 1 })); assert.equal(gain(1, { winces: 50 }), 0); assert.ok(gain(2, {}) > gain(2, { used: 5 })); assert.equal(gain(2, { used: 999 }), 0); assert.equal(gain(3, { spent: G.par() }), gain(3, {})); assert.ok(gain(3, { spent: G.par() * 1.5 }) < gain(3, {})); assert.equal(gain(3, { spent: 1e5 }), 0);
});
test('ボーナス: 液の割り当ては、強化しても変わらない。早さは、割ると付かない', () => {
  const a = start().G, b = start({ path: path(5, 0, ['foam']) }).G; b.reset(undefined, 1); assert.ok(b.tank > a.tank); assert.equal(b.ration(), a.ration()); perfect(a); a.tray.pop(); assert.equal(a.tally({ used: 0, spent: 0, winces: 0 }).lines[3].gain, 0);
});
test('ボーナス: 使った液は、減らした所で必ず数える', () => { assert.equal(fs.readFileSync(new URL('../../src/game.ts', import.meta.url), 'utf8').match(/\btank(--| -= )/g)!.length, 1); });
test('記録: 前の最高点は消さず、ボーナスを足した点は別の名前で残す', () => {
  const b = start({ store: { [HIGH]: '{"1":99990}' } }); b.G.reset(undefined, 1); perfect(b.G); clear(b); assert.equal(b.G.phase, 'end'); assert.equal(JSON.parse(b.kept[HIGH])[1], 99990); assert.equal(JSON.parse(b.kept['mimihori.top5'])[1], b.G.sums!.sum); assert.equal(JSON.parse(b.kept['mimihori.clean5'])[1], 100);
});
