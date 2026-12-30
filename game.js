{
// ミミホリ — 耳の穴を上からのぞき込み、大小の耳垢を道具3つで1つずつ取る試作。レベル1だけ
// 上から: 調整用の数字 / 穴と耳垢の形 / 状態 / 音 / 動き / 見え方 / 絵 / 入力
// 座標: x は右、y は下、z は耳の奥へ。耳の表面が z=0 で、手前へ出たものは z が負になる
// ── 調整用の数字（手触りはここで変える） ─────────────────────────
const T = {
  gentle: [25, 90], rough: [520, 950], roughEff: .3,               // 指の速さ（px/秒）。ここまでは弱い／ここから雑、雑なときの効き
  painFrom: 620, pain: 1.7, bare: .1, calmDown: .8, shut: .7,      // 痛がり始める速さ、たまる早さ、何もない壁をこすったとき、引く早さ、ビクッとしてから入れるまでの秒数
  scoop: 6.5, scoopWet: .45,                                       // 小さいかけらがはがれる速さ、ぬれて張りついたときの効き
  edge: 1.7, middle: .3, edgeBig: 1.15,                            // 中くらいの端をこすったとき、真ん中をこすったとき、大きいのの端
  goo: .16, gooWet: 1.6, melt: 1.1, drop: .3, run: .1, loosen: .22, // ねばるものをこする効き（乾いたまま、ゆるんだあと）、ゆるむ速さ、1滴のぬれ具合、下へ流れた分、中くらいが液でゆるむ速さ
  chip: 2.6, fall: 85, more: 8,                                    // 雑にこすって割れる早さ、落ちる深さ、増えるかけらの上限
  spill: 1250, room: 3,                                            // 運んでいてこぼす速さ、耳かきに乗る数（小さいの）
  suckLoose: 9, suckSmall: .75, suckWet: 4, suckEdge: .22, suckGoo: .13, slip: 1.5, // 吸引の効き（はがれたもの、小さいの、ぬれたもの、中くらいの端、ねばるもの）、滑るまでの秒数
  far: 92, cork: .75, lever: .13,                                  // 引ききる指の距離、大きいのが抜けるまでの秒数、耳かきでこじるときの速さ
};
const END = 400, F = 420;
const clamp = (v, a, b) => v < a ? a : v > b ? b : v, lerp = (a, b, t) => a + (b - a) * t;
const smooth = (a, b, v) => { v = clamp((v - a) / (b - a), 0, 1); return v * v * (3 - 2 * v); };
const TAU = Math.PI * 2, turn = a => a - TAU * Math.round(a / TAU);
const rnd = seed => { let s = seed; return () => (s = (s * 16807) % 2147483647) / 2147483647; };
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;

// ── 穴と耳垢の形 ───────────────────────────────────────
const HOLE = [[0, 122], [60, 113], [120, 107], [200, 101], [300, 93], [END, 82]]; // 奥の壁まで見えるように、奥へゆるくすぼむ
let puff = 0, sore = 0, clench = 0; // 大きいのが抜けるとき壁がふくらむ量、赤み、ビクッと縮んだ量
const radius = z => { // 奥行き z での穴の太さ
  if (z <= 0) return HOLE[0][1]; const t = (sore * 2 + clench * 13 - puff) * smooth(0, 40, z);
  for (let i = 1; i < HOLE.length; i++) if (z <= HOLE[i][0]) return lerp(HOLE[i - 1][1], HOLE[i][1], (z - HOLE[i - 1][0]) / (HOLE[i][0] - HOLE[i - 1][0])) - t; return HOLE.at(-1)[1] - t;
};
const wave = a => 1 + .03 * Math.sin(2 * a + .7) + .012 * Math.sin(3 * a + 1);
const wall = (a, z) => radius(z) * wave(a), axis = z => { const k = smooth(60, END, z); return [12 * k, -18 * k]; };
// 耳垢 [種類, 向き, 深さ, 大きさ]。向きは右が0で時計回り。手前のものが、同じ向きの奥のものを隠す
// flake: 小さい乾いたかけら、plate: 中くらいの張りついたもの、honey: しっとりねばるもの、block: 奥にはまった大きいの
const LEVEL = [ // 輪に並ぶと歯のように見えるので、片寄せて、大きさも散らす
  ['flake', 2.2, 40, 14], ['flake', 2.62, 92, 9], ['flake', 5.62, 58, 12], ['flake', 4.12, 205, 15], ['flake', .78, 262, 13], ['flake', 5.35, 225, 10],
  ['plate', 3.22, 84, 27], ['plate', .12, 140, 21], ['honey', 4.8, 104, 20], ['honey', 3.42, 214, 16], ['block', 1.5, 196, 36],
];

// ── 状態 ─────────────────────────────────────────────
let items, bits, drops, sparks, rings, tray, fly, tool = 1, phase = 'play', clock = 0, endT = 0, made = 0, uid = 0;
let tip, finger = null, eye = { x: 0, y: 0 }, zoom = .8, shake = 0, slow = 0, hold = 0, glow = 0, lit = 0, hint = '', hintT = 0, told = {}, nudge = -1, nudgeT = 0;
let fv = 0, eff = 0, tr = 0, pain = 0, clenchT = 9, reds = [], flinches = 0, at = 0, on = null, spillT = 0;
let cup = null, force = 0, cork = 0, slipT = 0, showT = 0, puffV = 0, touched = false;
const make = (kind, a, z, r, rand = Math.random) => ({ id: uid++, kind, a, z, r, hp: kind === 'block' ? [1, 1] : [1, 1], wet: 0, loose: false, where: 'wall', hurt: 0, cuts: 0, wob: 0, wobV: 0, fall: 1, z0: z, tilt: 0, lift: 0, spin: rand() * TAU, lump: Array.from({ length: 9 }, () => rand() * 2 - 1) });
const reset = () => {
  const r = rnd(97); uid = 0; items = LEVEL.map(l => make(...l, r)); bits = []; drops = []; sparks = []; rings = []; tray = []; fly = []; reds = []; told = {}; cup = on = null; finger = null;
  pain = sore = clench = fv = eff = tr = flinches = made = force = cork = slipT = showT = puff = puffV = endT = shake = slow = hold = glow = lit = spillT = nudgeT = 0; nudge = -1; clenchT = 9; phase = 'play'; zoom = .8;
  tip = { sx: OX + 46 * S, sy: OY + 158 * S, tx: 0, ty: 0, x: 40, y: 150, z: -46, on: false, scale: 1 }; tip.tx = tip.sx; tip.ty = tip.sy; tip.lx = tip.tx; tip.ly = tip.ty; say('');
};
const live = document.getElementById('live');
const say = (s, t = 3.2) => { hint = s; hintT = s ? t : 0; if (s) live.textContent = s; };
const tellOnce = (k, s, use = -1) => { if (told[k] && clock - told[k] < 9) return; told[k] = clock; say(s, 3.4); nudge = use; nudgeT = use >= 0 ? 3.4 : 0; };
const rest = () => items.filter(i => i.where === 'wall'), held = () => items.filter(i => i.where === 'spoon');

// ── 音（最初に触れたときに始まる） ──────────────────────────
const snd = (() => {
  let ac, out, noise, loops = {}, on = true;
  const start = () => {
    if (!ac) {
      const AC = globalThis.AudioContext || globalThis.webkitAudioContext; if (!AC) return;
      ac = new AC(); out = ac.createGain(); out.gain.value = on ? .9 : 0;
      const lim = ac.createDynamicsCompressor(); lim.threshold.value = -10; out.connect(lim); lim.connect(ac.destination);
      noise = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate); const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      for (const [k, type, f, q] of [['scrape', 'bandpass', 2600, 1.1], ['slide', 'bandpass', 620, 2.2], ['suck', 'lowpass', 420, .8]]) {
        const s = ac.createBufferSource(), b = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = noise; s.loop = true; b.type = type; b.frequency.value = f; b.Q.value = q; g.gain.value = 0;
        s.connect(b); b.connect(g); g.connect(out); s.start(); loops[k] = { b, g };
      }
    }
    if (ac.state !== 'running') ac.resume?.()?.catch?.(() => {});
  };
  const env = (g, t, a, v, d) => { g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(v, t + a); g.gain.exponentialRampToValueAtTime(.0001, t + a + d); };
  const hit = (f, q, v, d, type = 'bandpass', f2, at = 0) => {
    if (!ac || !on) return; const t = ac.currentTime + at, s = ac.createBufferSource(), b = ac.createBiquadFilter(), g = ac.createGain();
    s.buffer = noise; b.type = type; b.frequency.setValueAtTime(f, t); if (f2) b.frequency.exponentialRampToValueAtTime(f2, t + d); b.Q.value = q; env(g, t, .002, v, d); s.connect(b); b.connect(g); g.connect(out); s.start(t, Math.random()); s.stop(t + d + .05);
  };
  const tone = (f, f2, v, d, at = 0, type = 'sine') => {
    if (!ac || !on) return; const t = ac.currentTime + at, o = ac.createOscillator(), g = ac.createGain();
    o.type = type; o.frequency.setValueAtTime(f, t); if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + d * .7); env(g, t, .004, v, d); o.connect(g); g.connect(out); o.start(t); o.stop(t + d + .05);
  };
  return {
    start, get on() { return on; }, toggle() { on = !on; if (out) out.gain.value = on ? .9 : 0; },
    loop(k, v, f) { const l = loops[k]; if (!l) return; l.g.gain.setTargetAtTime(v, ac.currentTime, .03); if (f) l.b.frequency.setTargetAtTime(f, ac.currentTime, .04); },
    kari(p) { hit(2100 * p, 8, .75, .028); tone(1250 * p, 0, .075, .035); },
    necha() { hit(240, 3, .55, .13, 'bandpass', 760); tone(130, 84, .16, .1); }, horo: () => hit(1500 + Math.random() * 900, 1.2, .28, .07, 'bandpass', 500),
    zari: () => hit(500 + Math.random() * 500, .9, .5, .06), poro: () => hit(1000 + Math.random() * 500, 1.6, .5, .05, 'bandpass', 420),
    flinch() { tone(150, 62, .7, .2); tone(480, 860, .22, .09, .01, 'triangle'); hit(380, 1.2, .7, .12); },
    tick: (p = 1) => hit(1700 * p + Math.random() * 1600, 5, .35, .022),
    peel(big) { hit(1200, 1.4, big ? .9 : .6, big ? .16 : .08, 'bandpass', 3800); tone(big ? 190 : 300, big ? 90 : 170, big ? .35 : .16, .1); },
    snap(p) { hit(900 + p * 220, 2.4, .55, .05, 'bandpass', 2600); tone(240 + p * 45, 420 + p * 60, .2, .06); },
    crack() { hit(3200, .8, .8, .05); hit(1500, 1.6, .6, .12, 'bandpass', 500, .02); },
    tear(w) { hit(w > .5 ? 500 : 2400, 1, 1, .16, 'bandpass', w > .5 ? 1500 : 400); tone(160, 60, .5, .14); },
    drop() { const p = .9 + Math.random() * .3; tone(620 * p, 1500 * p, .17, .07); },
    fizz: () => hit(5200 + Math.random() * 3500, 7, .07, .015),
    grip() { tone(520, 210, .25, .07); hit(700, 2, .3, .05); }, slip() { tone(260, 760, .3, .08); hit(900, 1.4, .4, .06); },
    pop(size, wet) {
      tone(95, 42, .95, .34); tone(210, lerp(980, 640, wet), .8, .13); tone(420, lerp(1700, 900, wet), .3, .08, .012);
      hit(700, .8, .9, .09, 'lowpass', 180); if (wet > .35) { hit(420, 2.5, .8, .3, 'bandpass', 1500, .03); hit(900, 3, .5, .16, 'bandpass', 380, .12); }
      for (let i = 0; i < 6 * size; i++) hit(2400 + Math.random() * 2600, 6, .22, .02, 'bandpass', 0, .09 + Math.random() * .3);
    },
    out() { tone(330, 1250, .4, .1); hit(1400, 1, .4, .1, 'bandpass', 3600); },
    shine() { [523, 659, 784, 1047, 1319].forEach((f, i) => tone(f, 0, .13, 1.1, i * .09)); tone(2093, 0, .04, 1.6, .5); },
    set() { tone(170, 90, .5, .12); hit(500, 1, .4, .06, 'lowpass'); }, pick: () => tone(440, 560, .09, .05),
  };
})();
const buzz = p => { try { navigator.vibrate?.(p); } catch {} };

