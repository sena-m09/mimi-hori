// ネタバレ: レベル2の大物を、決めた手順の組で流し、丸ごと抜ける割合と、考えない手順で抜けないかを見る。作者が遊ぶ前に、中身を伝えない
// node level2.ts try 何番目(0〜2) 最初の種 個数  種ごとに合否を出す（種を分けて同時に流せる。種は 3,8,12 のように並べてもよい）
// node level2.ts main 番号 全体数  断面だけだったころのレベル2と同じ塊を、90通りで流す（もとは22通りで丸ごと）
// 手順: L/R その側を、ねばる所までこする  L!/R! ねばっていてもこする  l3/r3 その側へ3滴  w2 2秒待つ
import { boot } from './run.ts'; import { gearOps } from './gearops.ts'; import { OLD } from './old.ts';
export const MAIN2: Plug = { tone: 'a', top: 300, reach: 572, belly: [9], r: 70, w: [42, 41, 40, 46, 54, 61, 63, 62, 64, 65, 61, 57, 51, 45, 37, 28, 19, 11], mat: ['dddggggddddggggggg', 'dddddgggggddddgggg'], stick: [[1, -1], [4, -1], [6, -1], [8, -1], [10, -1, 1], [12, -1], [14, -1], [2, 1], [4, 1, 1], [6, 1], [8, 1], [11, 1], [15, 1]] };
type Result = ReturnType<typeof solve>;
export const solve = (plug: Plug, turn: number, plan: string, max = 90) => {
  const b = boot({ dpr: 1 }), G = b.G, D = G.side; G.reset(OLD.map((q, i) => i === turn ? { tune: { gooMelt: .75, pass: .22, flat: .9 }, tank: 13, ...plug, z: q.z, a: q.a } : { ...q, tank: 13 }), 4); G.bag = []; b.tick(2); G.enter(G.above.items.find(i => i.plug === turn) as Big); b.tick(50);
  let n = 0; const on = () => G.mode === 'side' && !G.turn && n < max * 60, step = (k: number) => { while (k-- > 0 && on()) { b.tick(); n++; } }, at = (x: number, y: number): [number, number] => [D.OX + x * D.S, (y - D.cam) * D.S + 58], top = () => D.node.find(q => !q.gone), tool = (t: number) => { if (G.tool !== t) { b.tool(t); n += 4; } };
  const rub = (side: number, all: boolean, sec = 25) => { if (!on()) return; const t0 = n; tool(1); b.ev('pointerdown', ...at(D.cx(250) + side * 44, Math.min(225, top()!.y - 40))); step(4); while (on() && n - t0 < sec * 60) { const p = D.frontier(side); if (!p) break; const q = D.node[p.i]; if (q.y > D.reach() - 4 || !all && p.goo && D.W2(q, side) < .3) break; b.ev('pointermove', ...at(D.cx(q.y) + side * (D.half(q.y) - 4), q.y - 25 + Math.sin(n / 60 * 13.8) * 17)); step(1); } b.ev('pointerup', 0, 0); step(6); };
  const pinch = (side: number) => { if (!on()) return; const t0 = n; tool(3); b.ev('pointerdown', ...at(D.cx(250) + side * 62, 215)); step(4); while (on() && n - t0 < 3600) { const p = D.frontier(side); if (!p || D.node[p.i].y > D.reach() - 4) break; const q = D.node[p.i]; b.ev('pointermove', ...at(D.cx(q.y) + side * (D.half(q.y) - 4), q.y - 4)); step(1); } b.ev('pointerup', 0, 0); step(6); };
  const pour = (side: number, k: number) => { if (!on()) return; tool(0); const h = top()!, t = G.tank; b.ev('pointerdown', ...at(h.x + side * 24, Math.min(222, h.y - 55))); let g = 0; while (on() && G.tank > t - k && G.tank > 0 && g++ < 600) step(1); b.ev('pointerup', 0, 0); step(30); };
  const pull = () => { if (!on()) return; tool(2); const h = top()!, had = D.node.filter(q => q.gone).length; let [x, y] = at(h.x, h.y - 16); b.ev('pointerdown', x, y - 30); step(2); b.ev('pointermove', x, y); step(10); for (let i = 0, o = 0; i < 480 && on() && D.grab >= 0; i++) { y = Math.max(90, y - 260 / 60); b.ev('pointermove', x, y); step(1); if (D.outT && ++o > 40) b.ev('pointerup', x, y); } b.ev('pointerup', x, y); step(20); return D.node.filter(q => q.gone).length > had; };
  for (const op of plan.split(' ')) { const c = op[0], k = +op.slice(1); if (c === 'F' || c === 'H') gearOps({ b, G, D, on, step, at, tool })[c](); if (c === 'L' || c === 'R') rub(c === 'L' ? -1 : 1, op[1] === '!'); if (c === 'l' || c === 'r') pour(c === 'l' ? -1 : 1, k); if (c === 'A' || c === 'B') pinch(c === 'A' ? -1 : 1); if (c === 'w') step(k * 60); if (c === 'p') pull(); }
  while (on()) if (!pull()) { rub(-1, true, 10); rub(1, true, 10); }
  const big = [...G.tray, ...G.fly.map(f => f.i)].filter(i => i.kind === 'big'); return { 終: G.mode !== 'side' || !!G.turn, 丸: big.length === 1 && big[0].whole, 秒: +(n / 60).toFixed(1), 数: big.length };
};
const TANK = 13; export const PLANS: string[] = []; for (const [A, B] of [['L', 'R'], ['R', 'L']]) for (const x of [2, 3, 4, 6, 8]) for (const y of [0, 2, 4]) for (const deep of ['l', 'r', 'lr']) { const a = A.toLowerCase(), b = B.toLowerCase(), rest = TANK - x - y; PLANS.push(`${A} ${B} ${a}${x} w4 ${A} ${B} ${y ? b + y + ' w4 ' : ''}${A} ${B} ${deep.length > 1 ? `l${rest >> 1} r${rest - (rest >> 1)}` : deep + rest} w5 L R`); }
// 考えない手順: 引くだけ、こするだけ、液だけ、全部こすって全部かける、液を先に全部
export const NAIVE = ['p', 'L! R!', 'l7 r6 w5', 'l13 w5', 'r13 w5', 'L! R! l7 r6 w5', 'l7 r6 w5 L! R!'];
// ピンセットだけで済ませる引き方。A/B 左、右を全部つまんで外す
export const PINCH = ['A B', 'A p B p', 'L R A B', 'L! R! A B', 'l7 r6 w5 A B'];
// 強化した道具で、考えずに済ませる引き方
export const GEARED = ['F p F p', 'F l7 r6 w8 p', 'l7 r6 w8 F p', 'H', 'l7 r6 w8 H', 'F l7 r6 w8 F p'];
export const RANDOM = (seed: number, k: number) => { let s = seed * 7919 + k * 104729 + 1; const r = () => (s = s * 16807 % 2147483647) / 2147483647; r(); return Array.from({ length: 3 + r() * 6 | 0 }, () => { const o = ['L', 'R', 'L!', 'R!', 'l', 'r', 'w', 'p'][r() * 8 | 0]; return 'lrw'.includes(o) ? o + (1 + r() * 6 | 0) : o; }).join(' '); };
if (process.argv[1]?.endsWith('level2.ts')) { const [mode, a, s0, count] = process.argv.slice(2);
  if (mode === 'main') { let whole = 0, stuck = 0, all = 0; for (let i = +a; i < PLANS.length; i += +s0) { const r = solve(MAIN2, 2, PLANS[i]); all++; whole += +r.丸; stuck += +!r.終; } console.log(JSON.stringify({ 全部: all, 丸ごと: whole, 終わらない: stuck })); }
  if (mode === 'try') { const { G } = boot({ dpr: 1 }), t = +a; for (const s of s0.includes(',') ? s0.split(',').filter(Boolean).map(Number) : Array.from({ length: +count }, (_, k) => +s0 + k)) { const p = G.knot(s, t), run = (q: string) => solve(p, t, q), out: { 種: number; 型?: string; 節: number; 少し?: number; 割合?: number; 終わらない?: number } = { 種: s, 型: p.kind, 節: p.w.length };
    const no = (why: string) => console.log(JSON.stringify({ ...out, 合格: false, 理由: why })), whole = (a: Result[]) => a.filter(r => r.丸).length, stuck = (a: Result[]) => a.filter(r => !r.終).length;
    const quick = PLANS.filter((_, i) => i % 5 === 2).map(run), q = whole(quick); out.少し = q; if (q < (t < 2 ? 9 : 2) || t > 1 && q > 7) { no('難しさ'); continue; } // 18通りで見当を付ける
    const naive = NAIVE.slice(0, t < 2 ? 5 : 7).map(run); if (whole(naive)) { no('考えずに抜ける ' + naive.map(r => +r.丸).join('')); continue; } // はじめの2つは、こすってから液をかける、がそのまま答えになる
    const g = t < 2 ? quick : PLANS.map(run); out.割合 = Math.round(whole(g) / g.length * 100); if (t > 1 && (out.割合 < 15 || out.割合 > 35)) { no('難しさ'); continue; }
    out.終わらない = stuck(g) + stuck(naive) + stuck(Array.from({ length: 12 }, (_, k) => solve(p, t, RANDOM(s, k), 200))); console.log(JSON.stringify({ ...out, 合格: !out.終わらない })); } } }
