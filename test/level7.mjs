// ネタバレ: レベル7の大物を、決めた手順の組で流し、丸ごと抜ける割合と、考えない手順で抜けないかを見る。作者が遊ぶ前に、中身を伝えない
// node level7.mjs try 何番目(0か1) 最初の種 個数      種ごとに合否を出す（種は 3,8,12 のように並べてもよい）
// node level7.mjs naive 何番目 種,種,…             考えない手順だけを流す
// node level7.mjs plan 何番目 種 手順 [画像の名前]
// 手順: L/R その側を、ねばる所までこする  L!/R! ねばっていてもこする  l3/r3 その側へ3滴  w2 2秒待つ  d しぼむまで待つ  p 引く
import { boot } from './run.mjs';
export const solve = (plug, turn, plan, { max = 150, shots = '' } = {}) => {
  const b = boot({ dpr: shots ? 2 : 1 }), G = b.G, D = G.side; G.reset(undefined, 1); G.reset(G.PLUGS.map((q, i) => i === turn ? { ...plug, z: q.z, a: q.a } : q), 1); G.bag = []; b.tick(2); G.enter(G.above.items.find(i => i.plug === turn)); b.tick(50);
  let n = 0, q = 0; const on = () => G.mode === 'side' && !G.turn && n < max * 60, snap = s => shots && b.shot(`shots/${shots}-${String(q++).padStart(2, 0)}${s.replace('!', '_')}.png`), step = k => { while (k-- > 0 && on()) { b.tick(); n++; } }, at = (x, y) => [D.OX + x * D.S, (y - D.cam) * D.S + 58], top = () => D.node.find(q => !q.gone), tool = t => { if (G.tool !== t) { b.tool(t); n += 4; } };
  const rub = (side, all, sec = 22) => { if (!on()) return; const t0 = n; let h = -1, s0 = null, since = n; tool(1); b.ev('pointerdown', ...at(D.cx(250) + side * 44, Math.min(225, top().y - 40))); step(4); while (on() && n - t0 < sec * 60) { const p = D.frontier(side); if (!p) break; const q = D.node[p.i]; if (q.y > D.reach() - 4 || !all && p.goo && D.W2(q, side) < .3) break; if (p !== s0 || p.hp < h - .02) { s0 = p; h = p.hp; since = n; } if (n - since > 150) break; b.ev('pointermove', ...at(D.cx(q.y) + side * (D.half(q.y) - 4), q.y - 25 + Math.sin(n / 60 * 13.8) * 17)); step(1); } b.ev('pointerup', 0, 0); step(6); };
  const pour = (side, k) => { if (!on()) return; tool(0); const h = top(), t = G.tank; b.ev('pointerdown', ...at(h.x + side * 24, Math.min(222, h.y - 55))); let g = 0; while (on() && G.tank > t - k && G.tank > 0 && g++ < 600) step(1); b.ev('pointerup', 0, 0); step(50); };
  const pull = () => { if (!on()) return; tool(2); const h = top(), had = D.node.filter(q => q.gone).length; let [x, y] = at(h.x, h.y - 16); b.ev('pointerdown', x, y - 30); step(2); b.ev('pointermove', x, y); step(10); for (let i = 0, o = 0; i < 480 && on() && D.grab >= 0; i++) { y = Math.max(90, y - 260 / 60); b.ev('pointermove', x, y); step(1); if (i === 50) snap('pull'); if (D.outT && ++o > 40) b.ev('pointerup', x, y); } b.ev('pointerup', x, y); step(20); return D.node.filter(q => q.gone).length > had; };
  const swollen = () => D.node.some(q => !q.gone && (q.fat ?? 0) > q.w0 * .03); snap('start');
  for (const op of plan.split(' ')) { const c = op[0], k = +op.slice(1); if (c === 'L' || c === 'R') rub(c === 'L' ? -1 : 1, op[1] === '!'); if (c === 'l' || c === 'r') pour(c === 'l' ? -1 : 1, k); if (c === 'w') step(k * 60); if (c === 'd') { let g = 0; while (on() && swollen() && g++ < 1500) step(1); } if (c === 'p') pull(); if (on()) snap(op); }
  const left = on() ? D.stick.filter(s => s.hp > 0 && !D.node[s.i].gone).map(s => (s.side < 0 ? 'L' : 'R') + s.i + (s.goo ? 'g' : '') + (s.strong ? '!' : '')).join() : '', str = on() ? Math.min(...D.link.map(l => l.str)).toFixed(2) : '';
  while (on()) if (!pull()) { rub(-1, true, 10); rub(1, true, 10); }
  const big = [...G.tray, ...G.fly.map(f => f.i)].filter(i => i.kind === 'big'); return { 終: G.mode !== 'side' || !!G.turn, 丸: big.length === 1 && big[0].whole, 秒: +(n / 60).toFixed(1), 数: big.length, 残: left, 弱: str, 液: G.tank };
};
// 考えた引き方。こする順、液をかける側と量、しぼむまで待つか、をかけ合わせる
export const PLANS = []; for (const [A, B] of [['L', 'R'], ['R', 'L']]) for (const [x, y] of [[2, 0], [4, 0], [6, 0], [3, 3], [8, 0], [6, 4], [10, 0]]) for (const dry of ['d', 'w3']) for (const twice of [0, 1]) { const a = A.toLowerCase(), b = B.toLowerCase(); PLANS.push(`${A} ${B} ${a}${x} w3 ${A} ${B} ${y ? `${b}${y} w3 ${B} ${A} ` : ''}${twice ? `${a}${Math.min(4, 12 - x - y)} w4 ${A} ${B} ` : ''}w3 ${A} ${B} ${dry} ${A} ${B}`); }
// 考えない手順: 引くだけ、こするだけ、液を全部かけて引く、全部こすって全部かける
export const NAIVE = ['p', 'L! R!', 'l6 r6', 'l12', 'r12', 'L R l6 r6', 'l6 r6 L! R!', 'l12 L! R!', 'r12 L! R!', 'L! R! l6 r6 w5'];
export const RANDOM = (seed, k) => { let s = seed * 7919 + k * 104729 + 1; const r = () => (s = s * 16807 % 2147483647) / 2147483647; r(); return Array.from({ length: 3 + r() * 7 | 0 }, () => { const o = ['L', 'R', 'L!', 'R!', 'l', 'r', 'w', 'p', 'd'][r() * 9 | 0]; return 'lrw'.includes(o) ? o + (1 + r() * 6 | 0) : o; }).join(' '); };
if (process.argv[1]?.endsWith('level7.mjs')) { const [mode, a, b, c, d] = process.argv.slice(2), { G } = boot({ dpr: 1 }), t = +a;
  if (mode === 'plan') { const p = G.sponge(+b, t); console.log(p.mat, p.stick.map(s => s.join(':')).join(' ')); console.log(JSON.stringify(solve(p, t, c, { shots: d ?? '' }))); }
  if (mode === 'naive') { let whole = 0, stuck = 0, all = 0; for (const s of b.split(',').map(Number)) for (const q of NAIVE) { const r = solve(G.sponge(s, t), t, q); all++; whole += r.丸; stuck += !r.終; } console.log(JSON.stringify({ 全部: all, 丸ごと: whole, 終わらない: stuck })); }
  if (mode === 'try') for (const s of b.includes(',') ? b.split(',').filter(Boolean).map(Number) : Array.from({ length: +c }, (_, k) => +b + k)) { const p = G.sponge(s, t), run = q => solve(p, t, q), whole = a => a.filter(r => r.丸).length, stuck = a => a.filter(r => !r.終).length, naive = NAIVE.map(run), g = PLANS.map(run), rand = Array.from({ length: 10 }, (_, k) => solve(p, t, RANDOM(s, k), { max: 260 }));
    console.log(JSON.stringify({ 種: s, 型: p.kind, 材質: p.mat.join('/'), 考えない: naive.map(r => +r.丸).join(''), 割合: Math.round(whole(g) / g.length * 100), 通り: g.map(r => +r.丸).join(''), でたらめ: whole(rand), 終わらない: stuck(g) + stuck(naive) + stuck(rand) })); }
}
