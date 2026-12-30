// でたらめに触って、エラーや壊れた値、切り替わりの途中で止まることがないかを見る。node monkey.mjs 乱数の種 秒数 レベル
import { boot } from './run.mjs'; let sd = +(process.argv[2] ?? 1) * 7331; const R = () => (sd = sd * 16807 % 2147483647) / 2147483647, secs = +(process.argv[3] ?? 600); let ends = 0, taps = 0, turns = 0;
const b = boot({ dpr: 1, seed: +(process.argv[2] ?? 1) }), G = b.G, level = +(process.argv[4] ?? 1); if (level > 1) G.reset(undefined, level); let x = 200, y = 300, down = false, tx = 200, ty = 300, mode = G.mode, stuck = 0, far = 0;
const skip = () => { const k = R() * G.PLUGS.length | 0; for (const i of G.above.items) if (i.kind === 'big' ? i.plug < k : i.z < G.above.items.find(q => q.plug === k).z - 330) i.where = 'gone'; }; skip(); // ときどき、奥から始める
for (let i = 0; i < secs * 60; i++) {
  const u = R() < .008 && !down && G.ui.find(u => u.id === (R() < .75 ? 'far' : 'near')); if (u) { b.ev('pointerdown', u.x + 20, u.y + 20); b.ev('pointerup', u.x + 20, u.y + 20); } far = Math.max(far, G.above.cam.z);
  if (R() < .02) { taps++; if (down) b.ev('pointerup', x, y); down = !down; x = R() * 390; y = R() < .25 ? R() * 740 : 150 + R() * 330; if (down) b.ev('pointerdown', x, y, R() < .5 ? 'mouse' : 'touch'); }
  if (R() < .06) { tx = R() * 390; ty = 120 + R() * 400; } x += (tx - x) * R() * .3; y += (ty - y) * R() * .3; if (down) b.ev('pointermove', x, y); if (R() < .006) b.key('123'[R() * 3 | 0]); if (R() < .003) b.key('Escape'); if (R() < .004) b.key(R() < .5 ? 'ArrowUp' : 'ArrowDown'); if (R() < .0002) { b.key('r'); skip(); }
  b.draw = i % 30 === 0 || !!G.turn && i % 5 === 0; b.tick(); if (G.mode !== mode) { mode = G.mode; turns++; } stuck = G.turn ? stuck + 1 : 0; if (stuck > 120) throw Error('切り替わりで止まった ' + i);
  if (G.packing && i % 40 === 0) { const u = G.ui.filter(u => typeof u.id === 'string' && (u.id.startsWith('kit') || u.id === 'start')), q = u[R() * u.length | 0]; if (q) { if (down) b.ev('pointerup', x, y); down = false; b.ev('pointerdown', q.x + 20, q.y + 10); b.ev('pointerup', q.x + 20, q.y + 10); } }
  if (G.phase === 'end') { ends++; b.tick(150); if (down) b.ev('pointerup', x, y); down = false; b.key('r'); skip(); }
  for (const v of [G.above.pain, G.above.cam.x, G.above.cam.y, G.above.cam.z, G.above.zoom, G.above.tip.x, G.above.tip.y, G.above.tip.z, G.side.cam, G.side.pain, G.side.tension, ...G.side.node.flatMap(n => [n.x, n.y, n.wet, n.w]), ...G.above.items.flatMap(i => [i.z, i.r, i.wet, i.len, ...i.hp])]) if (!Number.isFinite(v)) throw Error('壊れた値 ' + i);
  const lost = G.above.items.filter(i => !['wall', 'spoon', 'gone'].includes(i.where)); if (lost.length || (G.mode === 'side' && !G.turn && !G.above.items.some(i => i.sec?.node === G.side.node && i.where === 'wall'))) throw Error('迷子 ' + i);
}
console.log('ok', `${secs}秒`, '触った回数', taps, '切り替わった回数', turns, '終わった回', ends, '着いた深さ', Math.round(far));