// ── 動き ─────────────────────────────────────────────
const crumb = (x, y, z, n, pow, wet = 0) => { for (let i = 0; i < n && bits.length < 110; i++) { const a = Math.random() * TAU, v = pow * (.3 + Math.random() * .8); bits.push({ x: x + Math.cos(a) * 4, y: y + Math.sin(a) * 4, z, vx: Math.cos(a) * v - x * .3, vy: Math.sin(a) * v - y * .3, vz: -pow * (1 + Math.random() * 1.6), r: 1.2 + Math.random() * 2.2, a, s: (Math.random() - .5) * 12, t: 0, wet, k: Math.random() }); } };
const spark = (x, y, z, n, pow, c = '#fff3cf') => { for (let i = 0; i < n; i++) { const a = Math.random() * TAU, v = pow * (.3 + Math.random()); sparks.push({ x, y, z, vx: Math.cos(a) * v, vy: Math.sin(a) * v, t: 0, d: .4 + Math.random() * .6, r: 2 + Math.random() * 4, c }); } };
const spot = (a, z, inn = 8) => { const [x, y] = axis(z), r = wall(a, z) - inn; return [x + Math.cos(a) * r, y + Math.sin(a) * r, z]; };
const depthOf = i => lerp(i.z0, i.z, smooth(0, 1, i.fall));
const place = i => { const z = depthOf(i), [x, y] = spot(i.a, z, i.r * (.42 + .3 * i.lift)); return [x, y, z]; };
const seen = i => { const q = at3(...place(i)); return { ...q, r: i.r * q.s }; }; // 画面での位置と大きさ
const wallAt = (sx, sy) => { let lo = 0, hi = END; const out = z => { const [x, y] = axis(z), q = at3(x, y, z); return Math.hypot(sx - q.x, sy - q.y) - wall(Math.atan2(sy - q.y, sx - q.x), z) * q.s; }; if (out(END) < 0) return END; if (out(0) > 0) return -1; for (let i = 0; i < 12; i++) { const m = (lo + hi) / 2; if (out(m) < 0) lo = m; else hi = m; } return lo; }; // 画面のその点に見えている壁の深さ
const outside = () => { const q = at3(0, 0, 0); return Math.hypot(tip.sx - q.x, tip.sy - q.y) > radius(0) * q.s * .97; };
// 手前のものに隠れず、ほかと重ならない向きを探す
const freeAngle = (a, z, r) => { let best = a, room = -1; for (let k = 0; k < 14; k++) { const b = a + (k ? (k % 2 ? 1 : -1) * (.18 + k * .11) : 0); let d = 9; for (const i of rest()) if (i.z < z + 60) d = Math.min(d, Math.abs(turn(i.a - b)) * 90 - i.r - r); if (d > 6) return b; if (d > room) { room = d; best = b; } } return best; };
const sink = (i, by = T.fall) => { i.z0 = i.where === 'wall' ? depthOf(i) : Math.max(20, wallAt(tip.sx, tip.sy)); i.where = 'wall'; i.z = Math.min(318, i.z0 + by * (.7 + Math.random() * .5)); i.a = freeAngle(i.a, i.z, i.r); i.fall = 0; i.loose = true; i.lift = 1; i.hurt = 0; }; // 奥へ落ちる。なくならず、また取れる
const shard = i => { if (made >= T.more) return; made++; const n = make('flake', i.a, i.z, 9 + Math.random() * 3); n.z0 = depthOf(i); n.z = clamp(n.z0 + (Math.random() < .5 ? -28 : 46) + Math.random() * 20, 30, 318); n.a = freeAngle(i.a + (Math.random() < .5 ? -.4 : .4), n.z, n.r); n.fall = 0; items.push(n); };
const chipOff = i => { // 雑にさわると、割れてかけらが増えるか、奥へ落ちる
  i.hurt = 0; const p = place(i); crumb(...p, 7, 90, i.wet); shake = Math.max(shake, 5); buzz(20);
  if (i.kind === 'flake') { snd.poro(); sink(i); say('かけらが奥へ落ちた', 2); } else if (i.kind !== 'honey') { snd.crack(); if (i.cuts >= 2 || made >= T.more) { i.hp = i.hp.map(v => Math.max(0, v - .3)); if (freed(i) && !i.loose) letLoose(i); } if (i.cuts < 2 && made < T.more) { i.cuts++; i.r *= .86; shard(i); if (i.kind === 'block' || i.cuts < 2) shard(i); say('割れて、かけらが増えた', 2.4); } }
};
const flinch = a => { // 耳がビクッと縮む。近くのものが割れるか落ちて、少し遠回りになる
  clenchT = 0; pain = 0; flinches++; sore = Math.min(1, sore + .5); shake = Math.max(shake, 12); buzz([30, 20, 30]); snd.flinch(); reds.push({ a, k: 1 }); if (on) chipOff(on); on = null; for (const i of held()) sink(i, 40); say('ビクッとした。やさしくこする', 2.4);
};
const ring = (x, y, z, r, d = .4, c) => rings.push({ x, y, z, t: 0, d, r, c });
const deliver = (i, x, y) => { // 穴の外へ出せた。ティッシュへ飛んでいく
  i.where = 'fly'; fly.push({ i, t: 0, x, y, n: tray.length + fly.length }); const q = back(x, y, -30), big = i.r / 34; ring(...q, -30, 30 + i.r * 2, .4); spark(...q, -30, 4 + i.r / 4 | 0, 70 + i.r * 5); buzz(i.kind === 'flake' ? 8 : 18); if (big > .8) glow = 1;
  const n = tray.length + fly.length; if (i.kind === 'honey') snd.necha(); snd.snap(Math.min(14, n + 1)); touched = true; hintT = 0; if (!rest().length && !held().length && !cup) say('ぜんぶ取れた', 9);
};
const popBlock = i => { // 大きいのがズボッと抜ける
  hold = .06; slow = calm ? 0 : .24; puffV = 260; shake = 14; glow = 1; showT = .75; cork = 0; i.loose = true; i.lift = 1; buzz([28, 20, 45]); snd.pop(.85, i.wet); const p = place(i); crumb(...p, 16, 170, i.wet); spark(...p, 14, 260); ring(...p, 130, .55); ring(0, 0, 0, 210, .6);
};
const tug = (i, dt, side, v) => { i.hp[side] = Math.max(0, i.hp[side] - v * dt); };
const freed = i => i.hp[0] <= 0 && i.hp[1] <= 0;
const letLoose = i => { i.loose = true; i.wobV += 9; const p = place(i); snd.peel(i.kind !== 'flake'); if (i.kind !== 'flake') { crumb(...p, 6, 80, i.wet); ring(...p, 46, .35); buzz(14); } };
const load = () => held().reduce((a, i) => a + (i.kind === 'flake' ? 1 : T.room), 0);
const scoop = i => { const w = i.kind === 'flake' ? 1 : T.room; if (load() + w > T.room) { tellOnce('full', '先に、乗っているものを外へ出す'); return; } i.where = 'spoon'; i.pop = 0; if (i.kind === 'honey') snd.necha(); else snd.kari(i.kind === 'flake' ? 1.4 : .9); buzz(8); };

