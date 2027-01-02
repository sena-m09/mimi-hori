// ネタバレ: 強化しても、考えない引き方で大物が丸ごと抜けないかと、レベルが1つずつ開くかを見る。level2.ts、level3.ts、level5.ts の「考えない引き方」を使う
// node gear.ts path              初めて遊ぶ人と同じ所から、取り終える、選ぶ、次へ、を最後まで流す
// GEAR=foam,fork node gear.ts naive 2   その強化で、レベル2（3、5 も）の考えない引き方を、入っている大物全部で流す
// GEAR= node gear.ts pinch 2              ピンセットだけで済ませる引き方を流す（2 と 3）
// GEAR=fork,hold,foam,motor node gear.ts geared 2   強化した道具の動かし方で、考えずに済ませる引き方（2、3、31、5）
// ITEM=swab node gear.ts wipe 3           綿棒でなでるだけの引き方を流す（3、31、5）
// GEAR=foam,fork node gear.ts solve 2   その強化で、考えた手順がどれだけ通るか（強化なしと比べる）
import { boot } from './run.ts'; import * as L2 from './level2.ts'; import * as L3 from './level3.ts'; import * as L5 from './level5.ts';
const KNOTS = [303, 304, 307, 310, 316, 502, 504, 505, 507, 512, 513, 710, 711, 713, 715], HOOKS1 = Array.from({ length: 20 }, (_, i) => i + 1), HOOKS = [7, 11, 12, 52, 53, 56, 106, 112, 118, 153, 155, 161, 164, 167], TANGLES = [1, 3, 5, 9, 12, 13, 28, 53];
const [mode, lv, some] = process.argv.slice(2), only = (a: number[]) => some ? a.filter((_, i) => i % +some === 0) : a;
if (['naive', 'pinch', 'solve', 'wipe', 'geared'].includes(mode)) {
  const { G } = boot({ dpr: 1 }), runs: [seed: number | string, plan: string, r: { 丸: boolean; 終: boolean }][] = [], big = (process.env.GEAR ?? '').includes('foam'), more = (q: string) => big ? q.replace(/([lr])(\d+)/g, (_, c, n) => c + Math.ceil(n * 1.25)) : q; // more: 増えた液も、全部かける
  if (lv === '2') for (const s of only(KNOTS)) for (const q of mode === 'geared' ? L2.GEARED.map(more) : mode === 'pinch' ? L2.PINCH : mode === 'naive' ? L2.NAIVE.map(more) : L2.PLANS.filter((_, i) => i % 5 === 2)) runs.push([s, q, L2.solve(G.knot(s, 2), 2, q)]);
  if (lv === '3') for (const s of only(HOOKS)) { const p = G.hook(s, 1); for (const q of mode === 'geared' ? L3.GEARED : mode === 'wipe' ? L3.WIPE : mode === 'pinch' ? L3.PINCH : mode === 'naive' ? L3.NAIVE : L3.answers(p, 1)) runs.push([s, q, L3.solve(p, 1, q)]); }
  if (lv === '31') for (const s of only(HOOKS1)) for (const q of mode === 'geared' ? L3.GEARED : mode === 'wipe' ? L3.WIPE : L3.PINCH) runs.push([s, q, L3.solve(G.hook(s, 0), 0, q)]); // レベル3の1つ目
  if (lv === '5') for (const s of only(TANGLES)) for (const kit of mode === 'geared' ? [[0, 1, 2]] : L5.KITS) for (const q of mode === 'geared' ? L5.GEARED : mode === 'wipe' ? L5.WIPE : L5.NAIVE) runs.push([`${s}/${kit.join('')}`, q, L5.solve(G.tangle(s), kit, q, { max: 150 })]);
  const won = runs.filter(r => r[2].丸), by: Record<string, number> = {}; for (const r of won) by[r[1]] = (by[r[1]] ?? 0) + 1;
  console.log(JSON.stringify({ 強化: process.env.GEAR ?? '', レベル: lv, 見たもの: mode, 全部: runs.length, 丸ごと: won.length, 終わらない: runs.filter(r => !r[2].終).length, 手順ごと: by }));
}
if (mode === 'path') {
  const b = boot({ dpr: 2, path: null }), G = b.G, ok = (c: unknown, s: string) => { console.log(c ? 'よし' : 'だめ', s); if (!c) process.exitCode = 1; }, finish = () => { G.tray.push(G.above.chip(12)); for (const i of G.above.items) i.where = 'gone'; b.tick(260); };
  ok(G.level === 1 && !G.picking, '初めては、レベル1から'); b.tick(2); b.tool('lv2'); ok(G.level === 1 && G.hint.includes('開く'), '取り終える前は、レベル2を選べない'); b.shot('shots/gear-start.png');
  const picks = (process.argv[3] ?? 'motor,wide,fork,hold,spring,foam').split(',');
  const GIFT = [0, 1, 2, 3, 5, 6], LV = [1, 2, 3, 4, 5], after = (lv: number) => LV[LV.indexOf(lv) + 1] ?? lv;
  for (const [q, lv] of LV.entries()) { const n = q + 1, to = after(lv);
    if (G.packing) { b.shot(`shots/gear-pack.png`); b.tool('kit1'); b.tool('kit0'); ok(G.bag.join() === 'swab', 'もちものは、1つだけ選べる'); b.tool('start'); } finish(); ok(G.path.done === lv && G.path.owed === GIFT[n] - GIFT[n - 1], `レベル${lv}を取り終えると、強化を${GIFT[n] - GIFT[n - 1]}つ選べる`); if (n < 3) b.shot(`shots/gear-end${n}.png`); if (n > 4) break;
    b.tick(2); b.tool('next'); ok(G.picking && !G.ui.some(u => u.id === 'take'), '選ぶまで、先へ進めない'); b.shot(`shots/gear-pick${n}.png`); for (let k = GIFT[n - 1]; k < GIFT[n]; k++) { b.tick(2); b.tool('up' + picks[k]); b.shot(`shots/gear-pick${n}b.png`); b.tick(2); b.tool('take'); } ok(!G.picking && G.level === to && G.path.gear.length === GIFT[n], `選ぶと、レベル${to}が始まる（${G.path.gear.join('、')}、液${G.tank}）`); b.shot(`shots/gear-level${n}.png`);
  }
  b.tick(2); ok(G.ledger, '最後まで取り終えると、総合の点がすぐ出る'); b.tool('lv1'); b.tick(2); b.tool('up' + picks[5]); b.tick(2); b.tool('take'); ok(G.path.gear.length === 6, '5つで、強化が6つともそろう'); ok(G.level === 1 && !G.picking, '取り終えたレベルは、また遊べる'); finish(); ok(G.path.done === 5 && !G.path.owed, 'もう一度取り終えても、強化は増えない');
  G.path = { done: 3, owed: 3, gear: [] }; G.visit(4); for (let k = 0; k < 3; k++) { b.tick(2); b.tool(G.ui.find(u => String(u.id).startsWith('up'))!.id); b.tick(2); b.tool('take'); } ok(G.level === 4 && G.path.gear.length === 3, '前から遊んでいた人は、取り終えた分だけ続けて選べる');
}
