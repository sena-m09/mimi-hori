// 形式検証。ゲームの決まりを状態の移り変わりとして書き、とりうる状態を全部たどって調べる。node --test で流す
// 何が証明で、何がそうでないかは docs/checks.md
import test from 'node:test'; import assert from 'node:assert/strict'; import { execFile } from 'node:child_process'; import { promisify } from 'node:util'; import { availableParallelism } from 'node:os';
import { boot } from '../test/run.ts'; import { explore, type Next, type Rules } from './explore.ts'; import * as progress from './progress.ts'; import * as play from './play.ts'; import * as reel from './reel.ts'; import { reach } from './reach.ts';
const clean = (r: { bad: unknown[] }) => assert.deepEqual(r.bad, []), src = new URL('../game.js', import.meta.url), names = (r: { bad: { name: string }[] }) => r.bad.map(b => b.name);

test('レベルと強化: どの状態でも決まりが守られ、どこからでも全部取り終えられる', t => {
  const r = explore(progress.checks(progress.model())); clean(r); t.diagnostic(`状態 ${r.states.length}、手 ${r.edges}`);
});
test('レベルと強化: 調べた決まりが、本物の game.js のボタンの動きと、全部の手で同じ', async t => {
  const n = Math.max(1, availableParallelism()), run = promisify(execFile), file = new URL('same.ts', import.meta.url).pathname;
  const out = await Promise.all(Array.from({ length: n }, (_, i) => run(process.execPath, [file, String(i), String(n)]).then(r => r.stdout, e => assert.fail(e.stdout || e.message)))); t.diagnostic(`比べた手 ${out.reduce((a, s) => a + +/比べた手 (\d+)/.exec(s)![1], 0)}`);
});
for (const [i, L] of play.LEVELS.entries()) for (const [name, more] of [['', 1], ['（液を増やす強化あり）', 1.25]] as [string, number][]) test(`レベル${i + 1}${name}: 液は0滴より減らず、満タンをこえず、どこからでも取り終えられる`, t => {
  const r = explore(play.checks(play.model(L, { more }))); clean(r); t.diagnostic(`状態 ${r.states.length}、手 ${r.edges}`);
});
test('液: 本物の量、ものの数、薄いものへの出入りが、調べた決まりと同じ（見本だけ）', () => { // 全部の状態ではなく、いくつかの場面だけを本物で見る
  const b = boot({ blind: true, src }), G = b.G, wait = () => { for (let k = 0; k < 120 && G.turn; k++) b.tick(); }, pour = () => { const t = G.tank, x = b.W / 2, y = 300; b.draw = true; b.tick(); b.tool(0); b.ev('pointerdown', x, y); for (let k = 0; k < 60 && G.tank === t && t; k++) b.tick(); b.ev('pointerup', x, y); b.tick(3); return t - G.tank; };
  for (const [i, L] of play.LEVELS.entries()) for (const more of [1, 1.25]) {
    G.path = { done: 5, owed: 0, gear: more > 1 ? ['foam'] : [] }; G.reset(undefined, i + 1); assert.equal(G.packing, !!L.bag); G.bag = []; const M = play.model(L, { more }), items = G.above.items, sheets = items.filter(q => q.kind === 'sheet');
    const full = M.full(L.tanks.length); assert.equal(G.tank, full); assert.equal(items.filter(q => q.kind === 'big').length, L.tanks.length); assert.equal(sheets.length, L.sheets); assert.equal(sheets.some(q => q.cap), !!L.cap);
    for (const q of sheets) { G.enter(q); wait(); assert.equal(G.mode, 'film'); const t = G.tank; if (M.film) assert.equal(t, M.film); let used = pour(); used += pour(); assert.ok(used >= 2); b.key('Escape'); wait(); assert.equal(G.mode, 'above'); assert.equal(G.tank, M.film ? full : t - used); G.enter(q); wait(); assert.equal(G.tank, t - used); b.key('Escape'); wait(); }
    const big = items.find(q => q.kind === 'big'); if (!big) continue; G.enter(big); wait(); assert.equal(G.mode, 'side'); for (let k = 0; k < 400 && G.tank; k++) pour(); assert.equal(G.tank, 0); assert.equal(pour(), 0); assert.equal(G.tank, 0);
  }
});
for (let lv = 1; lv <= 5; lv++) test(`レベル${lv}: はじめの並びのどれを残しても、残りの全部へ行ける。奥へ落ちたものへも行ける`, t => {
  const { looked, bad } = reach(lv); assert.deepEqual(bad, []); t.diagnostic(`並び ${looked}`);
});

