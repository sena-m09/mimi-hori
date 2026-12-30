// 断面で大物を抜くまでの時間の流れを測る。node flow.mjs。main を付けると、main の断面の版と同じ塊で測る（手応えが変わっていないかの確認）
import { boot } from './run.mjs';
const MAIN = { tone: 'a', top: 300, reach: 572, belly: [8], a: -2.3, r: 47, w: [36, 41, 39, 45, 53, 60, 63, 64, 64, 62, 59, 55, 50, 44, 35, 25, 16, 9], stick: [[1, -1], [2, 1], [4, -1, 1], [5, 1], [6, -1], [7, 1, 1], [8, -1], [9, 1], [10, -1, 1], [11, 1], [13, -1], [14, 1]] };
export const flow = (plug, main = false) => {
  const b = boot({ dpr: 1 }), G = b.G, D = G.side, up = 58; if (main) Object.assign(G.PLUGS[plug], MAIN); b.tick(2); G.enter(G.above.items.find(i => i.plug === plug)); b.tick(60); const at = (x, y) => [D.OX + x * D.S, (y - D.cam) * D.S + up], alive = () => D.stick.filter(s => s.hp > 0 && !D.node[s.i].gone).length, st0 = alive(); let n = 0, soak = 0;
  if (G.PLUGS[plug].mat) { b.tool(1); }
  const rub = far => { b.tool(1); for (const side of [-1, 1]) { b.ev('pointerdown', ...at(195 + side * 40, 225)); b.tick(4); n += 4; while (n < 5400) { const f = D.frontier(side); if (!f || D.node[f.i].y > far || f.goo && D.W2(D.node[f.i], side) < .5) break; const y = D.node[f.i].y; b.ev('pointermove', ...at(D.cx(y) + side * 44, y - 36 + Math.sin(n / 60 * 3 * 6.28) * 26)); b.tick(); n++; } b.ev('pointerup', 0, 0); b.tick(10); n += 10; } };
  rub(main ? 560 : D.reach() - 12); for (let k = 0; k < 9 && [-1, 1].some(s => D.frontier(s)?.goo && D.node[D.frontier(s).i].y < D.reach() - 12); k++) { b.tool(0); for (const o of [-9, 9]) { b.ev('pointerdown', ...at(195 + o, 214)); b.tick(90); n += 90; soak += 90; b.ev('pointerup', 0, 0); b.tick(20); n += 20; } rub(D.reach() - 12); }
  const t = n, left = alive(); b.tool(2); const h = D.node.find(n => !n.gone); let [x, y] = at(h.x, h.y - 16); b.ev('pointerdown', x, y - 40); b.tick(2); b.ev('pointermove', x, y); b.tick(12); let m = 0, last = 0, out = 0, strain = 0, a0 = alive(), was = D.pops; const pops = [], T0 = G.torn;
  while (D.grab >= 0 && m < 900 && !G.turn) { y = Math.max(90, y - 260 / 60); b.ev('pointermove', x, y); b.tick(); m++; const a = alive(); if (a < a0) { a0 = a; last = m; } if (!strain && D.tension > .72) strain = m; if (D.pops > was) { pops.push(m); was = D.pops; } if (!out && D.outT > 0) out = m; }
  const s = v => +(v / 60).toFixed(2); return { こする: s(t), うち液: s(soak), こすって切れた: st0 - left, 引いて切れた: left - a0, 引いて最後に切れるまで: s(last), 踏ん張って抜けた時刻: pops.map(s), 外へ出た時刻: s(out), 割れた: G.torn - T0 };
};
if (process.argv[2] === 'main') console.log('main と同じ塊', JSON.stringify(flow(0, true))); else for (const p of [0, 1, 2]) console.log('大物' + (p + 1), JSON.stringify(flow(p)));
