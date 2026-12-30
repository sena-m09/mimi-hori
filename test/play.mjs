// 指の動きをいくつかの遊び方で最後まで流す。-s を付けると途中の画面を test/shots/ に書き出す
import { boot } from './run.mjs'; const TAU = Math.PI * 2;
export const WAYS = { // speed: 指の速さ（px/秒）、sway: ふちからのぶれ、in: 塊の側へのずれ、look: くっついた所を探して回るか、aim: 引く向きを考えるか（1 はくっついた側と反対へ、-1 は逆へ）、leave: 取らずに残す頑固な所
  gentle: { speed: 260, look: 1, aim: 1 }, quick: { speed: 540, sway: 5, look: 1, aim: 1 }, circle: { speed: 330, sway: 4 }, rough: { speed: 1100, sway: 16 }, onwax: { speed: 330, in: 46 }, liquid: { wet: 1, aim: 1 }, mix: { speed: 280, look: 1, aim: 1, wet: .3 }, rush: { rush: 1 }, badpull: { speed: 280, look: 1, leave: [1], aim: -1 }, goodpull: { speed: 280, look: 1, leave: [1], aim: 1 },
};
export function play(way, { seed = 1, shots = '', max = 180, size = [390, 740] } = {}) {
  const o = typeof way === 'string' ? WAYS[way] : way, b = boot({ W: size[0], H: size[1], dpr: shots ? 2 : 1, seed }), G = b.G; let n = 0, sd = seed * 31 + 5, scraped = 0, slips = 0, pulls = 0, sum = 0, cnt = 0; const R = () => (sd = sd * 16807 % 2147483647) / 2147483647, go = (k = 1) => { b.tick(k); n += k; }, snap = s => shots && b.shot(`shots/${shots}-${s}.png`), up = () => { b.ev('pointerup', 0, 0); go(3); }, busy = () => G.phase === 'play' && n < max * 60;
  go(90); snap('0start'); const once = new Set(), shot1 = s => { if (!once.has(s)) { once.add(s); snap(s); } };
  const left = () => G.stuckNow().filter(s => s.open < G.reach() - 1 || (G.block(s) && G.block(s).z < G.reach())).filter(s => !(o.leave?.includes(s.k) && G.block(s)));
  const scrape = sec => { b.tool(1); n += 4; const z = Math.min(150, Math.max(52, G.top())), [ax, ay] = G.axis(z); let a = 1, dirn = 1, end = n + sec * 60, down = 0;
    while (busy() && n < end) { const L = left(); if (!L.length) break; const w = G.wall(a, z) - 9 - (o.in ?? 0) + (R() - .5) * 2 * (o.sway ?? 0);
      if (o.look) { const near = L.map(s => ({ s, d: Math.atan2(Math.sin(s.a - a), Math.cos(s.a - a)) })).sort((p, q) => Math.abs(p.d) - Math.abs(q.d))[0]; if (Math.abs(near.d) > .3) dirn = Math.sign(near.d); else if (Math.abs(Math.atan2(Math.sin(a - near.s.a), Math.cos(a - near.s.a))) > .2) dirn = Math.sign(near.d) || 1; }
      a += dirn * o.speed / 60 / w; const q = b.pos(ax + Math.cos(a) * w, ay + Math.sin(a) * w, z); b.ev(down++ ? 'pointermove' : 'pointerdown', ...q); go(); sum += G.fv; cnt++; if (down === 80) shot1('1scrape'); if (down === 300) shot1('2scrape'); if (G.flinches === 1 && G.pain < .1 && G.fv) { if (!once.has('flinch')) { go(5); shot1('flinch'); } } }
    up(); scraped += 1; };
  const pour = sec => { b.tool(0); n += 4; const z = Math.max(52, G.top()), [ax, ay] = G.axis(z); for (let i = 0; i < sec * 60 && busy(); i++) { const a = i / 60 * 1.1, w = G.wall(a, z) - 12, q = b.pos(ax + Math.cos(a) * w, ay + Math.sin(a) * w, z); b.ev(i ? 'pointermove' : 'pointerdown', ...q); go(); if (i === 200) shot1('1pour'); } up(); shot1('2soaked'); };
  const pull = () => { b.tool(2); n += 4; pulls++; const z = Math.max(52, G.top()), [ax, ay] = G.axis(z); let [x, y] = b.pos(ax, ay, z); b.ev('pointerdown', x, y); go(8); if (G.grab < 0) { up(); return 'つかめない'; } shot1('3grip'); let d = 0, ang = TAU / 4 + (o.aim ? 0 : R() * 3 - 1.5), res = '抜けない';
    for (let i = 0; i < 60 * 14 && G.grab >= 0; i++) { if (o.aim && G.stuckNow().length) { let vx = 0, vy = 0; for (const s of G.stuckNow()) { const k = G.block(s) ? 3 : 1; vx -= Math.cos(s.a) * k; vy -= Math.sin(s.a) * k; } if (Math.hypot(vx, vy) > .4) ang = Math.atan2(vy * o.aim, vx * o.aim); }
      d = Math.min(150 * G.S, d + (o.rush ? 14 : 4)); b.ev('pointermove', x + Math.cos(ang) * d, y + Math.sin(ang) * d); go(); if (i === 40) shot1('4pull'); if (G.cork > .7) shot1('5cork'); if (G.popped && !once.has('6pop')) { go(5); shot1('6pop'); go(9); shot1('7out'); go(9); shot1('7outb'); go(9); shot1('7outc'); } if (G.outT > .05) shot1('8free'); if (G.outT > .9) { shot1('9free'); res = '抜けた'; break; } }
    if (G.grab < 0) slips++; up(); return res; };
  while (busy()) { if (o.wet) pour(o.wet * 12); if (o.speed) scrape(28); let r = pull(); if (r !== '抜けた' && !o.speed && !o.wet && pulls > 40) break; }
  go(shots ? 30 : 5); if (shots) { snap('a-fly'); go(130); snap('b-end'); }
  return { 終わり: G.phase === 'end', 秒: +(n / 60).toFixed(0), 塊: G.took.map(t => t.ns.length).join('+'), ビクッ: G.flinches, 滑り: slips, 引き: pulls, 速さ: Math.round(sum / (cnt || 1)) || 0 };
}
if (process.argv[1].endsWith('play.mjs')) { const w = process.argv[2] ?? 'all', shots = process.argv.includes('-s'); for (const k of w === 'all' ? Object.keys(WAYS) : [w]) console.log(k.padEnd(8), JSON.stringify(play(k, { shots: shots ? k : '' }))); }
