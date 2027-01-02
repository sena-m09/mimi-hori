// 塗り直しを省いた絵が、毎コマ全部塗り直した絵と同じかを見る。同じ乱数で2つ並べ、同じ指を流す。node picture.ts 乱数の種 コマ数 レベル
// 輪郭のふちの濃さは、塗る範囲が変わるとわずかに変わるので、となりの点の色の幅に入っていれば同じとみなす。絵が残ったり消えたりすれば、ここで止まる
import { boot, type Booted } from './run.ts'; const [seed, frames, level] = [+(process.argv[2] ?? 1), +(process.argv[3] ?? 900), +(process.argv[4] ?? 1)], SLACK = 12, FEW = 12; let sd = seed * 7331; const R = () => (sd = sd * 16807 % 2147483647) / 2147483647;
const two = [false, true].map(reuse => { const b = boot({ dpr: 1, seed }); b.G.reset(undefined, level); b.G.reel.reuse = reuse; return b; }), [plain] = two, G = plain.G, W = plain.W, H = plain.H, both = <R>(f: (b: Booted, k: number) => R) => two.map(f), pixels = (b: Booted) => b.canvas.getContext('2d').getImageData(0, 0, W, H).data, state = (b: Booted) => JSON.stringify([b.G.mode, b.G.phase, b.G.hint, b.G.tank, b.G.total, b.G.ui, b.G.above.items.map(i => [i.where, i.z, i.a, i.hp]), b.G.above.tip, b.G.side.node, b.G.side.tip]);
let down = false, x = 0, y = 0, left = 0, looked = 0, worst = 0; const ev = (t: string) => both(b => b.ev(t, x, y));
for (let n = 0; n < frames; n++) {
  if (G.packing && n % 90 === 80) { const u = G.ui.find(u => u.id === 'start')!; if (down) ev('pointerup'); down = false; x = u.x + 20; y = u.y + 20; ev('pointerdown'); ev('pointerup'); }
  if (n % 300 === 150 && G.mode === 'above' && !G.turn && !G.packing) both(b => { const i = b.G.above.items.find(i => i.where === 'wall' && i.kind !== 'flake'); if (i) b.G.enter(i as Big | Sheet); });
  if (n === frames - 200) both(b => { if (b.G.mode === 'above') { b.G.tray.push(b.G.above.chip(12)); for (const i of b.G.above.items) i.where = 'gone'; } });
  if (--left <= 0) { if (down) { ev('pointerup'); down = false; left = R() < .3 ? 120 : 10; } else { x = 60 + R() * 270; y = 150 + R() * 330; if (R() < .3 && G.ui.length) { const u = G.ui[R() * G.ui.length | 0]; if (!String(u.id).startsWith('lv') && u.id !== 'again') { x = u.x + u.w / 2; y = u.y + u.h / 2; } } ev('pointerdown'); down = true; left = 30 + R() * 90; } } else if (down) { x += (R() - .5) * 24; y += (R() - .5) * 24; ev('pointermove'); }
  both(b => { b.draw = true; b.tick(); }); const [s, t] = both(state); if (s !== t) throw Error(`ゲームの状態が違う ${n}`);
  if (n % 15) continue; const [p, q] = both(pixels); looked++; let far = 0; for (let i = 0; i < p.length; i++) { const v = q[i]; if (Math.abs(p[i] - v) <= SLACK) continue; let lo = 255, hi = 0; for (const o of [-W - 1, -W, 1 - W, -1, 0, 1, W - 1, W, W + 1]) { const u = p[i + o * 4]; if (u < lo) lo = u; if (u > hi) hi = u; } if (v < lo - SLACK || v > hi + SLACK) far++; }
  worst = Math.max(worst, far); if (far > FEW) { both((b, k) => b.shot(`shots/picture-${level}-${k}.png`)); throw Error(`絵が違う ${n} ${G.mode} ${far}`); }
}
console.log('ok', `比べた絵 ${looked}`, `ふちの外で違う点（最大） ${worst}`);
