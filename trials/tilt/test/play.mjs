// ブラウザなしで傾けと液を流し、詰まりを見る。node play.mjs 種の始まり 回数 [でたらめ]
// ふつう: 決まった順に、垂らしては左右へ傾け、ぜんぶ外れてから出す。でたらめ: 傾きも液も適当に動かす
import { readFileSync } from 'node:fs';
const stub = () => new Proxy(function () {}, { get: (t, k) => k in t ? t[k] : k === 'createImageData' ? (w, h) => ({ data: new Uint8ClampedArray(w * h * 4) }) : k === 'measureText' ? () => ({ width: 100 }) : k === Symbol.toPrimitive ? () => 0 : stub(), set: (t, k, v) => (t[k] = v, true), apply: () => stub() });
Object.assign(globalThis, { document: { getElementById: stub, createElement: stub, addEventListener() {} }, matchMedia: () => ({ matches: false }), addEventListener() {}, innerWidth: 390, innerHeight: 844, devicePixelRatio: 1, requestAnimationFrame() {} });
const src = readFileSync(new URL('../tilt.js', import.meta.url), 'utf8').trim().replace(/\}$/, `globalThis.G = { reset, step, press, draw, dist, set seed(v) { seed = v; }, set want(v) { want = v * RAD; }, set drip(v) { drip = v; }, get s() { return { water, lumps, dust, out, laid, tank, used, phase, speed, ang }; } }; }`);
(0, eval)(src); const G = globalThis.G, [from = 1, count = 10, wild] = process.argv.slice(2); let bad = 0; const all = [];
for (let n = +from; n < +from + +count; n++) {
  G.seed = n; G.reset(); let r = n * 7919 % 2147483647, t = 0, worst = 0, ms = 0; const rand = () => (r = r * 16807 % 2147483647) / 2147483647;
  const run = (deg, sec) => { G.want = deg; for (let i = 0; i < sec * 120 && G.s.phase === 'play'; i++) { const a = performance.now(); G.step(1 / 120); ms = Math.max(ms, performance.now() - a); t += 1 / 120; for (const p of G.s.water) { worst = Math.max(worst, -G.dist(p.x, p.y)); if (!Number.isFinite(p.x + p.y)) throw Error('液の位置がこわれた'); } } };
  const drops = k => { for (let i = 0; i < k; i++) { G.press(); run(0, .02); G.drip = false; run(0, .3); } };
  while (G.s.phase === 'play' && t < 400) if (wild) { if (rand() < .5) G.press(); run(rand() * 250 - 125, .3 + rand() * 1.5); G.drip = false; } else { drops(4); run(0, 3); for (const d of [1, -1]) { run(d * 50, 1.5); run(d * 78, 4); } run(0, 2); if (G.s.lumps.every(b => b.loose)) { run(125, 3); run(-125, 3); } }
  G.draw(); const s = G.s; if (s.phase !== 'end') bad++; all.push(s.used); console.log(`種${n} ${s.phase === 'end' ? 'ぜんぶ出た' : '詰まり 残り' + s.lumps.length} ${t.toFixed(0)}秒 液${s.used}滴 壁へのめり込み${worst.toFixed(1)}px 1回の計算${ms.toFixed(1)}ms`);
}
console.log(`詰まり ${bad} / ${count}、液の平均 ${(all.reduce((a, b) => a + b, 0) / all.length).toFixed(1)}滴`);