const contact = reachPx => { // 道具の先がふれているもの。手前にあるものが先
  let best = null; for (const i of rest()) { if (i.fall < .8) continue; const q = seen(i), d = Math.hypot(tip.sx - q.x, tip.sy - q.y) - Math.max(q.r, 11 * S) - reachPx * S - (i === on ? 9 * S : 0); if (d < 0 && (!best || i.z < best.z - 25 || (i.z < best.z + 25 && d < best.d))) best = { i, d, z: i.z }; } return best?.i ?? null;
};
const pick = dt => { // 耳かき。ふれてやさしく動かすとはがれ、先に乗る。そのまま外へ運び出す
  const carry = held(), deep = wallAt(tip.sx, tip.sy), c = at3(0, 0, 0); at = Math.atan2(tip.sy - c.y, tip.sx - c.x); eff = 0; let hurting = false, scr = 0;
  if (carry.length && outside()) { carry.forEach((i, k) => deliver(i, tip.sx + (k - (carry.length - 1) / 2) * 16 * S, tip.sy)); snd.loop('scrape', 0); return false; }
  if (!tip.on || clenchT < T.shut || deep < 0) { on = null; snd.loop('scrape', 0); return false; }
  if (carry.length) { spillT = fv > T.spill ? spillT + dt : 0; if (spillT > .06) { spillT = 0; for (const i of carry) sink(i, 50); snd.poro(); say('こぼれた。ゆっくり運ぶ', 2.2); return false; } }
  on = contact(5); tr += fv * dt; eff = smooth(...T.gentle, fv) * lerp(1, T.roughEff, smooth(...T.rough, fv)); const rude = smooth(...T.rough, fv);
  if (on) {
    const i = on, q = seen(i), [ax, ay] = axis(i.z), o = at3(ax, ay, i.z), side = turn(Math.atan2(tip.sy - o.y, tip.sx - o.x) - i.a) * wall(i.a, i.z) * q.s / Math.max(q.r, 1), good = eff > .6; touched ||= i.loose;
    if (i.loose && i.kind !== 'block') { if (fv > 14) scoop(i); }
    else if (i.kind === 'flake') { const v = eff * T.scoop * (i.wet > .3 ? T.scoopWet : 1); tug(i, dt, 0, v); i.hp[1] = i.hp[0]; if (freed(i)) { letLoose(i); scoop(i); } }
    else if (i.kind === 'honey') { const soft = i.wet > .5; tug(i, dt, 0, eff * (soft ? T.gooWet : T.goo)); i.hp[1] = i.hp[0]; if (!soft) { if (fv > 60) tellOnce('goo', 'ねばって取れない。液を垂らしてみる', 0); } if (freed(i)) { letLoose(i); scoop(i); } }
    else { const big = i.kind === 'block', k = Math.abs(side) > .28 ? (side < 0 ? 0 : 1) : -1, v = eff * (big ? T.edgeBig : T.edge);
      if (!freed(i)) { if (k >= 0) { tug(i, dt, k, i.hp[k] > 0 ? v : 0); if (i.hp[k] <= 0 && fv > 40) tellOnce('other' + i.id, '反対の端が、まだ張りついている'); } else { tug(i, dt, 0, v * T.middle); tug(i, dt, 1, v * T.middle); if (fv > 60) tellOnce('edge', '端をこすって、めくる'); } if (freed(i)) { letLoose(i); if (!big) scoop(i); } }
      else if (big) { tellOnce('stuck', 'はまっている。吸引でくっつけて、外へ引っぱる', 2); cork += dt * T.lever * eff; if (cork >= 1) { popBlock(i); i.where = 'spoon'; i.pop = 0; } } }
    if (i.where === 'wall') { i.hurt += dt * rude * T.chip * (i.kind === 'flake' ? 1.6 : 1); if (i.hurt >= 1) chipOff(i); }
    scr = good ? .35 : clamp(fv / 900, 0, 1); const p = place(i);
    if (tr > (good ? 17 : 26)) { tr = 0; i.wobV += (Math.random() - .5) * 7; if (i.kind === 'honey') { snd.necha(); } else if (good) { snd.kari(i.kind === 'flake' ? 1.35 : i.kind === 'plate' ? 1 : .74); spark(...p, 2, 80, '#ffe9a8'); if (Math.random() < .5) crumb(...p, 1, 45, i.wet); } else if (fv > T.rough[0]) { snd.zari(); shake = Math.max(shake, 2.5); } }
  } else if (tr > 30) { tr = 0; if (deep < 340 && !carry.length) snd.tick(.4); }
  if (deep < 340 && !carry.length) { const quick = clamp((fv - T.painFrom) / 400, 0, 1.6); if (quick > 0) { hurting = true; pain += dt * quick * T.pain; } else if (!on && fv > 60) { hurting = pain < .5; if (pain < .5) pain += dt * T.bare; } }
  if (pain >= 1) flinch(at); snd.loop('scrape', scr * .3, eff > .6 ? 2700 : 800); return hurting;
};

const suck = dt => { // 吸引。はがれたものと湿ったものに強い。大きいのは、くっつけて外へ引く
  force = 0; if (cup) {
    const i = cup; if (i.where === 'cup') { showT -= dt; if (outside() && showT <= 0) { cup = null; deliver(i, tip.sx, tip.sy); } return; }
    const q = seen(i), d = Math.hypot(tip.sx - q.x, tip.sy - q.y); force = smooth(8 * S, T.far * S, d); const ready = freed(i) || i.loose;
    if (ready && i.kind === 'block') { if (force > .55) { cork = Math.min(1, cork + dt / T.cork); if (Math.random() < dt * 24) snd.tick(.3 + cork * .6); } else cork = Math.max(0, cork - dt * .6); if (cork >= 1) { popBlock(i); i.where = 'cup'; i.pop = 0; } else if (d < 40 * S) tellOnce('pull', 'そのまま外へ引っぱる'); return; }
    if (ready) { i.where = 'cup'; i.pop = 0; showT = .12; snd.out(); return; }
    const v = i.kind === 'honey' ? i.wet > .5 ? T.suckWet : T.suckGoo : T.suckEdge * (1 + i.wet); tug(i, dt, 0, v * lerp(.6, 1.6, force)); tug(i, dt, 1, v * lerp(.6, 1.6, force)); if (Math.random() < dt * 16 * force) { snd.tick(.5); if (i.kind === 'honey') snd.necha(); }
    if (freed(i)) { letLoose(i); if (i.kind !== 'block') { i.where = 'cup'; i.pop = 0; showT = .12; snd.out(); } return; }
    slipT = force > .5 ? slipT + dt : Math.max(0, slipT - dt); if (slipT > T.slip) { slipT = 0; cup = null; tip.on = false; snd.slip(); if (i.kind === 'honey') tellOnce('goo', 'ねばって取れない。液を垂らしてみる', 0); else tellOnce('hold', 'まだ張りついている。耳かきで端をこする', 1); }
    return; }
  if (!tip.on || clenchT < T.shut || wallAt(tip.sx, tip.sy) < 0) { on = null; return; }
  on = contact(12); if (!on) return; const i = on;
  if (i.kind === 'flake') { const v = i.loose ? T.suckLoose : i.wet > .3 ? T.suckWet : T.suckSmall; tug(i, dt, 0, v); i.hp[1] = i.hp[0]; i.wobV += (Math.random() - .5) * 3; if (Math.random() < dt * 20) snd.tick(.8); if (freed(i)) { snd.out(); deliver(i, tip.sx, tip.sy); on = null; } }
  else { cup = i; slipT = 0; cork = 0; snd.grip(); buzz(8); spark(...place(i), 4, 60); }
};

