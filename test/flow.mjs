// いちばん大きいものを取るまでの時間の流れ（こする→引く→糸が切れる→踏ん張る→抜ける→外へ出る）を測る。node flow.mjs
import { boot } from './run.mjs';
export const flow = () => {
  const b = boot({ dpr: 1 }), G = b.G; let n = 0, x = 0, y = 0, cuts = 0; const go = () => { b.tick(); n++; }, to = (px, py, v) => { for (let k = 0; k < 90; k++) { const d = Math.hypot(px - x, py - y), s = v * G.S / 60; if (d <= s) { x = px; y = py; b.ev('pointermove', x, y + 62); go(); return; } x += (px - x) / d * s; y += (py - y) / d * s; b.ev('pointermove', x, y + 62); go(); } };
  b.tick(60); const i = G.items.filter(i => i.kind === 'block').sort((a, b) => b.r - a.r)[0]; for (const o of G.items) if (o !== i) { o.where = 'tray'; G.tray.push(o); } b.tick(90); b.tool(1);
  const q = G.seen(i); x = q.x; y = q.y; b.ev('pointerdown', x, y + 62); const t0 = n; let k = 0, step = 0, last = [1, 1]; const N = G.T.notch?.block ?? 0, out = {};
  while (!G.freed(i) && n < 3000) { const p = G.seen(i), c = G.at3(...G.axis(i.z), i.z), a = Math.atan2(p.y - c.y, p.x - c.x), sd = i.hp[0] > 0 ? -.75 : .75, w = (k++ % 2 ? 1 : -1) * 9 * G.S; to(p.x - Math.sin(a) * sd * p.r + Math.cos(a) * w, p.y + Math.cos(a) * sd * p.r + Math.sin(a) * w, 260); if (N) for (const e of [0, 1]) { step += Math.ceil(last[e] * N - 1e-6) - Math.ceil(i.hp[e] * N - 1e-6); last[e] = i.hp[e]; } }
  out.こする = n - t0; out.ひと目ずつはがれた回数 = N ? step : 0; b.ev('pointerup', x, y + 62); b.tool(2); const p = G.seen(i); x = p.x; y = p.y; b.ev('pointerdown', x, y + 62); const t1 = n; let tie = i.ties ?? 0, tEnd = 0, tPop = 0, tOut = 0; const c = G.at3(0, 0, 0), a = Math.atan2(p.y - c.y, p.x - c.x), R = G.radius(0) * c.s * 1.12, tx = c.x + Math.cos(a) * R, ty = c.y + Math.sin(a) * R;
  while (n < 6000 && i.where !== 'fly' && i.where !== 'tray') { const d = Math.hypot(tx - x, ty - y), s = Math.min(d, 300 / 60); if (d > .1) { x += (tx - x) / d * s; y += (ty - y) / d * s; } b.ev('pointermove', x, y + 62); go(); if (i.ties !== undefined && i.ties < tie) { tie = i.ties; cuts++; if (!tie) tEnd = n; } if (!tPop && (i.where === 'slide' || i.where === 'cup')) tPop = n; if (!tOut && i.where === 'cup') tOut = n; }
  return { ...out, 糸が切れた回数: cuts, 引いて糸が切れるまで: (tEnd || t1) - t1, 踏ん張り: tPop - (tEnd || t1), 抜けてから外へ出るまで: tOut - tPop, 眺める: n - tOut };
};
const r = flow(); for (const k of Object.keys(r)) if (!k.includes('回数')) r[k] = +(r[k] / 60).toFixed(2); console.log(JSON.stringify(r));
