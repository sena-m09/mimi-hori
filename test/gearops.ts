// ネタバレ: 強化した道具の動かし方。level2.ts、level3.ts、level5.ts の手順に足して使う
// F: 二股の耳かきで、塊のまん中を上から下までこする   H: 吸盤をはりつけて、引いたまま両側をこすり、持ち直して引く
import type { Booted } from './run.ts';
interface Hand { b: Booted; G: Game; D: SideView; on: () => boolean; step: (k: number) => void; at: (x: number, y: number) => [number, number]; tool: (t: number) => void }
export const gearOps = ({ b, G, D, on, step, at, tool }: Hand) => ({
  F(sec = 25) { if (!on()) return; tool(1); b.ev('pointerdown', ...at(D.cx(250), 215)); step(4); for (let i = 0; i < sec * 60 && on(); i++) { const a = [-1, 1].map(s => D.frontier(s)).filter(Boolean); if (!a.length) break; const y = Math.min(...a.map(s => D.node[s!.i].y)); if (y > D.reach()) break; const q = y - 25 + Math.sin(i * .23) * 17; b.ev('pointermove', ...at(D.cx(q), q)); step(1); } b.ev('pointerup', 0, 0); step(6); },
  H() { if (!on()) return; tool(2); const top = () => D.node.find(q => !q.gone)!; let h = top(), [x, y] = at(h.x, h.y - 16); b.ev('pointerdown', x, y); step(6); for (let i = 0; i < 40 && D.grab >= 0; i++) { b.ev('pointermove', x, y -= 4); step(1); } b.ev('pointerup', x, y); step(4);
    for (const s of [-1, 1]) { if (!on()) return; tool(1); b.ev('pointerdown', ...at(D.cx(250) + s * 44, 215)); step(4); for (let i = 0; i < 1200 && on(); i++) { const p = D.frontier(s); if (!p || D.node[p.i].y > D.reach()) break; const q = D.node[p.i].y; b.ev('pointermove', ...at(D.cx(q) + s * (D.half(q) - 4), q - 25 + Math.sin(i * .23) * 17)); step(1); } b.ev('pointerup', 0, 0); step(6); }
    if (!on()) return; tool(2); h = top(); [x, y] = at(h.x, h.y - 16); b.ev('pointerdown', x, y); for (let i = 0; i < 480 && on() && D.grab >= 0; i++) { b.ev('pointermove', x, y = Math.max(90, y - 4)); step(1); if (D.outT > .6) break; } b.ev('pointerup', x, y); step(20); if (on() && D.peg) { b.ev('pointerdown', 8, 400); step(2); b.ev('pointerup', 8, 400); step(4); } },
});