const step = dt => {
  clenchT += dt; clench = clenchT < .08 ? clenchT / .08 : 1 - smooth(.4, .85, clenchT); sore = Math.max(0, sore - dt * .14); reds = reds.filter(k => (k.k -= dt * .16) > 0);
  const raw = tip.on ? Math.hypot(tip.tx - tip.lx, tip.ty - tip.ly) / dt / S : 0; tip.lx = tip.tx; tip.ly = tip.ty; fv += (Math.min(raw, 2400) - fv) * Math.min(1, dt * 9);
  if (tool === 1 && clenchT < T.shut && tip.on) { const c = at3(0, 0, 0), a = Math.atan2(tip.ty - c.y, tip.tx - c.x), r = Math.max(radius(0) * c.s * 1.05, Math.hypot(tip.tx - c.x, tip.ty - c.y)), k = Math.min(1, dt * 30); tip.sx += (c.x + Math.cos(a) * r - tip.sx) * k; tip.sy += (c.y + Math.sin(a) * r - tip.sy) * k; } else { const k = Math.min(1, dt * 48); tip.sx += (tip.tx - tip.sx) * k; tip.sy += (tip.ty - tip.sy) * k; }
  let hurting = false; if (phase === 'play') {
    if (tool === 1) hurting = pick(dt); else { snd.loop('scrape', 0); eff = 0; if (tool !== 2) on = null; }
    if (tool === 0 && tip.on) { tip.dt = (tip.dt ?? 0) - dt; if (tip.dt <= 0) { tip.dt = .2; drops.push({ sx: tip.sx, sy: tip.sy, z: -58, v: 60 }); } }
    if (tool === 2) suck(dt); else force = 0;
    if (!rest().length && !held().length && !cup && !fly.length && tray.length) { phase = 'end'; endT = 0; tip.on = false; snd.shine(); }
  }
  if (!hurting) pain = Math.max(0, pain - dt * T.calmDown);
  snd.loop('suck', tool === 2 && tip.on && phase === 'play' ? .16 + force * .12 : 0, 380 + (force * .5 + cork * .5) * 620);
  for (const i of items) { i.wobV += (-i.wob * 700 - i.wobV * 11) * dt; i.wob += i.wobV * dt; i.fall = Math.min(1, i.fall + dt * 2.6); if (i.pop !== undefined) i.pop = Math.min(1, i.pop + dt * 5); const f = i.loose ? 1 : 1 - (i.hp[0] + i.hp[1]) / 2, t = i.loose ? 0 : clamp(i.hp[0] - i.hp[1], -1, 1) * .42; i.lift += (f - i.lift) * Math.min(1, dt * 12); i.tilt += (t - i.tilt) * Math.min(1, dt * 12);
    if (i.where !== 'wall') continue; if (i.wet > .5 && i.kind === 'honey' && !i.loose) { tug(i, dt, 0, T.melt); tug(i, dt, 1, T.melt); if (Math.random() < dt * 7) { const p = place(i); sparks.push({ x: p[0] + (Math.random() - .5) * i.r * 1.6, y: p[1] + (Math.random() - .5) * i.r * 1.6, z: p[2], vx: 0, vy: 0, t: 0, d: .6, r: 1.5 + Math.random() * 3, bub: 1 }); snd.fizz(); } if (freed(i)) { i.loose = true; i.wobV += 8; snd.drop(); tellOnce('soft', 'ゆるんだ。吸引か耳かきで取る', 2); } }
    else if (i.wet > .2 && (i.kind === 'plate' || i.kind === 'block') && !freed(i)) { tug(i, dt, 0, T.loosen * i.wet); tug(i, dt, 1, T.loosen * i.wet); if (freed(i)) letLoose(i); } }
  for (const d of drops) { d.v += 900 * dt; d.z += d.v * dt; const z = wallAt(d.sx, d.sy), hit = z < 0 ? null : rest().filter(i => { const q = seen(i); return Math.hypot(d.sx - q.x, d.sy - q.y) < q.r + 12 * S; }).sort((a, b) => a.z - b.z)[0], land = z < 0 ? 0 : hit ? hit.z - 10 : Math.min(z, 330);
    if (d.z >= land) { d.dead = 1; const p = back(d.sx, d.sy, land); snd.drop(); ring(...p, land, 22, .4, '150,232,255'); spark(...p, land, 3, 45, '#a9ecff'); if (z >= 0) { const a = Math.atan2(p[1] - axis(land)[1], p[0] - axis(land)[0]); for (const i of rest()) { if (i === hit) { i.wet = Math.min(1, i.wet + T.drop); i.wobV += 4; } else if (i.z > land && i.z < land + 110 && Math.abs(turn(i.a - a)) < .3) i.wet = Math.min(1, i.wet + T.run); } } } }
  drops = drops.filter(d => !d.dead);
  puffV += ((cork > 0 ? cork * 7 : 0) * 420 - puff * 420 - puffV * 10) * dt; puff += puffV * dt;
  for (const b of bits) { b.t += dt; b.vz += 640 * dt; b.x += b.vx * dt; b.y += b.vy * dt; b.z += b.vz * dt; b.a += b.s * dt; const r = Math.hypot(b.x, b.y), inn = r < 116; if (inn && b.z > 0) { const m = radius(b.z) - 4; if (r > m) { b.x *= m / r; b.y *= m / r; b.vz *= .9; } } const floor = inn ? END - 8 : -2; if (b.z > floor && (inn || b.z < 40)) { b.z = floor; b.vz *= -.2; b.vx *= .5; b.vy *= .5; b.s *= .4; } }
  bits = bits.filter(b => b.t < 2.4);
  for (const s of sparks) { s.t += dt; s.x += s.vx * dt; s.y += s.vy * dt; s.vx *= .95; s.vy *= .95; } sparks = sparks.filter(s => s.t < s.d);
  for (const r of rings) r.t += dt; rings = rings.filter(r => r.t < r.d);
  for (const f of fly) { f.t += dt * 2.1; if (f.t >= 1) { f.i.where = 'tray'; tray.push(f.i); snd.set(); } } fly = fly.filter(f => f.t < 1);
  shake *= Math.exp(-dt * 9); glow *= Math.exp(-dt * 1.3); hintT -= dt; nudgeT -= dt; if (phase === 'end') endT += dt;
  const left = rest(), near = left.length ? Math.min(...left.map(i => i.z)) : END; lit += ((phase === 'end' ? 1 : clamp(1 - left.length / LEVEL.length, 0, 1) * .55) - lit) * Math.min(1, dt * 3);
  const k = tip.on ? .16 : 0; eye.x += (clamp((tip.sx - OX) / S * k, -20, 20) - eye.x) * Math.min(1, dt * 4); eye.y += (clamp((tip.sy - OY) / S * k, -20, 20) - eye.y) * Math.min(1, dt * 4); // のぞく目。道具の側へ少し傾く
  const want = phase === 'end' ? .78 : held().length || cup?.where === 'cup' ? 1.08 : lerp(1.12, 1.42, smooth(60, 200, near)); zoom += (want - zoom) * Math.min(1, dt * 2.2); // 手前が片づくと、奥へ寄る
  const o = outside() || wallAt(tip.sx, tip.sy) < 0, z = !tip.on || o || clenchT < T.shut ? -46 : tool === 0 ? -66 : held().length || cup?.where === 'cup' ? -30 : cup ? cup.z - 14 : on ? on.z - 8 : Math.min(wallAt(tip.sx, tip.sy), 300) - 4; tip.z += (z - tip.z) * Math.min(1, dt * 18); [tip.x, tip.y] = back(tip.sx, tip.sy, tip.z);
};

// ── 絵 ──────────────────────────────────────────────
const cv = document.getElementById('c'), g = cv.getContext('2d');
let W = 390, H = 844, S = 1, OX = 195, OY = 330, U = 1, DPR = 1, Z = 1;
const fit = () => {
  W = cv.clientWidth || innerWidth; H = cv.clientHeight || innerHeight; DPR = Math.min(2, devicePixelRatio || 1); cv.width = W * DPR; cv.height = H * DPR;
  U = clamp(Math.min(W / 390, H / 760), .86, 1.25); S = Math.min(W / 384, (H - 112 * U) / 600); OX = W / 2; OY = (H - 104 * U) * .5 + 8;
};
const at3 = (x, y, z) => { const s = F / (F + z); return { x: OX + Z * (x * s + eye.x * (1 - s)), y: OY + Z * (y * s + eye.y * (1 - s)), s: Z * s }; };
const back = (sx, sy, z = 0) => { const s = F / (F + z); return [((sx - OX) / Z - eye.x * (1 - s)) / s, ((sy - OY) / Z - eye.y * (1 - s)) / s]; };
const layer = (z, f) => { const o = at3(0, 0, z); g.save(); g.translate(o.x, o.y); g.scale(o.s, o.s); f(); g.restore(); };
const hex = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)), toHex = p => '#' + p.map(v => Math.round(clamp(v, 0, 255)).toString(16).padStart(2, '0')).join('');
const mix = (a, b, t) => { const p = hex(a), q = hex(b); return toHex(p.map((v, i) => lerp(v, q[i], t))); };
const ramp = (stops, z) => { for (let i = 1; i < stops.length; i++) if (z <= stops[i][0]) return mix(stops[i - 1][1], stops[i][1], clamp((z - stops[i - 1][0]) / (stops[i][0] - stops[i - 1][0]), 0, 1)); return stops.at(-1)[1]; };
const FONT = '"Zen Maru Gothic","Hiragino Maru Gothic ProN","Hiragino Sans",sans-serif', BIG = '"Mochiy Pop One","Hiragino Maru Gothic ProN","Hiragino Sans",sans-serif';
const text = (t, x, y, px, c, align = 'left', f = FONT, w = 700) => { g.font = `${w} ${px}px ${f}`; g.textAlign = align; g.textBaseline = 'middle'; g.fillStyle = c; g.fillText(t, x, y); };
const round = (x, y, w, h, r) => { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); };
const loopPath = pts => { const n = pts.length, m = i => ({ x: (pts[i % n].x + pts[(i + 1) % n].x) / 2, y: (pts[i % n].y + pts[(i + 1) % n].y) / 2 }); g.beginPath(); const a = m(0); g.moveTo(a.x, a.y); for (let i = 1; i <= n; i++) { const p = pts[i % n], q = m(i); g.quadraticCurveTo(p.x, p.y, q.x, q.y); } g.closePath(); };
const poly = pts => { g.beginPath(); pts.forEach((p, i) => i ? g.lineTo(p.x, p.y) : g.moveTo(p.x, p.y)); g.closePath(); };
const stroke = (w, c) => { g.lineWidth = w; g.strokeStyle = c; g.stroke(); };
const ringAt = (z, k = 1, n = 40) => { const [ax, ay] = axis(Math.max(0, z)); return Array.from({ length: n }, (_, i) => { const a = i * TAU / n, r = wall(a, z) * k; return at3(ax + Math.cos(a) * r, ay + Math.sin(a) * r, z); }); };
// 耳は大きく丸い形を数枚だけ重ねる。線や毛は足さない
const earPath = () => { g.beginPath(); g.moveTo(120, -120); g.bezierCurveTo(172, -232, 108, -332, -22, -332); g.bezierCurveTo(-142, -332, -216, -240, -210, -120); g.bezierCurveTo(-205, -18, -170, 58, -146, 128); g.bezierCurveTo(-124, 192, -132, 246, -88, 282); g.bezierCurveTo(-32, 324, 46, 290, 66, 228); g.bezierCurveTo(80, 184, 92, 150, 122, 118); g.closePath(); };
const drawEar = () => { // 右の耳を真上から。上が頭のてっぺん、右がほほ
  const hot = clamp(sore * .6 + clench * .35, 0, 1), skin = c => mix(c, '#ff9a92', hot * .5);
  layer(90, () => { // 髪とほほ
    g.fillStyle = '#5f484c'; g.fillRect(-2600, -2200, 5200, 4400); g.lineCap = 'round';
    for (let i = -12; i < 14; i++) { const x = -300 + i * 92; g.beginPath(); g.moveTo(x + 340, -900); g.bezierCurveTo(x + 120, -420, x - 60, -80, x - 200, 620); stroke(30, 'rgba(255,226,206,.07)'); }
    g.beginPath(); g.moveTo(2600, -900); g.bezierCurveTo(900, -620, 380, -480, 268, -330); g.bezierCurveTo(212, -250, 176, -190, 60, 0); g.lineTo(-60, 250); g.bezierCurveTo(-110, 360, -260, 420, -420, 620); g.lineTo(-900, 2200); g.lineTo(2600, 2200); g.closePath(); g.fillStyle = skin('#ffd0b6'); g.fill();
    const b = g.createRadialGradient(400, 150, 10, 400, 150, 210); b.addColorStop(0, 'rgba(255,150,130,.32)'); b.addColorStop(1, 'rgba(255,150,130,0)'); g.fillStyle = b; g.fillRect(190, -60, 420, 420); // ほっぺ
  });
  g.save(); const o = at3(-6, 14, 40); g.translate(o.x, o.y); g.scale(o.s * 1.11, o.s * 1.11); const sh = g.createLinearGradient(20, 0, 84, 0); sh.addColorStop(0, 'rgba(84,44,48,.2)'); sh.addColorStop(1, 'rgba(84,44,48,0)'); earPath(); g.fillStyle = sh; g.fill(); g.restore();
  layer(0, () => {
    g.lineJoin = 'round'; g.lineCap = 'round'; const edge = skin('#e9ac91'), base = g.createLinearGradient(70, 0, 122, 0); base.addColorStop(0, skin('#ffe0cc')); base.addColorStop(1, skin('#ffd0b6')); earPath(); g.fillStyle = base; g.fill();
    g.beginPath(); g.moveTo(120, -120); g.bezierCurveTo(172, -232, 108, -332, -22, -332); g.bezierCurveTo(-142, -332, -216, -240, -210, -120); g.bezierCurveTo(-205, -18, -170, 58, -146, 128); g.bezierCurveTo(-124, 192, -132, 246, -88, 282); g.bezierCurveTo(-32, 324, 46, 290, 66, 228); g.bezierCurveTo(74, 200, 82, 178, 94, 156); stroke(5, edge);
    g.beginPath(); g.moveTo(92, -196); g.bezierCurveTo(56, -298, -118, -304, -166, -186); g.bezierCurveTo(-198, -92, -150, 28, -128, 112); g.bezierCurveTo(-104, 196, -8, 214, 52, 166); g.bezierCurveTo(112, 116, 122, -108, 92, -196); g.closePath(); const inn = g.createLinearGradient(40, 0, 112, 0); inn.addColorStop(0, skin('#fbbfa3')); inn.addColorStop(1, skin('#ffd0b6')); g.fillStyle = inn; g.fill(); // 内側のくぼみ
    g.beginPath(); g.moveTo(-116, 104); g.bezierCurveTo(-152, 40, -160, -60, -132, -122); g.bezierCurveTo(-106, -178, -38, -208, 34, -200); stroke(32, skin('#ffe0cc')); // 内側のひだは1本だけ
    const w = g.createRadialGradient(0, 0, 112, 0, 0, 158); w.addColorStop(0, skin('#f3b198')); w.addColorStop(1, 'rgba(243,177,152,0)'); g.fillStyle = w; g.beginPath(); g.arc(0, 0, 158, 0, TAU); g.fill();
  });
  layer(-14, () => { // 穴のすぐ脇の出っぱり（耳珠）
    const bump = () => { g.beginPath(); g.moveTo(190, -104); g.bezierCurveTo(132, -98, 108, -58, 110, -8); g.bezierCurveTo(112, 48, 138, 88, 190, 96); g.closePath(); }, sh = g.createLinearGradient(100, 0, 150, 0); sh.addColorStop(0, 'rgba(150,84,74,.3)'); sh.addColorStop(1, 'rgba(150,84,74,0)');
    g.save(); g.translate(-7, 5); bump(); g.fillStyle = sh; g.fill(); g.restore(); const q = g.createLinearGradient(110, 0, 190, 0); q.addColorStop(0, skin('#ffe0cc')); q.addColorStop(1, 'rgba(255,208,182,0)'); bump(); g.fillStyle = q; g.fill(); g.beginPath(); g.moveTo(148, -92); g.bezierCurveTo(118, -74, 108, -42, 110, -8); g.bezierCurveTo(111, 32, 124, 62, 150, 82); g.lineCap = 'round'; stroke(5, skin('#e9ac91'));
  });
};

