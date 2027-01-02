// レベル2: 手順を並べて最後まで流し、丸ごと抜けるかを見る。 L/R=その側を粘る所までこする  l3/r3=その側へ3滴  w2=2秒待つ
import { boot } from './run.ts';
export function solve(plan: string, { shots, name = 'p', max = 240, rubGoo }: { shots?: boolean; name?: string; max?: number; rubGoo?: boolean } = {}) {
  const b = boot({ dpr: shots ? 2 : 1 }); b.tick(5); b.tool('lv2'); let n = 0; const step = (k: number) => { b.tick(k); n += k; }, G = b.G, top = () => G.node.find(n => !n.gone);
  const rub = (side: number, all: boolean, sec = 25) => { if (!top()) return; const t0 = n; b.tool(1); n += 4; b.ev('pointerdown', ...b.pos(G.cx(250) + side * 44, Math.min(225, top()!.y - 40))); step(4);
    while (n - t0 < sec * 60) { const p = G.frontier(side); if (!p) break; const nd = G.node[p.i], lim = Math.max(568, Math.min(672, top()!.y + 190)); if (nd.y > lim || !all && p.goo && G.W2(nd, side) < .3) break; b.ev('pointermove', ...b.pos(G.cx(nd.y) + side * (G.half(nd.y) - 4), nd.y - 25 + Math.sin(n / 60 * 13.8) * 17)); step(1); } b.ev('pointerup', 0, 0); step(6); };
  const pour = (side: number, k: number) => { b.tool(0); n += 4; const h = top()!, t = G.tank; b.ev('pointerdown', ...b.pos(h.x + side * 24, Math.min(222, h.y - 55))); let g = 0; while (G.tank > t - k && G.tank > 0 && g++ < 600) step(1); b.ev('pointerup', 0, 0); step(30); };
  const pull = () => { b.tool(2); n += 4; const h = top(); if (!h) return; const k = G.took.length; let [x, y] = b.pos(h.x, h.y - 16); b.ev('pointerdown', x, y - 30); step(2); b.ev('pointermove', x, y); step(10); let o = 0; for (let i = 0; i < 480 && G.grab >= 0; i++) { y = Math.max(90, y - 260 / 60); b.ev('pointermove', x, y); step(1); if (shots && i === 64) b.shot(`shots/${name}-pull.png`); if (G.outT && ++o > 40) b.ev('pointerup', x, y); } b.ev('pointerup', x, y); step(20); return G.took.length > k; };
  const state = () => G.stick.filter(s => s.hp > 0).map(s => s.i + (s.side < 0 ? 'L' : 'R') + (s.goo ? 'g' : 'd')).join(' ');
  for (const op of plan.split(' ')) { const c = op[0], k = +op.slice(1); if (c === 'L' || c === 'R') rub(c === 'L' ? -1 : 1, op[1] === '!'); if (c === 'l' || c === 'r') pour(c === 'l' ? -1 : 1, k); if (c === 'w') step(k * 60); }
  const before = state(), wet = G.node.map(n => n.sk.map((s, k) => s === 'dry' ? n.ws[k] : 0)).flat(), dryMax = Math.max(...wet); if (shots) b.shot(`shots/${name}-ready.png`);
  while (G.phase === 'play' && n < max * 60) if (!pull()) { rub(-1, true, 10); rub(1, true, 10); }
  if (shots) { b.tick(150); b.shot(`shots/${name}-end.png`); }
  return { 数: G.took.length, 塊: G.took.map(t => t.ns.length).join('+'), 秒: +(n / 60).toFixed(1), 残り液: G.tank, 引く前: before, 乾いた所: +dryMax.toFixed(2), 終わり: G.phase === 'end' };
}
if (process.argv[1].endsWith('puzzle.ts')) for (const p of process.argv.slice(2)) console.log(p, '=>', JSON.stringify(solve(p)));
