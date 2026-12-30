// 同じ塊を、雑な指と加減した指で最後まで流して比べる
import { boot } from './run.mjs'; let seed = 5; const R = () => (seed = seed * 16807 % 2147483647) / 2147483647;
const left = b => b.G.stick.filter(s => s.hp > 0 && !b.G.node[s.i].gone && b.G.node[s.i].y < 560).length;
export function play(name, { hz, amp, x: jx = 0, inward = 0, shots } = {}, max = 240) {
  const b = boot({ dpr: shots ? 2 : 1 }); b.tick(5); let t0 = 0, n = 0; const step = k => { b.tick(k); n += k; }; let peelT = 0, sp = 0, sn = 0;
  while (b.G.phase === 'play' && n < max * 60) {
    if (left(b)) { b.tool(1); n += 4; for (const side of [-1, 1]) { const h0 = b.G.node.find(n => !n.gone); b.ev('pointerdown', ...b.pos(b.G.cx(250) + side * 44, Math.min(225, h0.y - 40))); step(4);
      while (n < max * 60) { const f = b.G.frontier(side); if (!f || b.G.node[f.i].y > 560) break; const y = b.G.node[f.i].y, tx = b.G.cx(y) + side * (b.G.half(y) - 4 - inward) + (R() - .5) * 2 * jx; b.ev('pointermove', ...b.pos(tx, y - 8 - amp + Math.sin(n / 60 * hz * 6.283) * amp)); step(1); sp += b.G.fv; sn++;
        if (shots && !b.f1 && b.G.pain > .75) { b.shot(`shots/${name}-red.png`); b.f1 = 1; } if (shots && !b.f2 && b.G.flinches === 2 ) { step(12); b.shot(`shots/${name}-flinch.png`); b.f2 = 1; } if (shots && !b.f3 && n > 200) { b.shot(`shots/${name}-mid.png`); b.f3 = 1; } }
      b.ev('pointerup', 0, 0); step(6); } peelT = n / 60; }
    b.tool(2); const h = b.G.node.find(n => !n.gone); if (!h) break; let [x, y] = b.pos(h.x, h.y - 16); b.ev('pointerdown', x, y - 30); step(2); b.ev('pointermove', x, y); step(10); let o = 0;
    for (let i = 0; i < 480 && b.G.grab >= 0; i++) { y = Math.max(90, y - 260 / 60); b.ev('pointermove', x, y); step(1); if (b.G.outT && ++o > 40) b.ev('pointerup', x, y); } b.ev('pointerup', x, y); step(20);
  }
  const r = { 指: name, 平均速さ: Math.round(sp / sn), 剥がす秒: +peelT.toFixed(1), 全部で秒: +(n / 60).toFixed(1), ビクッ: b.G.flinches, 塊: b.G.took.map(t => t.ns.length).join('+'), 終わり: b.G.phase === 'end' }; if (shots) { b.tick(150); b.shot(`shots/${name}-end.png`); } return r;
}
const all = { gentle: { hz: 2.2, amp: 17 }, slow: { hz: 1.2, amp: 14 }, normal: { hz: 3, amp: 22 }, brisk: { hz: 3.5, amp: 30 }, firm: { hz: 3.8, amp: 38, jx: 10 }, rough: { hz: 5, amp: 55, jx: 30 }, wild: { hz: 6, amp: 90, x: 45 }, onwax: { hz: 2.2, amp: 17, inward: 42 } };
if (process.argv[1].endsWith('force.mjs')) for (const k of (process.argv[2] || Object.keys(all).join()).split(',')) console.log(JSON.stringify(play(k, { ...all[k], shots: process.argv.includes('-s') })));