const DIM = [[0, '#efb296'], [40, '#dc9c83'], [90, '#c0836f'], [160, '#9a695e'], [240, '#74514e'], [330, '#523c40'], [400, '#3f3036']], CLEAN = [[0, '#f5bda3'], [40, '#ecae95'], [90, '#dd9b85'], [160, '#c98775'], [240, '#b07168'], [330, '#965e59'], [400, '#845250']];
const drawHole = () => { // 奥行きは、入口から奥の丸へ向かう一続きのぼかしで出す
  const hot = clamp(sore * .5 + pain * .25, 0, 1), [ex, ey] = axis(END), a = at3(0, 0, 0), b = at3(ex, ey, END), R0 = radius(0) * a.s * 1.06, R1 = radius(END) * b.s * .5, w = Math.max(lit, glow * .4), q = g.createRadialGradient(b.x, b.y, R1, a.x, a.y, R0);
  let r = R0; for (let i = 0; i <= 24; i++) { const z = 400 * (i / 24) ** 1.6; r = Math.min(r, radius(z) * at3(0, 0, z).s, lerp(R0, R1, (i / 24) ** 1.05)); q.addColorStop(clamp((r - R1) / (R0 - R1), 0, 1), mix(mix(ramp(DIM, z), ramp(CLEAN, z), w), '#ff8d86', hot * .5 * (1 - z / 420))); } q.addColorStop(0, mix(ramp(DIM, 400), ramp(CLEAN, 400), w));
  loopPath(ringAt(0)); g.lineJoin = 'round'; stroke(8 * Z, mix('#ffd9c4', '#ff9a92', hot * .5)); g.fillStyle = q; g.fill(); g.save(); loopPath(ringAt(0)); g.clip();
  const blush = (a, al, r) => { const q = spot(a, 40), o = at3(...q), rr = r * o.s, gr = g.createRadialGradient(o.x, o.y, 3, o.x, o.y, rr); gr.addColorStop(0, `rgba(255,96,100,${al})`); gr.addColorStop(.5, `rgba(255,112,112,${al * .5})`); gr.addColorStop(1, 'rgba(255,112,112,0)'); g.fillStyle = gr; g.fillRect(o.x - rr, o.y - rr, rr * 2, rr * 2); };
  for (const k of reds) blush(k.a, k.k * .85, 100); if (pain > .02 && tool === 1) blush(at, clamp(pain * 1.1, 0, 1), 40 + pain * 64); g.restore();
  if (lit > .5) for (const [a, d, r, t] of [[4.1, .5, 10, 0], [.6, .58, 7, .4], [2.3, .34, 6, .75]]) { const k = (lit - .5) * 2 * (.45 + .55 * Math.abs(Math.sin(clock * 1.7 + t * 5))), x = b.x + Math.cos(a) * d * R0, y = b.y + Math.sin(a) * d * R0, q = r * k * Z * 1.5; g.beginPath(); g.moveTo(x, y - q); g.quadraticCurveTo(x, y, x + q, y); g.quadraticCurveTo(x, y, x, y + q); g.quadraticCurveTo(x, y, x - q, y); g.quadraticCurveTo(x, y, x, y - q); g.fillStyle = '#fff6e2'; g.fill(); } // きれいになった印
};