for (const [name, frames] of Object.entries(reel.SETS)) test(`塗り直しを省く: どんな順に変わっても、全部塗り直した画面と同じ（${name}）`, t => {
  const r = reel.look(frames); assert.equal(r.bad, null); t.diagnostic(`状態 ${r.states}、手 ${r.edges}`);
});
// 調べ方そのものの確認: わざと決まりを壊すと、見つけられるか
test('調べ方: わざと壊した決まりを見つける', () => {
  const look = (over: Partial<Rules<progress.State>>, M = progress.model()) => names(explore({ ...progress.checks(M), ...over, first: true })), M = progress.model(), swap = (f: (s: progress.State, did: string, to: progress.State) => progress.State) => ({ next: (s: progress.State) => M.next(s).map(([d, to]): Next<progress.State> => [d, f(s, d, to)]) });
  assert.ok(look(swap((s, d, to) => d === 'lv4' && !s.to && !s.owed ? { ...to, level: 4 } : to)).includes('開いていないレベルにはいない')); // 鍵のかかったレベルへ入れる
  assert.ok(look(swap((s, d, to) => d === 'take' ? { ...to, owed: s.owed } : to)).includes('強化は、取り終えたレベルの数で決まる分だけ')); // 強化を何度でももらえる
  assert.ok(look(swap((s, d, to) => d === '取り終える' ? { ...to, done: s.done, clear: s.clear, owed: s.owed } : to)).includes('どこからでも最後まで行ける')); // 取り終えても進まない
  const P = play.model(play.LEVELS[2]), sees = (f: (s: play.State, did: string, to: play.State) => play.State) => names(explore({ ...play.checks(P), next: s => P.next(s).map(([d, to]): Next<play.State> => [d, f(s, d, to)]) }));
  assert.ok(sees((s, d, to) => d === '液を1滴' ? { ...to, tank: s.tank < 0 ? s.tank : s.tank - 1 } : to).includes('液は0滴より減らない')); // 0滴でも出る
  assert.ok(names(explore({ ...play.checks(P), next: s => P.next(s).filter(([d]) => s.tank || d !== '大物を取る') })).includes('どこからでも最後まで行ける')); // 液がないと大物を取れない
});
test('調べ方: 塗り直しを省く決まりをわざと壊すと、見つける', () => {
  const broken = (a: string, b: string) => Object.values(reel.SETS).some(frames => reel.look(frames, js => { assert.ok(js.includes(a), `壊す所が見つからない: ${a}`); return js.replace(a, b); }).bad);
  assert.ok(broken('f.under === underOf(k)', 'true')); // 下の段が変わっても、重ねた絵を使い続ける
  assert.ok(broken('reach(s.now, b); reach(s.shown, b);', 'reach(s.now, b);')); // 消えた所を塗り直さない
  assert.ok(broken('join(s.box!); join(s.wasBox!);'.replaceAll('!', ' '), 'join(s.box );')); // その場で描く段の、前にいた所を塗り直さない
  assert.ok(broken(' : !strips[k].wasLive', ' : true')); // その場で描く段が、ふつうの段に変わったときに、前にいた所を塗り直さない
  assert.ok(broken('if (kept) { kept = false; s.now = s.shown; return; }', '')); // 前のコマのままにするはずの段に、捨てるはずのものを描く
  assert.ok(broken('dirty() { stale = true;', 'dirty() {')); // 画面の大きさが変わっても、塗り直さない
});
