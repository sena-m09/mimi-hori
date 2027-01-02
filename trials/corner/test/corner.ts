// レベル3: 手順を並べて最後まで流し、丸ごと抜けるかを見る
//   L8/R8=その側の皮を8番目の節までこする  l4/r4=その側へ4滴  w2=2秒待つ
//   <  >  ^=左、右、真上へ引く  *=当たっているこぶに合わせて向きを変えながら引く。どれも、引っかかったら折れる前に離す。後ろに ! を付けると離さない
import { boot } from './run.ts';
interface Opts { shots?: boolean; name?: string; max?: number; hz?: number; amp?: number }
export function solve(plan: string, { shots, name = 'c', max = 240, hz = 2.2, amp = 17 }: Opts = {}) {
  const b = boot({ dpr: shots ? 2 : 1 }); b.tick(5); b.tool('lv3'); let n = 0; const step = (k: number) => { b.tick(k); n += k; }, G = b.G, top = () => G.node.find(n => !n.gone), log: string[] = [];
  const rub = (side: number, to: number, sec = 20) => { if (!top()) return; const t0 = n; b.tool(1); n += 4; b.ev('pointerdown', ...b.pos(195 + side * 44, 215)); step(4);
    while (n - t0 < sec * 60) { const p = G.frontier(side); if (!p || p.i > to) break; const nd = G.node[p.i]; if (nd.y > 615) break; b.ev('pointermove', ...b.pos(G.cx(nd.y) + side * (G.half(nd.y) - 4), nd.y - 8 - amp + Math.sin(n / 60 * hz * 6.283) * amp)); step(1); } b.ev('pointerup', 0, 0); step(6); };
  const pour = (side: number, k: number) => { if (!top()) return; b.tool(0); n += 4; const h = top()!, t = G.tank; b.ev('pointerdown', ...b.pos(G.cx(Math.max(250, h.y)) + side * 26, Math.min(222, h.y - 40))); let g = 0; while (G.tank > t - k && G.tank > 0 && g++ < 600) step(1); b.ev('pointerup', 0, 0); step(40); };
  const wants = () => { const s = G.node.find(n => !n.gone), k = G.knots.filter(k => !k.done && !G.node[k.i].gone && G.node[k.i].y - k.y < 30 && G.node[k.i].wet < .48).sort((a, b) => (G.node[a.i].y - a.y) - (G.node[b.i].y - b.y))[0]; return k ? -k.side : 0; };
  const pull = (dir: string, brute: boolean) => { const h = top(); if (!h) return; b.tool(2); n += 4; const k = G.took.length; let [x, y] = b.pos(h.x, h.y - 16); b.ev('pointerdown', x, y - 30); step(2); b.ev('pointermove', x, y); step(8); let o = 0, lean = 0, moved = h.y;
    for (let i = 0; i < 720 && G.grab >= 0; i++) { const d = dir === '*' ? wants() : dir === '<' ? -1 : dir === '>' ? 1 : 0; lean += (d - lean) * .12; const hy = G.node[G.grab]; y = Math.max(90, y - 4); b.ev('pointermove', G.cx(hy.y) * G.S + G.OX + lean * 62 * G.S, y); step(1); if (shots && i % 24 === 0) b.shot(`shots/${name}-${log.length}-${String(i).padStart(3, '0')}.png`); if (G.outT && ++o > 40) break; if (!brute && G.caught?.bend! > .3) break; }
    log.push((G.caught ? `${G.caught.i}:${G.caught.why}` : G.took.length > k || G.outT ? '抜' : '-') + '@' + Math.round(moved - h.y)); b.ev('pointerup', x, y); step(20); return G.took.length > k; };
  for (const op of plan.split(' ').filter(Boolean)) { const c = op[0], k = +op.slice(1); if (c === 'L' || c === 'R') rub(c === 'L' ? -1 : 1, op.length > 1 ? k : 17); if (c === 'l' || c === 'r') pour(c === 'l' ? -1 : 1, k); if (c === 'w') step(k * 60); if ('<>^*'.includes(c)) pull(c, op[1] === '!'); }
  const inPlan = G.phase === 'end' && G.took.length === 1; let g = 0;
  while (G.phase === 'play' && n < max * 60) if (!pull('*^<>'[g++ % 4], true) && g % 2 === 0) { rub(-1, 17, 6); rub(1, 17, 6); }
  if (shots) { b.tick(150); b.shot(`shots/${name}-end.png`); }
  return { 数: G.took.length, 塊: G.took.map(t => t.ns.length).join('+'), 秒: +(n / 60).toFixed(1), 残り液: G.tank, 引き: log.join(' '), 理由: G.broke, 手順だけで: inPlan, 終わり: G.phase === 'end' };
}
// 考えずに済む引き方。どれも丸ごと抜けないはず
const naive: Record<string, string | [plan: string, o: Opts]> = { 真上へ引くだけ: '^! ^! ^!', 左へ引くだけ: '<! <! <!', 右へ引くだけ: '>! >! >!', 液だけ: 'l3 r3 w3 *! *! *!', 一か所に液だけ: 'l6 w3 *! *! *!', 両側をこするだけ: 'L R *! L R *! L R *!', 左だけこする: 'L <! L <! L <!', 右だけこする: 'R >! R >! R >!',
  レベル2の解き方: 'L2 R2 l3 r3 w4 L R w3 ^! L R ^! L R ^!', 全部ふやかして全部こする: 'l3 r3 w4 L R *! L R *! L R *!', 奥までこすってから液: 'L R l3 r3 w4 *! L R *!', 雑にこする: ['L R *! L R *!', { hz: 6, amp: 60 }] };
if (process.argv[1].endsWith('corner.ts')) { const a = process.argv.slice(2).filter(p => p !== '-s'), shots = process.argv.includes('-s');
  if (a[0] === 'naive') for (const [k, p] of Object.entries(naive)) { const r = solve(...[p].flat() as [plan: string, o?: Opts]); console.log(`${k}: ${r.数}つ ${r.秒}秒 ${r.理由}${r.終わり ? '' : ' 詰まり'}`); }
  else for (const p of a) console.log(p, '=>', JSON.stringify(solve(p, { shots }))); }