const DARK = '#3d2f35', DUSK = '#8a5c4a';
const HUE = { flake: ['#f8df9f', '#eec574', '#c98f45'], plate: ['#f3cd7f', '#e3ab52', '#b87b35'], honey: ['#f6b648', '#df8b28', '#b0621b'], block: ['#eec06c', '#d99a42', '#a9702f'] }; // 明るい面、地、厚み
const outline = (i, r) => { // 乾いたものは角のある薄いかけら、ねばるものは丸いしずく
  const n = { flake: 6, plate: 8, honey: 10, block: 7 }[i.kind], amp = { flake: .24, plate: .15, honey: .05, block: .1 }[i.kind], long = i.kind === 'honey' ? 1 : 1 + .16 * i.lump[8] + (i.kind === 'plate' ? .16 : 0);
  return Array.from({ length: n }, (_, k) => { const a = k * TAU / n + (i.kind === 'flake' ? i.spin : i.lump[7] * .4) + i.lump[(k * 2) % 7] * .16, q = r * 1.06 * (1 + amp * i.lump[k % 9]); return { x: Math.cos(a) * q * long, y: Math.sin(a) * q / long }; });
};
const shell = (i, pts, r, c) => { g.fillStyle = c; if (i.kind === 'honey') { loopPath(pts); g.fill(); } else { poly(pts); g.lineJoin = 'round'; g.fill(); stroke(r * .3, c); } };
const sprite = (i, r, dark = 0) => { // 耳垢1つ。コーンフレークのような薄いかけら、はちみつの粒、キャラメルのかたまり
  const wet = i.kind === 'honey' ? 0 : i.wet, [hi, mid, lo] = HUE[i.kind].map((c, k) => mix(mix(c, ['#f0b04e', '#d58c30', '#a8651f'][k], wet * .7), DUSK, dark)), thick = r * (i.kind === 'block' ? .34 : i.kind === 'honey' ? .16 : .2), P = outline(i, r); g.lineJoin = g.lineCap = 'round';
  shell(i, P.map(p => ({ x: p.x, y: p.y + thick })), r, lo); shell(i, P, r, mid); g.save(); if (i.kind === 'honey') loopPath(P); else poly(P.map(p => ({ x: p.x * 1.12, y: p.y * 1.12 }))); g.clip();
  shell(i, P.map(p => ({ x: p.x * .8 - r * .08, y: p.y * .8 - r * .1 })), r, i.kind === 'honey' ? mix(mid, hi, .55) : hi);
  if (i.kind === 'honey' || wet > .3) { g.globalAlpha = i.kind === 'honey' ? .9 : wet * .8; g.beginPath(); g.arc(-r * .1, -r * .05, r * .62, 3.5, 4.5); stroke(r * .15, mix('#fff6dc', DUSK, dark)); g.beginPath(); g.arc(-r * .1, -r * .05, r * .62, 4.86, 4.95); stroke(r * .15, mix('#fff6dc', DUSK, dark)); g.globalAlpha = 1; }
  else { g.beginPath(); g.moveTo(-r * .55, r * .2); g.quadraticCurveTo(-r * .05, -r * .12, r * .5, r * .06); g.globalAlpha = .55; stroke(r * .1, mid); g.globalAlpha = 1; if (i.kind === 'block') { g.beginPath(); g.moveTo(-r * .2, r * .52); g.quadraticCurveTo(r * .2, r * .34, r * .62, r * .46); g.globalAlpha = .5; stroke(r * .08, mid); g.globalAlpha = 1; } }
  g.restore();
};
const shadeAt = z => clamp((z - 80) / 420, 0, .42) * (1 - lit * .8);
const drawItem = i => {
  const q = seen(i), rot = Math.atan2(q.y - at3(...axis(depthOf(i)), depthOf(i)).y, q.x - at3(...axis(depthOf(i)), depthOf(i)).x) - TAU / 4, big = i.kind === 'block', dark = shadeAt(depthOf(i)), flat = lerp(big ? .84 : .7, 1, i.lift);
  let x = q.x, y = q.y; if (cup === i) { const d = Math.hypot(tip.sx - q.x, tip.sy - q.y) || 1, m = Math.min(d, (freed(i) ? 13 + cork * 7 : 8) * S) * (.4 + force * .6), sh = calm ? 0 : cork * 2.2 * Math.sin(clock * 60); x += (tip.sx - q.x) / d * m + sh; y += (tip.sy - q.y) / d * m; }
  if (i.kind === 'honey' && !i.loose && cup === i || i.kind === 'honey' && on === i && fv > 40 && !i.loose) for (const o of [-.5, 0, .5]) { const tx = -Math.sin(rot) * 0 + Math.cos(rot) * o * q.r, ty = Math.sin(rot) * o * q.r; g.beginPath(); g.moveTo(q.x + tx, q.y + ty); g.quadraticCurveTo((q.x + tip.sx) / 2 + tx, (q.y + tip.sy) / 2 + ty, lerp(q.x, tip.sx, .85), lerp(q.y, tip.sy, .85)); g.lineCap = 'round'; stroke(q.r * .16, mix('#e39a35', DUSK, dark)); } // 糸を引く
  g.save(); g.translate(q.x, q.y); g.rotate(rot); g.scale(1, .8); g.beginPath(); g.arc(q.r * .1, q.r * (.3 + i.lift * .34), q.r * 1.02, 0, TAU); g.fillStyle = `rgba(74,40,38,${.2 - i.lift * .05})`; g.fill(); g.restore(); // 壁に落ちる影。めくれると離れる
  g.save(); g.translate(x, y); g.rotate(rot + i.tilt + i.wob * .05 * (calm ? 0 : 1)); g.scale(1, flat); g.translate(0, -Math.abs(i.tilt) * q.r * .25); sprite(i, q.r, dark); g.restore();
  if ((i.kind === 'plate' || big) && on === i && tool === 1 && !freed(i)) for (const k of [0, 1]) if (i.hp[k] > 0 && i.hp[k] < 1) { const a = k ? 0 : Math.PI; g.save(); g.translate(x, y); g.rotate(rot); g.beginPath(); g.arc(0, 0, q.r * 1.42, a - .5, a - .5 + (1 - i.hp[k])); g.lineCap = 'round'; stroke(3 * S, 'rgba(255,246,214,.9)'); g.restore(); } // こすっている端が、どこまではがれたか
};
const drawHeld = () => { const list = cup?.where === 'cup' ? [cup] : held(); list.forEach((i, k) => { const s = Z * 1.16 * (.8 + .2 * (i.pop ?? 1)) * (i.kind === 'block' ? 1 + .25 * smooth(0, .75, showT) : 1), a = list.length > 1 ? k * TAU / list.length - 1 : 0, d = list.length > 1 ? 9 * S : 0, tx = tip.sx + Math.cos(a) * d, ty = tip.sy + Math.sin(a) * d - (cup ? 0 : 5 * S); g.save(); g.translate(tx + 7 * S, ty + 13 * S); g.beginPath(); g.arc(0, 0, i.r * s, 0, TAU); g.fillStyle = 'rgba(70,40,48,.18)'; g.fill(); g.restore(); g.save(); g.translate(tx, ty); g.rotate(Math.sin(clock * 5 + k) * .06); sprite(i, i.r * s); g.restore(); }); };

