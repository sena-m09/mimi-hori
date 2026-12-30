// でたらめに触って、エラーや壊れた値が出ないかを見る。node monkey.mjs 乱数の種 秒数
import { boot } from './run.mjs'; let sd = +(process.argv[2] ?? 1) * 7331; const R = () => (sd = sd * 16807 % 2147483647) / 2147483647, secs = +(process.argv[3] ?? 600); let ends = 0, taps = 0;
const b = boot({ dpr: 1, seed: +(process.argv[2] ?? 1) }), G = b.G; let x = 200, y = 300, down = false, was = 'play', tx = 200, ty = 300;
for (let i = 0; i < secs * 60; i++) {
  if (R() < .02) { taps++; if (down) b.ev('pointerup', x, y); down = !down; x = R() * 390; y = R() < .25 ? R() * 740 : 150 + R() * 330; if (down) b.ev(R() < .5 ? 'pointerdown' : 'pointerdown', x, y, R() < .5 ? 'mouse' : 'touch'); }
  if (R() < .06) { tx = R() * 390; ty = 120 + R() * 400; } x += (tx - x) * R() * .3; y += (ty - y) * R() * .3; if (down) b.ev('pointermove', x, y); if (R() < .004) b.key('123'[R() * 3 | 0]); if (R() < .0002) b.key('r');
  b.draw = i % 30 === 0; b.tick(); if (G.phase !== was) { was = G.phase; if (was === 'end') { ends++; b.tick(150); if (down) b.ev('pointerup', x, y); down = false; b.key('r'); was = 'play'; } }
  for (const v of [G.cork, G.pain, G.zoom, G.tip.x, G.tip.y, G.tip.z, ...G.items.flatMap(i => [i.a, i.z, i.r, i.wet, ...i.hp])]) if (!Number.isFinite(v)) throw Error('壊れた値 ' + i); if (G.items.some(i => !['wall', 'slide', 'spoon', 'cup', 'fly', 'tray'].includes(i.where)) || (G.items.some(i => i.where === 'cup' || i.where === 'slide') && !G.cup)) throw Error('迷子 ' + i);
}
console.log('ok', `${secs}秒`, '触った回数', taps, '終わった回', ends);
