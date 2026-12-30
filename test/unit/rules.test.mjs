// 計算だけの所の小さなテスト。本物の game.js を、絵を描かずに動かして見る。node --test で流す
import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs';
import { boot } from '../run.mjs';
const src = new URL('../../game.js', import.meta.url), MM = .068, KEY = 'mimihori.path', HIGH = 'mimihori.high';
const start = (o = {}) => boot({ blind: true, src, ...o }), press = (b, id) => { b.draw = true; b.tick(); const u = b.G.ui.find(u => u.id === id); assert.ok(u, `ボタン ${id} がある`); b.ev('pointerdown', u.x + u.w / 2, u.y + u.h / 2); b.ev('pointerup', u.x + u.w / 2, u.y + u.h / 2); };
const clear = b => { for (const i of b.G.above.items) i.where = 'gone'; b.tick(); }, plain = v => JSON.parse(JSON.stringify(v)); // clear: ぜんぶ取り終えたことにする
const path = (done, owed, gear) => ({ done, owed, gear }), saved = v => ({ [KEY]: typeof v === 'string' ? v : JSON.stringify(v) });

test('点: 大物は大きさ×長さ、小さいものは大きさ×40、薄いものは大きさの1.5乗×8。10点きざみ', () => {
  const { G } = start(), one = i => { G.tray.length = 0; G.tray.push(i); return G.total; }, ten = v => Math.round(v / 10) * 10;
  assert.equal(one({ kind: 'big', area: 20000, mm: 20 }), ten(20000 * MM * MM * 20));
  assert.equal(one({ kind: 'flake', r: 20 }), ten(Math.PI * (20 * MM) ** 2 * 40));
  assert.equal(one({ kind: 'film', mm2: 50 }), ten(50 ** 1.5 * 8));
});
test('点: 割ると、合わせた点が減る', () => {
  const { G } = start(), sum = a => { G.tray.length = 0; G.tray.push(...a); return G.total; };
  for (const area of [4000, 12000, 30000]) for (const mm of [8, 15, 30]) for (const k of [.2, .5]) assert.ok(sum([{ kind: 'big', area: area * k, mm: mm * k }, { kind: 'big', area: area * (1 - k), mm: mm * (1 - k) }]) < sum([{ kind: 'big', area, mm }]));
  for (const mm2 of [20, 60, 120]) assert.ok(sum([{ kind: 'film', mm2: mm2 / 2 }, { kind: 'film', mm2: mm2 / 2 }]) < sum([{ kind: 'film', mm2 }]));
});
test('最高点: 上がったときだけ、レベルごとに残る', () => {
  const b = start({ store: { [HIGH]: '{"1":500}' } }), play = r => { b.G.reset(undefined, 1); b.G.tray.push(b.G.above.chip(r)); const n = b.G.total; clear(b); return n; };
  assert.ok(play(8) < 500); assert.equal(JSON.parse(b.kept[HIGH])[1], 500); const n = play(60); assert.ok(n > 500); assert.deepEqual(JSON.parse(b.kept[HIGH]), { 1: n });
});
test('強化: 手触りの数字に、書いた倍率がそのまま掛かる。外すと元に戻る', () => {
  const b = start(), { G } = b; for (const q of G.GEARS) for (const [key, of] of [['above', G.above], ['sheet', G.film]]) { G.path = path(5, 0, []); const was = plain(of.T); G.path = path(5, 0, [q.id]); const now = plain(of.T); G.path = path(5, 0, []);
    for (const k of Object.keys(was)) { const m = q[key]?.[k] ?? 1, want = [was[k]].flat().map(v => v * m); assert.deepEqual([now[k]].flat(), want, `${q.id} ${key}.${k}`); } assert.deepEqual(plain(of.T), was); }
});
test('強化: 倍率を書いた数字は、どれも本当にある', () => {
  const { G } = start(); G.enter(G.above.items.find(i => i.kind === 'big')); const has = { side: G.side.T, above: G.above.T, sheet: G.film.T };
  for (const q of [...G.GEARS, ...G.ITEMS]) for (const [key, of] of Object.entries(has)) for (const k of Object.keys(q[key] ?? {})) assert.ok(k in of, `${q.id} の ${key}.${k}`);
});
test('液の量: レベルごとの量と、大きいスポイトの1.4倍', () => {
  const { G } = start(), tanks = gear => [1, 2, 3, 4, 5].map(n => { G.path = path(5, 0, gear); G.reset(undefined, n); return G.tank; });
  assert.deepEqual(tanks([]), [20, 13, 6, 13, 20]); assert.deepEqual(tanks(['tank']), [28, 18, 8, 18, 28]);
});
test('保存: 進み具合は、開き直しても同じ', () => {
  const b = start({ path: null }); clear(b); assert.deepEqual(JSON.parse(b.kept[KEY]), path(1, 1, [])); const c = start({ path: null, store: b.kept }); assert.ok(c.G.picking); press(c, 'upsoft'); press(c, 'take'); assert.equal(c.G.level, 2);
  const d = start({ path: null, store: c.kept }); assert.deepEqual(plain(d.G.path), path(1, 0, ['soft'])); assert.equal(d.G.level, 2); assert.equal(d.G.picking, null);
});
test('保存: 壊れた中身でも始められる', () => {
  for (const v of ['', '{', 'null', '[]', '{"done":"x","owed":null,"gear":7}', '{"done":-3,"owed":-1,"gear":["ない"]}']) { const { G } = start({ path: null, store: saved(v) }); assert.deepEqual(plain(G.path), path(0, 0, []), v); assert.equal(G.level, 1); }
  assert.deepEqual(plain(start({ path: null, store: saved(path(99, 0, ['soft', 'soft', 'ない'])) }).G.path), path(5, 0, ['soft']));
});
test('保存: 使えない端末でも始められる', () => {
  const b = start({ path: null, shut: true }); assert.equal(b.G.level, 1); clear(b); assert.equal(b.G.path.done, 1);
});
test('大物の形: 同じ種なら同じ形で、大きさと長さがある', () => {
  const b = start(); for (let seed = 1; seed <= 200; seed++) for (const i of [0, 1, 2]) { const p = b.makePlug(seed, i); assert.deepEqual(plain(p), plain(b.makePlug(seed, i))); assert.ok(p.area > 0 && p.len > 0 && p.w.every(w => w > 0) && p.stick.every(([k]) => k >= 0 && k < p.w.length), `種 ${seed} の ${i}`); }
});
test('ページ: index.html は plugs.js、game.js の順に読み込む', () => assert.match(fs.readFileSync(new URL('../../index.html', import.meta.url), 'utf8'), /src="plugs\.js"[^]*src="game\.js"/));