const taper = (x0, y0, r0, x1, y1, x2, y2, r2, c) => { const L = [], R = []; for (let i = 0; i <= 14; i++) { const t = i / 14, u = 1 - t, x = u * u * x0 + 2 * u * t * x1 + t * t * x2, y = u * u * y0 + 2 * u * t * y1 + t * t * y2, dx = 2 * u * (x1 - x0) + 2 * t * (x2 - x1), dy = 2 * u * (y1 - y0) + 2 * t * (y2 - y1), m = Math.hypot(dx, dy) || 1, r = lerp(r0, r2, t * t * .5 + t * .5); L.push({ x: x - dy / m * r, y: y + dx / m * r }); R.push({ x: x + dy / m * r, y: y - dx / m * r }); } poly([...L, ...R.reverse()]); g.fillStyle = c; g.fill(); };
const drawTool = () => { // 柄は手元（右下）へ向かって太くなる。先は奥へ入るほど小さい
  if (phase === 'end') return; const x = tip.sx, y = tip.sy, s = Z * F / (F + tip.z), ex = x + W * .16 + 40, ey = H + 80, up = tip.z < -20; g.lineCap = 'round'; g.lineJoin = 'round';
  if (tool === 1) {
    const r = 5.2 * s, mx = x + 8, my = y + 70 * U; if (up) taper(x + 9 * S, y + 15 * S, r * .8, mx + 22, my + 24, ex + 40, ey, 12 * U, 'rgba(70,40,48,.14)');
    taper(x, y, r * .7 + 1.6, mx, my, ex, ey, 14 * U, '#8a5a2a'); taper(x, y, r * .7, mx, my, ex, ey, 12 * U, '#ecc680'); taper(x - 1, y - 1, r * .22, mx - 2, my, ex - 5 * U, ey, 4 * U, '#fcebc6');
    g.save(); g.translate(x, y); g.beginPath(); g.ellipse(0, 0, r * 1.75, r * 1.2, 0, 0, TAU); g.fillStyle = '#f5d596'; g.fill(); stroke(2, '#8a5a2a'); g.beginPath(); g.ellipse(0, r * .1, r * 1.1, r * .62, 0, 0, TAU); g.fillStyle = '#cf9f55'; g.fill(); g.restore();
  } else if (tool === 0) {
    const mx = x + 10, my = y + 60; taper(x, y, 4 * Z, mx, my, ex, ey, 27 * U, 'rgba(8,50,64,.4)'); taper(x, y, 2.6 * Z, mx, my, ex, ey, 24 * U, 'rgba(215,244,250,.75)'); taper(x + 6, y + 22, 3, mx + 2, my + 14, ex, ey, 17 * U, 'rgba(76,190,224,.85)'); taper(x - 2, y + 8, 1, mx - 8, my, ex - 14 * U, ey, 3 * U, 'rgba(255,255,255,.75)');
    g.beginPath(); g.arc(x, y, 6 * Z, 0, TAU); g.fillStyle = '#d6f3f8'; g.fill(); stroke(2, '#2b7f95'); if (tip.on) { g.beginPath(); g.arc(x, y, (2 + 4 * (1 - (tip.dt ?? 0) / .2)) * Z, 0, TAU); g.fillStyle = '#7fdcf5'; g.fill(); }
  } else {
    const wall = cup?.where === 'wall', q = wall ? seen(cup) : null, m = q ? Math.min(1, 14 * S / (Math.hypot(x - q.x, y - q.y) || 1)) * (.4 + force * .6) : 0, hx = q ? q.x + (x - q.x) * m : x, hy = q ? q.y + (y - q.y) * m : y, r = (cup ? 13 : 12) * (wall ? q.s * 1.12 : up ? Z : s * 1.1), sh = calm ? 0 : Math.sin(clock * 60) * (force * 1.6 + cork * 2), mx = q ? lerp(hx, x, .9) + sh : x + 12, my = (q ? lerp(hy, y, .9) : y) + 62 * U;
    taper(hx, hy, r * .5 + 2, mx, my, ex, ey, 23 * U, '#1c5a60'); taper(hx, hy, r * .5, mx, my, ex, ey, 20 * U, '#3fbdb6'); taper(hx - 2, hy, 1.4, mx - 6, my, ex - 9 * U, ey, 4 * U, '#b4f2ea');
    g.beginPath(); g.arc(hx, hy, r, 0, TAU); g.fillStyle = '#ff9468'; stroke(3, '#1c5a60'); g.fill(); g.beginPath(); g.arc(hx, hy, r * .55, 0, TAU); g.fillStyle = '#e97a50'; g.fill(); taper(hx, hy, r * .42, mx, my, ex, ey, 20 * U, '#3fbdb6');
    if (tip.on && !cup) for (let i = 0; i < 3; i++) { const u = (clock * 1.8 + i / 3) % 1; g.beginPath(); g.arc(x, y, r + (1 - u) * 22 * S, 0, TAU); stroke(2, `rgba(214,255,248,${u * .7})`); }
    if (wall && freed(cup) && force < .5) { const c = at3(0, 0, 0), a = Math.atan2(q.y - c.y, q.x - c.x), u = (clock * 1.1) % 1; for (const o of [-.5, 0, .5]) { const d = (34 + u * 34) * S; g.save(); g.translate(q.x + Math.cos(a + o) * d, q.y + Math.sin(a + o) * d); g.rotate(a + o); g.beginPath(); g.moveTo(-5 * S, -8 * S); g.lineTo(5 * S, 0); g.lineTo(-5 * S, 8 * S); stroke(5 * S, `rgba(255,248,220,${Math.sin(u * Math.PI) * .9})`); g.restore(); } } // 引く向き
  }
};
const drawGuide = () => { // 最初の1つだけ、ふれて外へ出す動きを見せる
  if (phase !== 'play' || touched || tip.on || tool !== 1) return; const i = rest().find(i => i.kind === 'flake'); if (!i) return; const q = seen(i), c = at3(0, 0, 0), a = Math.atan2(q.y - c.y, q.x - c.x), t = (clock * .55) % 1, k = smooth(.15, .8, t), d = 74 * S * k, x = q.x + Math.cos(a) * d, y = q.y + Math.sin(a) * d, al = Math.sin(Math.min(1, t * 1.15) * Math.PI);
  g.lineCap = 'round'; g.beginPath(); g.moveTo(q.x, q.y); g.lineTo(x, y); stroke(4 * S, `rgba(255,252,236,${al * .7})`); g.beginPath(); g.arc(x, y, 13 * S, 0, TAU); g.fillStyle = `rgba(255,252,236,${al * .35})`; g.fill(); stroke(4 * S, `rgba(255,252,236,${al})`);
};
const drawFx = () => {
  for (const b of bits) { if (b.z < -300) continue; const q = at3(b.x, b.y, b.z), r = b.r * q.s; g.beginPath(); g.arc(q.x, q.y, r, 0, TAU); g.globalAlpha = clamp((2.4 - b.t) * 1.2, 0, 1); g.fillStyle = mix(b.k > .5 ? '#f3d592' : '#dcaa58', DARK, shadeAt(b.z)); g.fill(); g.globalAlpha = 1; }
  for (const d of drops) { const s = Z * F / (F + d.z), r = 7 * s; g.beginPath(); g.arc(d.sx, d.sy, r, 0, TAU); g.fillStyle = '#8ee3fa'; g.fill(); g.beginPath(); g.arc(d.sx - r * .3, d.sy - r * .3, r * .3, 0, TAU); g.fillStyle = '#fff'; g.fill(); }
  for (const s of sparks) { const q = at3(s.x, s.y, s.z), k = 1 - s.t / s.d; g.beginPath(); if (s.bub) { g.arc(q.x, q.y, s.r * q.s * (1.4 - k * .5), 0, TAU); stroke(1.4, `rgba(214,246,255,${k})`); } else { const r = s.r * k * 1.6 * q.s, x = q.x, y = q.y; g.moveTo(x, y - r); g.quadraticCurveTo(x, y, x + r, y); g.quadraticCurveTo(x, y, x, y + r); g.quadraticCurveTo(x, y, x - r, y); g.quadraticCurveTo(x, y, x, y - r); g.fillStyle = s.c; g.fill(); } }
  for (const r of rings) { if (r.t < 0) continue; const q = at3(r.x, r.y, r.z), k = r.t / r.d; g.beginPath(); g.arc(q.x, q.y, r.r * (1 - (1 - k) ** 3) * q.s, 0, TAU); stroke(Math.min(12, r.r * .16) * (1 - k), `rgba(${r.c ?? '255,243,207'},${(1 - k) * .8})`); }
  if (glow > .02) { const r = 230 * Z, q = g.createRadialGradient(OX, OY, 20, OX, OY, r); q.addColorStop(0, `rgba(255,236,190,${glow * .4})`); q.addColorStop(1, 'rgba(255,236,190,0)'); g.fillStyle = q; g.fillRect(OX - r, OY - r, r * 2, r * 2); }
  if (clenchT < .75) { const k = Math.min(1, clenchT / .1), a = 1 - smooth(.5, .75, clenchT), sd = Math.cos(at) < 0 ? 1 : -1; g.save(); g.globalAlpha = a; g.translate(OX + sd * 90 * S, OY - 196 * S - clenchT * 14); g.rotate(sd * .14); g.scale(.6 + k * .45, .6 + k * .45); g.font = `400 ${34 * U}px ${BIG}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round'; g.lineWidth = 9; g.strokeStyle = '#a8404c'; g.strokeText('ビクッ', 0, 0); g.fillStyle = '#fff3df'; g.fillText('ビクッ', 0, 0); g.restore(); }
};

let ui = [];
const TOOLS = [['液', '垂らした所がふやける。ねばるものに'], ['耳かき', 'ふれてやさしくこすり、そのまま外へ出す'], ['吸引', 'くっつけて外へ引く。ゆるんだものに']];
const sheet = () => { const s = 92 * U; return { x: 12, y: 54, s }; }; // ティッシュの場所
const slot = n => { const { x, y, s } = sheet(); return { x: x + s * (.17 + (n % 4) * .22) + ((n * 7) % 3 - 1) * 1.5, y: y + s * (.17 + Math.floor(n / 4) * .2) + ((n * 5) % 3 - 1) * 1.5 }; };
const tissue = (x, y, w, h) => { g.beginPath(); g.moveTo(x + 4, y + 2); g.quadraticCurveTo(x + w * .3, y - 3, x + w * .55, y + 2); g.quadraticCurveTo(x + w * .8, y + 5, x + w - 2, y); g.quadraticCurveTo(x + w + 3, y + h * .5, x + w - 1, y + h - 2); g.quadraticCurveTo(x + w * .6, y + h + 4, x + w * .35, y + h - 1); g.quadraticCurveTo(x + w * .15, y + h - 3, x, y + h); g.quadraticCurveTo(x - 3, y + h * .5, x + 4, y + 2); g.closePath(); g.save(); g.translate(2, 4); g.fillStyle = 'rgba(70,40,48,.2)'; g.fill(); g.restore(); g.fillStyle = '#fffdf8'; g.fill(); g.beginPath(); g.moveTo(x + w * .5, y + 4); g.lineTo(x + w * .5, y + h - 4); stroke(1.2, 'rgba(180,160,150,.22)'); };
const icon = (k, x, y, u) => { g.save(); g.translate(x, y); g.scale(u, u); g.lineCap = 'round'; g.lineJoin = 'round';
  if (k === 0) { g.rotate(.5); g.fillStyle = '#ff8a5c'; round(-7, -21, 14, 13, 6); g.fill(); g.fillStyle = '#d6f3f8'; round(-5, -9, 10, 21, 3); g.fill(); g.fillStyle = '#3cb6da'; g.fillRect(-5, 0, 10, 11); g.beginPath(); g.moveTo(-4, 12); g.lineTo(0, 20); g.lineTo(4, 12); g.fillStyle = '#d6f3f8'; g.fill(); }
  if (k === 1) { g.rotate(.6); g.lineWidth = 5; g.strokeStyle = '#f3cd85'; g.beginPath(); g.moveTo(0, -10); g.lineTo(0, 14); g.quadraticCurveTo(0, 20, 6, 19); g.stroke(); g.fillStyle = '#fffaf0'; for (const [a, b, r] of [[0, -15, 8], [-5, -12, 5], [5, -12, 5], [0, -20, 5]]) { g.beginPath(); g.arc(a, b, r, 0, TAU); g.fill(); } }
  if (k === 2) { g.lineWidth = 7; g.strokeStyle = '#36b5b0'; g.beginPath(); g.moveTo(11, -20); g.quadraticCurveTo(0, -18, 0, -4); g.stroke(); g.beginPath(); g.moveTo(-5, -5); g.quadraticCurveTo(-5, 6, -16, 14); g.quadraticCurveTo(0, 20, 16, 14); g.quadraticCurveTo(5, 6, 5, -5); g.closePath(); g.fillStyle = '#ff8a5c'; g.fill(); }
  g.restore(); };
const drawUI = () => {
  ui = []; const hh = 104 * U, y0 = H - hh, bw = Math.min(W, 460 * U), x0 = (W - bw) / 2, e = phase === 'end' ? smooth(1, 1.6, endT) : 0;
  g.font = `400 ${17 * Math.min(1.1, U)}px ${BIG}`; g.textAlign = 'left'; g.textBaseline = 'middle'; g.lineJoin = 'round'; g.lineWidth = 6; g.strokeStyle = 'rgba(34,20,30,.72)'; g.strokeText('ミミホリ', 16, 31); text('ミミホリ', 16, 31, 17 * Math.min(1.1, U), '#fff3df', 'left', BIG, 400);
  const btn = (x, id, draw) => { g.beginPath(); g.arc(x, 31, 21, 0, TAU); g.fillStyle = 'rgba(6,40,50,.72)'; g.fill(); g.strokeStyle = '#fff3df'; g.lineWidth = 2.4; g.lineCap = 'round'; g.lineJoin = 'round'; draw(x, 31); ui.push({ id, x: x - 24, y: 7, w: 48, h: 48 }); };
  btn(W - 34, 'sound', (x, y) => { g.beginPath(); g.moveTo(x - 9, y - 3); g.lineTo(x - 5, y - 3); g.lineTo(x, y - 8); g.lineTo(x, y + 8); g.lineTo(x - 5, y + 3); g.lineTo(x - 9, y + 3); g.closePath(); g.stroke(); g.beginPath(); if (snd.on) { g.arc(x + 2, y, 5, -.9, .9); g.moveTo(x + 7.5, y - 7); g.arc(x + 2, y, 9.5, -.9, .9); } else { g.moveTo(x + 4, y - 4); g.lineTo(x + 11, y + 4); g.moveTo(x + 11, y - 4); g.lineTo(x + 4, y + 4); } g.stroke(); });
  btn(W - 84, 'again', (x, y) => { g.beginPath(); g.arc(x, y, 8, -1, 3.9); g.stroke(); g.beginPath(); g.moveTo(x + 4.5, y - 13); g.lineTo(x + 5, y - 6.5); g.lineTo(x - 2, y - 6); g.stroke(); });
  if (e < 1) { g.globalAlpha = 1 - e; const t = sheet(); tissue(t.x, t.y, t.s, t.s); tray.forEach((i, n) => { const q = slot(n); g.save(); g.translate(q.x, q.y); g.rotate((n * 2.4) % 1 - .5); sprite(i, Math.min(8, i.r * .42) * U); g.restore(); }); const n = rest().length + held().length + (cup?.where === 'cup' ? 1 : 0); if (phase === 'play') { round(t.x, t.y + t.s + 7, t.s, 24, 12); g.fillStyle = 'rgba(6,40,50,.78)'; g.fill(); text(`あと ${n}`, t.x + t.s / 2, t.y + t.s + 20, 14, '#ffd27a', 'center'); } g.globalAlpha = 1; }
  for (const f of fly) { const k = smooth(0, 1, f.t), q = slot(f.n), s = lerp(1.25 * S, Math.min(8, f.i.r * .42) / f.i.r * U, k); g.save(); g.translate(lerp(f.x, q.x, k), lerp(f.y, q.y, k) - Math.sin(k * Math.PI) * 46 * S); g.rotate(k * 5); sprite(f.i, f.i.r * s * (1 + Math.sin(k * Math.PI) * .25)); g.restore(); }
  // 道具の台
  g.save(); g.translate(0, e * (hh + 60)); g.fillStyle = '#0a333d'; g.fillRect(0, y0, W, hh + 80); g.fillStyle = '#1b6a70'; g.fillRect(0, y0, W, 3);
  const m = 8 * U, pw = (bw - m * 4) / 3, py = y0 + 34 * U, ph = 62 * U; text(hintT > 0 ? hint : TOOLS[tool][1], W / 2, y0 + 19 * U, 13.5 * U, hintT > 0 ? '#ffd27a' : '#d3efec', 'center');
  TOOLS.forEach(([name], i) => { const x = x0 + m + i * (pw + m), on = tool === i, tip = nudgeT > 0 && nudge === i && !on; round(x, py + (on ? 0 : 3), pw, ph - (on ? 0 : 3), 16 * U); g.fillStyle = on ? '#fff0d4' : '#15525b'; g.fill(); if (on) { stroke(3, '#ffb23e'); g.beginPath(); g.arc(x + 27 * U, py + ph / 2, 23 * U, 0, TAU); g.fillStyle = '#0f454e'; g.fill(); } else if (tip) stroke(2 + 3 * Math.abs(Math.sin(clock * 5)), '#ffd27a'); icon(i, x + 27 * U, py + ph / 2, .82 * U);
    text(name, x + (pw + 52 * U) / 2, py + ph / 2 + 1, 15.5 * U, on ? '#3a1d12' : '#e2f5f2', 'center', FONT, 900); if (phase === 'play') ui.push({ id: i, x, y: py - 4, w: pw, h: ph + 12 }); });
  g.restore(); if (e > 0) result(e);
};
const result = e => { // 取れたものを、大きい順にティッシュへ並べる
  const h = Math.min(H * .58, 380 * U), y = H - h * e; g.fillStyle = '#fff0d4'; round(0, y, W, h + 60, 28 * U); g.fill(); const cw = Math.min(W - 40, 480), X = (W - cw) / 2, by = y + 62 * U, bh = h - 62 * U - 130 * U;
  text(`${tray.length}こ取れた`, W / 2, y + 38 * U, 25 * U, '#3a1d12', 'center', BIG, 400); tissue(X, by, cw, bh);
  const all = [...tray].sort((a, b) => b.r - a.r), pad = 13; let k = 1.5, rows; for (; k > .3; k -= .04) { rows = [[]]; let x = 0; for (const i of all) { const w = i.r * 2.3 * k + pad; if (x + w > cw - 34 && rows.at(-1).length) { rows.push([]); x = 0; } rows.at(-1).push(i); x += w; } if (rows.reduce((a, r) => a + r[0].r * 2.3 * k + pad, 0) < bh - 14) break; }
  let ry = by + (bh - rows.reduce((a, r) => a + r[0].r * 2.3 * k + pad, 0)) / 2, n = 0; for (const r of rows) { const rh = r[0].r * 2.3 * k + pad, rw = r.reduce((a, i) => a + i.r * 2.3 * k + pad, 0); let x = (W - rw) / 2; for (const i of r) { const w = i.r * 2.3 * k + pad, p = smooth(1.3 + n * .05, 1.6 + n * .05, endT); n++; if (p > 0) { g.save(); g.translate(x + w / 2, ry + rh / 2 + (((n * 7) % 3) - 1) * 2); g.rotate(((n * 2.4) % 1 - .5) * .7); sprite(i, i.r * k * (p + Math.sin(p * Math.PI) * .2)); g.restore(); } x += w; } ry += rh; }
  text(`いちばん大きいのは ${Math.round(all[0].r * .26)}mm`, W / 2, by + bh + 25 * U, 16 * U, '#c2561c', 'center', FONT, 900);
  text(made ? `割れて${made}こ増えた。やさしくこすると、大きいまま取れる` : '割らずに、ぜんぶそのまま取れた', W / 2, by + bh + 47 * U, 13 * U, '#6a4433', 'center');
  const bw = Math.min(230 * U, W - 44), yy = by + bh + 66 * U; round(W / 2 - bw / 2, yy, bw, 48 * U, 24 * U); g.fillStyle = '#0f454e'; g.fill(); text('もう一回', W / 2, yy + 25 * U, 16.5 * U, '#fff3df', 'center', FONT, 900); if (e > .9) ui.push({ id: 'again', x: W / 2 - bw / 2 - 4, y: yy - 8, w: bw + 8, h: 64 * U });
};

const draw = () => {
  g.setTransform(DPR, 0, 0, DPR, 0, 0); g.fillStyle = '#5f484c'; g.fillRect(0, 0, W, H); Z = S * zoom; const up = phase === 'end' ? smooth(.9, 1.6, endT) * H * .2 : 0; g.save(); const q = calm ? 0 : shake + cork * 2; g.translate((Math.random() - .5) * q, (Math.random() - .5) * q - up);
  drawEar(); drawHole(); for (const i of rest().sort((a, b) => depthOf(b) - depthOf(a))) drawItem(i); drawGuide(); if (cup?.where === 'cup' || held().length) { if (tool === 1) { drawTool(); drawHeld(); } else { drawHeld(); drawTool(); } } else drawTool(); drawFx(); g.restore(); drawUI();
};

// ── 進める ───────────────────────────────────────────
let last = 0, acc = 0;
const frame = t => {
  let dt = Math.min(.05, (t - last) / 1000 || 0); last = t; clock += dt; if (hold > 0) { hold -= dt; dt = 0; } else if (slow > 0) { slow -= dt; dt *= .32; }
  if (finger) aim(finger.x, finger.y, finger.up);
  if (dt > 0) { acc += dt; while (acc >= 1 / 120) { acc -= 1 / 120; Z = S * zoom; step(1 / 120); if (hold > 0) { acc = 0; break; } } }
  draw(); requestAnimationFrame(frame);
};

// ── 入力（指は道具の少し下を持つ） ─────────────────────────
const aim = (x, y, up) => { tip.tx = x; tip.ty = y - up; };
const letGo = () => { tip.on = false; on = null; if (cup) { const i = cup; cup = null; if (i.where === 'cup') { if (outside()) deliver(i, tip.sx, tip.sy); else sink(i, 0); } } for (const i of held()) if (outside()) deliver(i, tip.sx, tip.sy); }; // 耳かきに乗ったものは、指を離しても落ちない
const choose = id => { if (id === 'sound') snd.toggle(); else if (id === 'again') { reset(); snd.pick(); } else if (phase === 'play') { letGo(); for (const i of held()) sink(i, 0); tool = id; hintT = nudgeT = 0; snd.pick(); } };
const where = e => { const r = cv.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
cv.addEventListener('pointerdown', e => {
  snd.start(); if (finger) return; const [x, y] = where(e), b = ui.find(b => x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h); if (b) { choose(b.id); return; }
  if (phase !== 'play' || y > H - 104 * U) return; try { cv.setPointerCapture(e.pointerId); } catch {}
  finger = { id: e.pointerId, x, y, up: e.pointerType === 'mouse' ? 0 : 62 }; aim(x, y, finger.up); tip.sx = tip.lx = tip.tx; tip.sy = tip.ly = tip.ty; tip.on = true; tip.dt = 0; fv = 0;
});
cv.addEventListener('pointermove', e => { if (finger?.id === e.pointerId) [finger.x, finger.y] = where(e); });
const release = e => { snd.start(); if (finger?.id !== e.pointerId) return; finger = null; letGo(); };
cv.addEventListener('pointerup', release); cv.addEventListener('pointercancel', release);
cv.addEventListener('touchstart', e => e.preventDefault(), { passive: false }); cv.addEventListener('contextmenu', e => e.preventDefault());
addEventListener('keydown', e => { const k = { 1: 0, 2: 1, 3: 2, r: 'again', m: 'sound' }[e.key.toLowerCase()]; if (k !== undefined && !e.metaKey && !e.ctrlKey) { snd.start(); choose(k); } });
addEventListener('resize', fit); document.addEventListener('visibilitychange', () => { last = performance.now(); });
document.fonts?.load?.('400 20px "Mochiy Pop One"', 'ミミホリビクッこ取れた0123456789').catch(() => {});
document.fonts?.load?.('700 16px "Zen Maru Gothic"', TOOLS.flat().join('') + '割れて増えた大きいまま取れるはまっている反対の端張りついているこぼれたゆっくり運ぶ奥へ落ちた先に乗っているものを出す').catch(() => {}); document.fonts?.load?.('900 16px "Zen Maru Gothic"', '液耳かき吸引もう一回いちばん大きいのは0123456789mm').catch(() => {});
fit(); reset(); Z = S * zoom; if (globalThis.__earTest) globalThis.__earTest({ get items() { return items; }, get tray() { return tray; }, get tool() { return tool; }, get cup() { return cup; }, get on() { return on; }, get ui() { return ui; }, get phase() { return phase; }, get force() { return force; }, get cork() { return cork; }, get hint() { return hint; }, get flinches() { return flinches; }, get made() { return made; }, get fv() { return fv; }, get pain() { return pain; }, get tip() { return tip; }, get zoom() { return zoom; }, get S() { return S; }, get OX() { return OX; }, get OY() { return OY; }, at3, axis, wall, radius, seen, rest, held, freed, outside, wallAt, T });
requestAnimationFrame(t => { last = t; frame(t); });
}
