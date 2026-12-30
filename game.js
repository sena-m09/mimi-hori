{
// ミミホリ — 耳の穴を上からのぞき込み、塊を道具3つで手前へ抜く試作。レベル1だけ
// 上から: 調整用の数字 / 穴と塊の形 / 状態 / 音 / 動き / 見え方 / 絵 / 入力
// 座標: x は右、y は下、z は耳の奥へ。耳の表面が z=0 で、手前へ出たものは z が負になる
// ── 調整用の数字（手触りはここで変える） ─────────────────────────
const T = {
  scrape: 270, scrapeHard: 1.3, tipWide: .25,                     // ちょうどいい速さで1秒こすったとき、はがれる深さと、頑固な所の減り。耳かきの先の幅（ラジアン）
  gentle: [25, 90], rough: [520, 950], roughEff: .3,               // 指の速さ（px/秒）。ここまでは弱い／ここから雑、雑なときの効き
  painFrom: 620, pain: 1.9, dig: 1, digFrom: 26, calmDown: .8,     // 痛がり始める速さ、たまる早さ、壁に食い込んだとき、引く早さ
  bare: .3,                                                        // もうはがれた壁をこすり続けたときの痛がり
  shut: .7, flinchCrack: .17, strike: 30,                     // ビクッとしてから入れるまでの秒数、塊の傷み、縮んだ勢いではがれる深さ
  rubCrack: .3, rubThin: 7, rubLoose: 60,                                        // 塊そのものをこすったときの傷みと削れ方
  reach: 138,                                                      // 耳かきが塊の頭から届く深さ
  drop: .17, seep: .55, dry: .012, melt: 8, meltHard: .11, soften: 1.3, // 1滴のぬれ具合、横へしみる速さ、乾く速さ、溶ける速さ、ぬれた所のこすりやすさ
  far: 118, hold: .13, holdHard: .17, peel: 95, peelHard: .5,     // 引ききる指の距離、くっつきの強さ、引いてはがれる速さ
  lever: 1.25,                                                     // 引く向きと反対側に、どれだけ力が寄るか
  slip: 1.3, tear: .95,                                            // 引ききったまま滑るまでの秒数、ちぎれていく速さ
  cork: .8, burst: 760, draw: 430,                                 // くびれで踏ん張る秒数、抜けた勢い、そのあと出てくる速さ
};
const N = 15, G = 20, HEAD = 52, DEEP = 240, END = 400, NECK = 90, K = 16, F = 420, GAP = 30, LONG = 1.35;
const clamp = (v, a, b) => v < a ? a : v > b ? b : v, lerp = (a, b, t) => a + (b - a) * t;
const smooth = (a, b, v) => { v = clamp((v - a) / (b - a), 0, 1); return v * v * (3 - 2 * v); };
const TAU = Math.PI * 2, turn = a => a - TAU * Math.round(a / TAU);
const rnd = seed => { let s = seed; return () => (s = (s * 16807) % 2147483647) / 2147483647; };
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;

// ── 穴と塊の形 ────────────────────────────────────────
const HOLE = [[-1, 124], [0, 122], [30, 109], [HEAD, 102], [NECK, 93], [130, 104], [170, 109], [210, 105], [250, 96], [300, 85], [END, 76]];
let puff = 0, sore = 0, clench = 0; // 抜けるとき壁がふくらむ量、赤み、ビクッと縮んだ量
const radius = z => { // 奥行き z での穴の太さ
  const t = (sore * 3 + clench * 15) * smooth(0, 40, z) * (1 - smooth(END - 60, END, z));
  if (z <= 0) return HOLE[1][1]; for (let i = 1; i < HOLE.length; i++) if (z <= HOLE[i][0]) return lerp(HOLE[i - 1][1], HOLE[i][1], smooth(HOLE[i - 1][0], HOLE[i][0], z)) + puff * Math.exp(-(((z - NECK) / 60) ** 2)) - t;
  return HOLE.at(-1)[1];
};
const wave = (a, z) => 1 + .035 * Math.sin(2 * a + .7) + .018 * Math.sin(3 * a + z / 60) + .01 * Math.sin(5 * a - z / 34);
const wall = (a, z) => radius(z) * wave(a, z), axis = z => { const k = smooth(60, END, z); return [15 * k, -24 * k]; };
const WIDTH = [74, 80, 85, 91, 98, 103, 105, 103, 97, 90, 81, 70, 56, 41, 24];
// はじめから少し開いている所（深さ）と、頑固な所 [向き, 深さ]。向きは右が0で時計回り、16で一周
const OPEN0 = [52, 52, 52, 74, 96, 88, 60, 52, 52, 52, 58, 52, 52, 52, 66, 60], HARD = [[1, 54], [8, 112], [9, 104], [12, 54], [6, 172]];

// ── 状態 ─────────────────────────────────────────────
let node, link, sec, bits, drops, sparks, rings, tool = 1, phase = 'play', clock = 0, endT = 0, took, fly = [];
let tip, finger = null, eye = { x: 0, y: 0 }, pan = { x: 0, y: 0 }, zoom = .74, shake = 0, slow = 0, hold = 0, glow = 0, lit = 0, hint = '', hintT = 0, told = {};
let fv = 0, eff = 0, tr = 0, rubT = 0, bareT = 0, pain = 0, clenchT = 9, reds = [], flinches = 0, at = 0, tipZ = 0, inGap = false;
let grab = -1, force = 0, dir = [0, 1], from, p = 0, vp = 0, cork = 0, slipT = 0, tear = 0, popped = false, outT = 0, rope = null, lift = 0, lean = [0, 0], tilt = [0, 0], bend = 90, wob = 0, wobV = 0, puffV = 0, tornN = 0, touched = false, pulled = false, tension = 0;
const reset = () => {
  const r = rnd(71);
  node = WIDTH.map((w, i) => ({ i, z: HEAD + i * G, w0: w, w, wet: 0, gone: false, bump: [r(), r(), r(), r()].map(v => v * 2 - 1),
    lump: Array.from({ length: 12 }, () => r() * 2 - 1),
    skin: Array.from({ length: 13 }, () => ({ a: r() * TAU, t: r() - .5, r: 2.5 + r() * 5, s: r() * TAU, k: r() })),
    mark: Array.from({ length: 7 }, () => ({ u: r() * 1.7 - .85, v: r() - .5, r: 2 + r() * 5, a: r() * TAU, k: r() })),
    face: Array.from({ length: 34 }, () => ({ a: r() * TAU, d: Math.sqrt(r()) * .95, r: 2.5 + r() * 6, s: r() * TAU, k: r() })) }));
  link = WIDTH.slice(1).map(() => ({ str: 1, cut: false, z: r() * 2 - 1 }));
  sec = Array.from({ length: K }, (_, k) => ({ k, a: k * TAU / K, open: OPEN0[k], wet: 0, red: 0, load: 0, seed: r(), hard: HARD.filter(h => h[0] === k).map(h => ({ z: h[1], hp: 1, seed: r() })) }));
  bits = []; drops = []; sparks = []; rings = []; fly = []; took = []; reds = []; told = {}; rope = null;
  pain = sore = clench = fv = eff = tr = rubT = bareT = flinches = force = p = vp = cork = slipT = tear = outT = lift = wob = wobV = puff = puffV = tornN = tension = endT = shake = slow = hold = glow = 0;
  clenchT = 9; grab = -1; popped = pulled = false; phase = 'play'; lit = 0; bend = 90; dir = [0, 1]; lean = [0, 0]; tilt = [0, 0]; finger = null; zoom = .74;
  tip = { x: 40, y: 150, tx: 40, ty: 150, lx: 40, ly: 150, on: false, z: -60 }; say('');
};
const live = document.getElementById('live');
const say = (s, t = 3.2) => { hint = s; hintT = s ? t : 0; if (s) live.textContent = s; };
const headOf = () => node.findIndex(n => !n.gone);
const tailOf = i => { while (i < N - 1 && !link[i].cut) i++; return i; };
const top = () => { const h = headOf(); return h < 0 ? END : node[h].z; };
const bottom = () => { const h = headOf(); return h < 0 ? 0 : Math.min(DEEP, node[tailOf(h)].z); };
const reach = () => Math.min(DEEP + 40, top() + T.reach);
const block = s => s.hard.find(h => h.hp > 0 && h.z <= s.open + 2); // いま行く手をふさいでいる頑固な所
const stuck = s => s.open < bottom();
const stuckNow = () => headOf() < 0 ? [] : sec.filter(stuck);
const holdSum = () => { const z0 = top(), z1 = bottom(); return z1 <= z0 ? 0 : stuckNow().reduce((a, s) => a + (z1 - s.open) / (DEEP - HEAD) + s.hard.filter(h => h.hp > 0 && h.z < z1).length * .5, 0) / K; };
const nearSec = a => sec[((Math.round(a / TAU * K) % K) + K) % K];
const around = (a, f) => { const u = ((a / TAU * K) % K + K) % K, i = Math.floor(u), t = u - i, e = t * t * (3 - 2 * t); return lerp(f(sec[i]), f(sec[(i + 1) % K]), e); }; // 向き a での値を、隣どうしでならす
const clear = s => clamp((s.open - top()) / Math.max(30, Math.min(reach(), bottom()) - top()), 0, 1); // どこまではがれたか
const gapAt = a => around(a, s => Math.sqrt(clear(s)) * (block(s) ? .55 : 1));
const rim = a => { const h = headOf(), n = node[Math.max(0, h)], z = n.z, R = wall(a, z); return lerp(R + 2, Math.min(n.w, R - 20) * (1 + .03 * Math.sin(a * 4 + n.bump[0] * 5) + .02 * Math.sin(a * 7 + 1)), gapAt(a)); }; // 塊のふち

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
const crumb = (x, y, z, n, pow, wet = 0) => { for (let i = 0; i < n && bits.length < 130; i++) { const a = Math.random() * TAU, v = pow * (.3 + Math.random() * .8); bits.push({ x: x + Math.cos(a) * 4, y: y + Math.sin(a) * 4, z, vx: Math.cos(a) * v - x * .3, vy: Math.sin(a) * v - y * .3, vz: -pow * (1 + Math.random() * 1.6), r: 1.6 + Math.random() * 3.6, a, s: (Math.random() - .5) * 12, t: 0, wet, k: Math.random() }); } };
const spark = (x, y, z, n, pow, c = '#fff3cf') => { for (let i = 0; i < n; i++) { const a = Math.random() * TAU, v = pow * (.3 + Math.random()); sparks.push({ x, y, z, vx: Math.cos(a) * v, vy: Math.sin(a) * v, t: 0, d: .4 + Math.random() * .6, r: 2 + Math.random() * 4, c }); } };
const spot = (a, z) => { const [x, y] = axis(z), r = wall(a, z) - 8; return [x + Math.cos(a) * r, y + Math.sin(a) * r, z]; };
const hurt = v => { const h = headOf(); if (h < 0) return; const z = tailOf(h); let was = link[h]?.str ?? 1; for (let i = h; i < z; i++) link[i].str = Math.max(.3, link[i].str - v); const now = link[h]?.str ?? 1; if (Math.floor(was * 6) > Math.floor(now * 6)) snd.crack(); };
const soundness = () => { const h = headOf(); return h < 0 || h >= N - 1 ? 1 : link[h].str; };
const soak = () => sec.reduce((a, s) => a + s.wet, 0) / K;

const flinch = a => { // 耳がビクッと縮む。その勢いで少しはがれるが、塊にひびが入る
  clenchT = 0; pain = 0; flinches++; sore = Math.min(1, sore + .5); shake = Math.max(shake, 12); buzz([30, 20, 30]); snd.flinch(); reds.push({ a, k: 1 });
  hurt(T.flinchCrack * (1 - soak() * .7)); for (const s of sec) { const c = smooth(1.5, .2, Math.abs(turn(s.a - a))), b = block(s); if (b) { b.hp -= .2 * c; if (b.hp <= 0) freed(s, b, 'pick'); } else if (s.open < reach()) dig(s, T.strike * c, 'pick'); }
  say('ビクッとした。やさしくこする', 2.4);
};
const freed = (s, h, how) => { // 頑固な所が外れた
  h.hp = 0; const q = spot(s.a, Math.min(h.z, top() + 60)); crumb(...q, 11, 95, s.wet); rings.push({ x: q[0], y: q[1], z: q[2], t: 0, d: .4, r: 40 }); wobV += 120; shake = Math.max(shake, 5); buzz(18);
  if (how === 'pull') snd.snap(8); else snd.peel(true); say('頑固な所が外れた', 1.6);
};
const dig = (s, v, how) => { // その向きの隙間を v だけ深くする
  if (!stuck(s)) return 0; const lim = Math.min(how === 'pick' ? reach() : 1e9, bottom()), h = s.hard.filter(h => h.hp > 0 && h.z > s.open).sort((a, b) => a.z - b.z)[0], was = s.open;
  s.open = Math.min(Math.max(s.open, lim), s.open + v, h ? h.z : 1e9); if (was < bottom() && s.open >= bottom()) { snd.peel(false); wobV += 40; } return s.open - was;
};
const cut = b => { // b と b+1 の間でちぎれる
  link[b].cut = true; tornN++; tear = 0; const z = node[b + 1].z, [x, y] = axis(z); crumb(x, y, z - 10, 18, 130, soak()); snd.tear(soak()); shake = Math.max(shake, 10); buzz([12, 30, 12]);
  say('途中で割れた。奥の残りも同じように抜ける', 3);
};
const pop = big => { // くびれを越えた瞬間
  const k = clamp(big, .4, 1); popped = true; hold = .06; slow = calm ? 0 : .26; vp = T.burst * k; puffV = 330 * k; shake = 15 * k; glow = 1; bend = 150; buzz([28, 20, 45]); snd.pop(k, soak());
  crumb(0, 0, 20, 24 * k | 0, 210 * k, soak()); spark(0, 0, 0, 16 * k | 0, 330 * k); rings.push({ x: 0, y: 0, z: 0, t: 0, d: .55, r: 190 * k }, { x: 0, y: 0, z: 0, t: -.07, d: .6, r: 260 * k });
};
const belly = (a, z) => { let b = a; for (let i = a; i <= z; i++) if (node[i].w > node[b].w) b = i; return b; };

const pull = dt => { // 吸引で引く。引いた向きと反対側のくっつきに力がかかる
  const h = headOf(); if (h < 0) return;
  if (grab < 0) { force = tension = 0; tear = Math.max(0, tear - dt * .5); cork = Math.max(0, cork - dt); lift += (0 - lift) * Math.min(1, dt * 9); if (!popped) p = Math.max(0, p - dt * 260); lean = lean.map(v => v * Math.exp(-dt * 9)); return; }
  const dx = tip.tx - from.x, dy = tip.ty - from.y, d = Math.hypot(dx, dy); force = outT ? 0 : smooth(6, T.far, d);
  if (d > 14 && !outT) { const e = Math.min(1, dt * (popped ? 5 : 11)); dir = [lerp(dir[0], dx / d, e), lerp(dir[1], dy / d, e)]; const m = Math.hypot(...dir) || 1; dir = dir.map(v => v / m); }
  const z = tailOf(h), left = popped ? [] : stuckNow(), H = holdSum(), b = belly(h, z), stop = Math.max(12, node[b].z - NECK - 32), ad = Math.atan2(dir[1], dir[0]);
  let W = 0; for (const s of left) { s.w = .22 + T.lever * Math.max(0, -Math.cos(s.a - ad)); W += s.w; } for (const s of sec) s.load = 0;
  let hardLeft = 0;
  for (const s of left) {
    s.load = force * s.w / Math.max(W, 1.2); const k = block(s), S = (k ? T.holdHard : T.hold * lerp(.3, 1, clamp((bottom() - s.open) / 120, 0, 1))) * (1 - .75 * s.wet), over = s.load / S;
    if (k) { hardLeft += 1; if (over > .5) { k.hp -= dt * T.peelHard * Math.min(4, over - .5); if (Math.random() < dt * 14) { snd.tick(.6); crumb(...spot(s.a, s.open), 1, 50, s.wet); } if (k.hp <= 0) freed(s, k, 'pull'); } }
    else if (over > .8) { dig(s, dt * T.peel * Math.min(3.2, over - .8), 'pull'); if (Math.random() < dt * 5) snd.tick(.9); }
  }
  const str = soundness() * (1 - .3 * soak());
  tension = left.length ? force : popped ? 0 : force * clamp(p / stop, 0, 1);
  if (left.length) { // まだどこかがくっついている
    lift += (force * lerp(30, 9, smooth(.1, .8, H)) - lift) * Math.min(1, dt * 10); p += (force * lerp(9, 2, smooth(.1, .6, H)) - p) * Math.min(1, dt * 8);
    slipT = force > .75 && H > .42 ? slipT + dt : Math.max(0, slipT - dt);
    if (slipT > T.slip) { grab = -1; slipT = 0; tip.on = false; hurt(.03); for (const s of left) dig(s, 5, 'pull'); snd.slip(); say('滑った。まだ全体がくっついている', 3); return; }
    const strain = Math.max(0, force - .5) * 2 * (hardLeft ? 1 - .85 * smooth(.06, .2, H) : .22 * smooth(.02, .3, H)) * (1 - smooth(.4, .6, H)); tear += dt * T.tear * strain / str;
    if (hardLeft && H < .12 && force > .4 && !told.side) { told.side = 1; say('黒い所が残っている。反対の向きへ引く', 3); }
  } else {
    lift += (0 - lift) * Math.min(1, dt * 6);
    if (!popped) { if (p < stop) p += force * dt * lerp(210, 60, smooth(stop - 24, stop, p)); else { p += (stop + cork * 15 - p) * Math.min(1, dt * 12); if (force > .6) cork = Math.min(1, cork + dt / (T.cork * clamp((node[b].w - 58) / 46, .25, 1)) * lerp(1, 1.4, soak())); else cork = Math.max(0, cork - dt);
      if (z - h > 4 && str < .56) tear += dt * T.tear * 1.9 * smooth(.62, .4, str); // ひびだらけだと、くびれで割れる
      if (cork >= 1) pop(.4 + (z - h + 1) / N * .62); } }
  }
  if (tear >= 1 && z - h > 6) { // いちばん力のかかった所の深さで割れる
    let q = null; for (const s of left) if (!q || (block(s) ? 1 : 0) * 9 + s.load > (block(q) ? 1 : 0) * 9 + q.load) q = s; cut(clamp(q ? Math.floor((q.open - HEAD) / G) - 1 : b - 2, h + 3, z - 3)); for (const s of sec) s.open = Math.max(s.open, HEAD); return; }
  if (popped && !rope) { vp += (T.draw * lerp(.25, 1, force) - vp) * Math.min(1, dt * 4.5); if (force > .05 || vp > T.draw) p += vp * dt; bend += (84 - bend) * Math.min(1, dt * 5);
    if (node[z].z - p < -18) goOut(h, z); }
};
const goOut = (a, z) => {
  outT = .001; snd.out(); spark(0, 0, -10, 14, 190); rings.push({ x: 0, y: 0, z: 0, t: 0, d: .5, r: 120 }); const P = pose(a, z); rope = P.map(q => ({ x: q.x, y: q.y, z: q.z })); rope.off = { x: rope[0].x - tip.tx, y: rope[0].y - tip.ty };
  if (z >= N - 1) { snd.shine(); say(tornN ? 'ぜんぶ取れた' : 'まるごと抜けた', 9); } else say('抜けた。まだ奥に残っている', 3);
};
const letGo = () => {
  if (grab < 0) return; const a = headOf(), z = tailOf(a); grab = -1; tip.on = false; if (!outT) { snd.loop('suck', 0); return; }
  outT = 0; const ns = []; const w = soak(); for (let i = a; i <= z; i++) { ns.push({ ...node[i], wet: clamp(w * 1.2 - .1 + node[i].bump[0] * .1 * w, 0, 1), step: i < z ? GAP : 0 }); node[i].gone = true; }
  took.push({ ns, len: (z - a) * GAP + 14 }); fly.push({ ns, t: 0, x: rope[0].x, y: rope[0].y }); rope = null; p = vp = cork = tear = 0; popped = false; bend = 90;
  if (headOf() < 0) { phase = 'end'; endT = 0; } else { const z0 = top(); for (const s of sec) { for (const h of s.hard) if (h.hp > 0) h.z = Math.max(h.z, z0 + 3); s.open = Math.max(s.open, z0); } for (const l of link) l.str = Math.min(1, l.str + .25); }
};

const pick = dt => { // 耳かき。塊と壁の境目を、やさしい速さでこする
  const h = headOf(), z0 = top(), [ax, ay] = axis(z0), x = tip.tx - ax, y = tip.ty - ay, r = Math.hypot(x, y), a = Math.atan2(y, x), s = nearSec(a), R = wall(a, Math.max(HEAD, Math.min(z0, 150)));
  const inside = tip.on && clenchT >= T.shut && r < R + 58; let scr = 0; eff = 0; let hurting = false; inGap = false; at = a;
  if (h < 0 || !inside) { tipZ += (-46 - tipZ) * Math.min(1, dt * 14); const push = tip.on && clenchT < T.shut && r < R + 30 ? 1.32 : 1; tip.x += (tip.tx * push - tip.x) * Math.min(1, dt * 30); tip.y += (tip.ty * push - tip.y) * Math.min(1, dt * 30); snd.loop('scrape', 0); return false; }
  const edge = rim(a), onWax = r < Math.min(edge, R - 16) - 20, into = clamp((r - R - T.digFrom) / 26, 0, 1), quick = clamp((fv - T.painFrom) / 400, 0, 1.6); tr += fv * dt;
  const wet = s.wet, q = onWax ? [tip.tx, tip.ty, z0 - 8] : spot(a, clamp(s.open, z0, z0 + 70)), lane = onWax ? r : clamp(r, edge - 6, R - 3 + into * 14);
  const tz = onWax ? z0 - 8 : clamp(s.open, z0, z0 + 90); tipZ += (tz - tipZ) * Math.min(1, dt * 16); tip.x += (ax + Math.cos(a) * lane - tip.x) * Math.min(1, dt * 34); tip.y += (ay + Math.sin(a) * lane - tip.y) * Math.min(1, dt * 34);
  if (onWax) {
    if (fv > 40) { const k = clamp(fv / 260, .3, 1.6); hurt(dt * T.rubCrack * k); node[h].w = Math.max(node[h].w0 * .8, node[h].w - dt * T.rubThin * k); rubT += dt * k; for (const e of sec) { const c = Math.exp(-((turn(e.a - a) / .5) ** 2)); if (c < .1) continue; const b = block(e); if (b) { b.hp -= dt * k * c * .16; if (b.hp <= 0) freed(e, b, 'pick'); } else if (e.open < reach()) dig(e, dt * k * c * T.rubLoose, 'pick'); } if (tr > 13) { tr = 0; crumb(tip.tx, tip.ty, z0 - 14, 3, 60, wet); snd.poro(); wobV += 10; } if (rubT > .6 && hintT <= 0) { rubT = -2; say('塊が崩れていく。ふちをこする', 2.4); } }
  } else {
    inGap = true; eff = smooth(...T.gentle, fv) * lerp(1, T.roughEff, smooth(...T.rough, fv)) * (1 - into * .7) * (1 - sore * .3); let work = 0, face = null;
    for (const k of sec) { const g = Math.exp(-((turn(k.a - a) / T.tipWide) ** 2)); if (g < .08) continue; const b = block(k), v = dt * eff * g * (1 + k.wet * T.soften);
      if (b && b.z < reach()) { b.hp -= v * T.scrapeHard; work += g; if (g > .4) face = b; if (b.hp <= 0) freed(k, b, 'pick'); } else if (stuck(k) && k.open < reach()) { dig(k, v * T.scrape, 'pick'); work += g; } }
    if (quick > 0 || into > 0) { hurting = true; pain += dt * (quick * T.pain + into * T.dig * smooth(10, 60, fv)); }
    if (work < .35 && fv > 40) { hurting = true; bareT += dt; pain += dt * T.bare * clamp(fv / 260, .4, 1.4); if (bareT > .9 && hintT <= 0) { bareT = -1.5; say(sec.every(k => !stuck(k) || k.open >= reach()) ? 'ここから奥は届かない。吸引で引いてみる' : 'ここはもうはがれた。くっついた所を探す', 2.8); } } else if (work > .5) { bareT = Math.max(0, bareT - dt); touched = true; }
    const good = eff > .6 && work >= .35; scr = work < .35 ? .08 : good ? .35 : clamp(fv / 900, 0, 1);
    if (tr > (good ? 17 : 26)) { tr = 0; if (good) { const c = clear(s); snd.kari((face ? .72 : 1) * (1 + c * .5)); spark(...q, 2, 90, '#ffe9a8'); crumb(...q, 1, 45, wet); wobV += face ? 6 : 14; } else if (fv > T.rough[0]) { snd.zari(); shake = Math.max(shake, 2.5); } else if (work < .35) snd.tick(.5); }
  }
  if (pain >= 1) flinch(a); snd.loop('scrape', scr * .3, eff > .6 ? 2700 : 800); return hurting;
};

const step = dt => {
  const h = headOf(); clenchT += dt; clench = clenchT < .08 ? clenchT / .08 : 1 - smooth(.4, .85, clenchT); sore = Math.max(0, sore - dt * .14); reds = reds.filter(k => (k.k -= dt * .16) > 0);
  const raw = tip.on ? Math.hypot(tip.tx - tip.lx, tip.ty - tip.ly) / dt : 0; tip.lx = tip.tx; tip.ly = tip.ty; fv += (Math.min(raw, 2400) - fv) * Math.min(1, dt * 9);
  let hurting = false;
  if (phase === 'play') {
    if (tool === 1) hurting = pick(dt); else { snd.loop('scrape', 0); eff = 0; const z = tool === 0 ? -70 : -40; tipZ += (z - tipZ) * Math.min(1, dt * 14); tip.x += (tip.tx - tip.x) * Math.min(1, dt * 34); tip.y += (tip.ty - tip.y) * Math.min(1, dt * 34); }
    if (tool === 0 && tip.on) { tip.dt = (tip.dt ?? 0) - dt; if (tip.dt <= 0) { tip.dt = .2; drops.push({ x: tip.x, y: tip.y, z: -58, v: 60 }); } }
    if (tool === 2 && tip.on && grab < 0 && h >= 0) { const q = headAt(), t = at3(tip.x, tip.y, clamp(top(), HEAD, 200)), [ax, ay] = axis(top()); if (Math.hypot(t.x - q.x, t.y - q.y) < 50 * Z) { grab = h; slipT = 0; if (finger) aim(finger.x, finger.y, finger.up); from = { x: tip.tx, y: tip.ty }; tip.lx = tip.tx; tip.ly = tip.ty; snd.grip(); spark(ax, ay, top() - 10, 5, 60); buzz(8); if (!pulled) say('そのまま外へ引っぱる', 2.4); } }
    pull(dt);
  }
  if (!hurting) pain = Math.max(0, pain - dt * T.calmDown);
  snd.loop('suck', tool === 2 && tip.on && phase === 'play' ? .16 + tension * .12 : 0, 380 + tension * 620); const sp = grab >= 0 && popped && !outT ? Math.abs(vp) : 0; snd.loop('slide', clamp(sp / 500, 0, 1) * .75, 420 + sp * 1.3);
  if (tension > .3 && Math.random() < dt * 30 * tension) snd.tick(.25 + tension * .5 + cork * .5); if (grab >= 0 && force > .5) pulled = true;
  // 液のしみ方。横へ広がり、くっつきを少しずつ溶かす
  for (let k = 0; k < K; k++) { const s = sec[k], n = sec[(k + 1) % K], f = (s.wet - n.wet) * T.seep * dt; s.wet -= f; n.wet += f; }
  for (const s of sec) { s.wet = clamp(s.wet - T.dry * dt, 0, 1); if (s.wet < .04 || h < 0) continue; const b = block(s); if (b) { b.hp -= dt * s.wet * T.meltHard; if (b.hp <= 0) freed(s, b, 'wet'); } else dig(s, dt * s.wet * T.melt, 'wet');
    if (stuck(s) && Math.random() < dt * s.wet * 1.3) { const q = spot(s.a + (Math.random() - .5) * .3, top() + 6); sparks.push({ x: q[0], y: q[1], z: q[2], vx: 0, vy: 0, t: 0, d: .6, r: 1.5 + Math.random() * 3, bub: 1 }); if (Math.random() < .5) snd.fizz(); } }
  for (const d of drops) { d.v += 900 * dt; d.z += d.v * dt; const [ax, ay] = axis(top()), x = d.x - ax, y = d.y - ay, r = Math.hypot(x, y), a = Math.atan2(y, x), out = Math.hypot(d.x, d.y) > wall(a, 0) - 4, land = out ? 0 : h < 0 ? END - 6 : r > rim(a) ? top() + 30 : top() - 6;
    if (d.z >= land) { d.dead = 1; snd.drop(); rings.push({ x: d.x, y: d.y, z: Math.max(0, land), t: 0, d: .4, r: 24, c: '150,232,255' }); spark(d.x, d.y, land, 3, 45, '#a9ecff'); if (!out && h >= 0) { const edge = smooth(.25, .75, r / (radius(top()) + 1)), s = nearSec(a); for (const o of [-1, 0, 1]) sec[(s.k + o + K) % K].wet += T.drop * (o ? .4 : 1) * edge; for (const k of sec) k.wet += T.drop * .05 * (1 - edge); } } }
  drops = drops.filter(d => !d.dead);
  // 揺れ、取り出したあと
  wobV += (-wob * 900 - wobV * 13) * dt; wob += wobV * dt; puffV += ((cork > 0 && !popped ? 3 + cork * 9 : 0) * 420 - puff * 420 - puffV * 10) * dt; puff += puffV * dt;
  if (rope) { outT += dt; const q = rope[0]; q.x += (tip.tx + rope.off.x - q.x) * Math.min(1, dt * 9); q.y += (tip.ty + rope.off.y - q.y) * Math.min(1, dt * 9); q.z += (-96 - q.z) * Math.min(1, dt * 5);
    for (let i = 1; i < rope.length; i++) { const a = rope[i - 1], b = rope[i]; b.y += dt * 5; b.z += (-90 - b.z) * Math.min(1, dt * 5); const o = rope[i - 2] ?? a, dx = b.x - a.x + (a.x - o.x) * .22, dy = b.y - a.y + (a.y - o.y) * .22, dz = b.z - a.z, m = Math.hypot(dx, dy, dz) || 1, k = lerp(1, G * LONG / m, Math.min(1, dt * 40)); b.x = a.x + dx * k; b.y = a.y + dy * k; b.z = a.z + dz * k; }
    if (outT > 3.4) letGo(); }
  // 粉、光、輪
  for (const b of bits) { b.t += dt; b.vz += 640 * dt; b.x += b.vx * dt; b.y += b.vy * dt; b.z += b.vz * dt; b.a += b.s * dt; const r = Math.hypot(b.x, b.y), inn = r < 116, floor = inn ? h < 0 || p > 30 ? END - 8 : top() - 7 : -2; if (inn && b.z > 0) { const m = radius(b.z) - 6; if (r > m) { b.x *= m / r; b.y *= m / r; } } if (b.z > floor && (inn || b.z < 40)) { b.z = floor; b.vz *= -.2; b.vx *= .5; b.vy *= .5; b.s *= .4; }
    if (tool === 2 && tip.on && grab < 0) { const dx = tip.x - b.x, dy = tip.y - b.y, d = Math.hypot(dx, dy); if (d < 70) { b.vx += dx / d * 3000 * dt; b.vy += dy / d * 3000 * dt; if (d < 14) { b.t = 99; snd.tick(1.5); } } } }
  bits = bits.filter(b => b.t < 4.5);
  for (const s of sparks) { s.t += dt; s.x += s.vx * dt; s.y += s.vy * dt; s.vx *= .95; s.vy *= .95; } sparks = sparks.filter(s => s.t < s.d);
  for (const r of rings) r.t += dt; rings = rings.filter(r => r.t < r.d); for (const f of fly) f.t += dt * 1.7; if (fly.some(f => f.t >= 1)) { snd.set(); fly = fly.filter(f => f.t < 1); }
  shake *= Math.exp(-dt * 9); glow *= Math.exp(-dt * 1.3); hintT -= dt; if (phase === 'end') endT += dt; lit += ((h < 0 || (outT && tailOf(h) >= N - 1) ? 1 : 0) - lit) * Math.min(1, dt * 3);
  // のぞく目。道具の側へ少し傾けると、そちらの隙間が見える
  const look = tip.on && !outT ? .5 : 0, ex = clamp(tip.tx * look, -62, 62), ey = clamp(tip.ty * look, -62, 62); eye.x += (ex - eye.x) * Math.min(1, dt * 5); eye.y += (ey - eye.y) * Math.min(1, dt * 5);
  const want = phase === 'end' ? .74 : outT ? lerp(.7, .62, Math.abs(dir[0])) : popped ? lerp(1, lerp(.7, .6, Math.abs(dir[0])), smooth(40, 240, p)) : h < 0 ? .8 : lerp(1, 1.32, smooth(HEAD, 230, top())) * (1 + cork * .05); zoom += (want - zoom) * Math.min(1, dt * (popped ? 3.4 : clock < 2 ? 2.4 : 4));
  let mx = 0, my = 0; if (popped && grab >= 0) { const Q = pose(h, tailOf(h)), a = Q[0], b = Q.at(-1), k = smooth(60, 240, p) * zoom * 1.15; mx = clamp(-(a.x + b.x) / 2 * k, -165, 165); my = clamp(-(a.y + b.y) / 2 * k, -150, 150); } // 出てきた塊の全体が見えるように、画面をずらす
  pan.x += (mx - pan.x) * Math.min(1, dt * 5); pan.y += (my - pan.y) * Math.min(1, dt * 5);
  // 塊の傾き。くっついた側が奥に残り、はがれた側が浮く
  let gx = 0, gy = 0; for (const s of sec) { const f = !stuck(s) ? 1 : clear(s) * (block(s) ? .2 : .75); gx += f * Math.cos(s.a); gy += f * Math.sin(s.a); } const k = lift / 34; tilt = [lerp(tilt[0], clamp(gx / 4.2, -1, 1) * k + dir[0] * k * .35, Math.min(1, dt * 12)), lerp(tilt[1], clamp(gy / 4.2, -1, 1) * k + dir[1] * k * .35, Math.min(1, dt * 12))];
  const lx = grab >= 0 && !popped ? dir[0] * force * (stuckNow().length ? 7 : 12) : 0, ly = grab >= 0 && !popped ? dir[1] * force * (stuckNow().length ? 7 : 12) : 0; lean = [lerp(lean[0], lx, Math.min(1, dt * 9)), lerp(lean[1], ly, Math.min(1, dt * 9))];
};

// ── 見え方（奥行きを付けて画面に落とす） ───────────────────────────
const pose = (a, z) => { // 節の立体の位置。穴の中では軸に沿い、外へ出ると引いた向きへ曲がる
  if (rope && a === headOf()) return rope.map((q, i) => ({ ...q, w: node[a + i].w }));
  const mine = a === headOf(), P = []; for (let i = a; i <= z; i++) { const n = node[i], j = i - a, near = Math.exp(-j / 4), st = mine && !popped ? (1 - near) * p * .35 : 0, q = n.z - (mine ? p - st : 0) - (mine ? lift * near * .7 : 0); let x, y, zz;
    const sh = Math.sin(clock * 47 + j * .5) * (cork * 1.6 + (tension > .5 ? (tension - .5) * 1.4 : 0)) * (calm ? 0 : 1);
    if (q >= 0) { [x, y] = axis(q); zz = q; if (mine) { x += lean[0] * near + wob * .16 * near + sh; y += lean[1] * near; } }
    else { const u = -q * LONG, f = Math.min(u / bend, 1.25), rest = Math.max(0, u - bend * 1.25), l = bend * (1 - Math.cos(f)) + rest * .95, cu = -u / 420 * dir[0], c = Math.cos(cu), s = -Math.sin(cu); zz = -bend * Math.sin(f) - 34 * (1 - Math.exp(-rest / 90)); x = (dir[0] * c - dir[1] * s) * l + lean[0] * near; y = (dir[0] * s + dir[1] * c) * l + lean[1] * near; }
    P.push({ x, y, z: zz, w: n.w * (st ? 1 - Math.min(.06, p * .0006) : 1) }); } return P;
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
const chip = (x, y, r, s, c, al, sx = 1) => { g.save(); g.translate(x, y); g.rotate(s); g.scale(sx, 1); g.beginPath(); g.moveTo(-r, -r * .3); g.lineTo(-r * .2, -r * .8); g.lineTo(r, -r * .2); g.lineTo(r * .5, r * .7); g.lineTo(-r * .6, r * .6); g.closePath(); g.globalAlpha = al; g.fillStyle = c; g.fill(); g.restore(); };

const earPath = () => { g.beginPath(); g.moveTo(128, -128); g.bezierCurveTo(150, -210, 128, -318, 20, -326); g.bezierCurveTo(-96, -334, -196, -262, -206, -138); g.bezierCurveTo(-214, -40, -190, 40, -158, 104); g.bezierCurveTo(-134, 152, -134, 196, -120, 238); g.bezierCurveTo(-98, 304, -6, 316, 40, 258); g.bezierCurveTo(70, 218, 82, 170, 116, 140); g.closePath(); };
const headAt = () => { const h = headOf(), q = pose(h, tailOf(h))[0]; return at3(q.x, q.y, q.z); }; // 塊の頭の、画面での位置。途中で手を離すと穴の外にある
const drawEar = () => { // 右の耳を真上から。上が頭のてっぺん、右がほほ
  const hot = clamp(sore * .5 + clench * .3, 0, 1), skin = c => mix(c, '#f0524c', hot * .45);
  layer(90, () => { // 髪とほほ
    g.fillStyle = '#3b2430'; g.fillRect(-2600, -2200, 5200, 4400); g.lineCap = 'round';
    for (let i = -34; i < 40; i++) { const k = ((i * 7) % 5 + 5) % 5, x = -560 + i * 30; g.beginPath(); g.moveTo(x + 300, -620); g.bezierCurveTo(x + 90 - k * 6, -380, x - 60, -120 + k * 14, x - 190 + k * 8, 420); stroke(6 + k * 3.4, (i + 60) % 3 ? 'rgba(98,62,70,.5)' : 'rgba(150,98,92,.42)'); }
    const ck = g.createLinearGradient(80, 0, 420, 0); ck.addColorStop(0, skin('#d9786c')); ck.addColorStop(.2, skin('#f3a088')); ck.addColorStop(1, skin('#ffb999'));
    g.beginPath(); g.moveTo(2600, -900); g.bezierCurveTo(900, -620, 360, -470, 262, -330); g.bezierCurveTo(226, -262, 214, -196, 178, -170); g.bezierCurveTo(140, -150, 100, -90, 60, 0); g.lineTo(-60, 250); g.bezierCurveTo(-110, 360, -260, 420, -420, 620); g.lineTo(-900, 2200); g.lineTo(2600, 2200); g.closePath(); g.fillStyle = ck; g.fill();
    for (let i = 0; i < 6; i++) { const x = 206 + i * 17, y = -236 - i * 24; g.beginPath(); g.moveTo(x + 34, y - 70); g.quadraticCurveTo(x + 14, y - 20, x - 2, y + 26 + (i % 2) * 14); stroke(7 - i * .6, '#3b2430'); }
  });
  g.save(); const o = at3(-9, 16, 60); g.translate(o.x, o.y); g.scale(o.s * 1.13, o.s * 1.13); earPath(); g.fillStyle = 'rgba(40,12,32,.42)'; g.fill(); g.restore();
  layer(0, () => {
    g.lineJoin = 'round'; g.lineCap = 'round'; earPath(); stroke(9, '#8c3b45'); g.fillStyle = skin('#cf675f'); g.fill(); g.save(); earPath(); g.clip();
    g.beginPath(); g.ellipse(-30, 262, 120, 74, -.3, 0, TAU); g.fillStyle = skin('#f6a389'); g.fill(); g.beginPath(); g.ellipse(-44, 258, 62, 36, -.4, 0, TAU); g.fillStyle = skin('#ffbf9f'); g.fill();
    earPath(); stroke(104, skin('#ee917c')); earPath(); stroke(72, skin('#f7a78b')); g.save(); g.translate(5, 5); earPath(); stroke(38, skin('#ffc4a5')); g.restore(); g.save(); g.translate(8, 8); earPath(); stroke(9, 'rgba(255,240,222,.5)'); g.restore();
    const fold = (w, c) => { g.beginPath(); g.moveTo(-78, 178); g.bezierCurveTo(-140, 118, -160, 34, -148, -56); g.bezierCurveTo(-136, -132, -84, -176, -14, -214); g.moveTo(-134, -104); g.bezierCurveTo(-92, -166, -20, -176, 46, -186); stroke(w, c); }; fold(50, '#b9514f'); fold(42, skin('#ea8875')); g.translate(-4, -4); fold(19, skin('#ffb696'));
    g.restore();
    const bowl = g.createRadialGradient(0, 0, 96, 0, 0, 200); bowl.addColorStop(0, skin('#a9424f')); bowl.addColorStop(.5, skin('#b95256')); bowl.addColorStop(1, skin('#cc6660'));
    g.beginPath(); g.moveTo(128, -112); g.bezierCurveTo(70, -160, -30, -170, -88, -120); g.bezierCurveTo(-142, -66, -140, 40, -104, 108); g.bezierCurveTo(-76, 164, -10, 182, 44, 168); g.bezierCurveTo(96, 154, 130, 128, 136, 96); g.closePath(); g.fillStyle = bowl; g.fill();
    g.beginPath(); g.moveTo(150, -150); g.bezierCurveTo(110, -170, 40, -168, -40, -142); stroke(30, skin('#e98b76')); g.beginPath(); g.moveTo(146, -156); g.bezierCurveTo(110, -174, 44, -172, -30, -149); stroke(11, skin('#ffb696'));
  });
  layer(-16, () => { // 穴のすぐ脇の出っぱり（耳珠）と、下の出っぱり
    g.beginPath(); g.moveTo(206, -146); g.bezierCurveTo(150, -128, 112, -92, 112, -34); g.bezierCurveTo(112, 6, 124, 26, 122, 56); g.bezierCurveTo(120, 96, 150, 122, 206, 132); g.closePath(); g.save(); g.translate(-9, 7); const sh = g.createLinearGradient(108, 0, 160, 0); sh.addColorStop(0, 'rgba(70,14,40,.42)'); sh.addColorStop(1, 'rgba(70,14,40,0)'); g.fillStyle = sh; g.fill(); g.restore(); const q = g.createLinearGradient(108, 0, 206, 0); q.addColorStop(0, skin('#ffbd9d')); q.addColorStop(.3, skin('#f9ab8e')); q.addColorStop(1, 'rgba(243,160,136,0)'); g.fillStyle = q; g.fill();
    g.beginPath(); g.moveTo(134, -92); g.bezierCurveTo(118, -62, 119, -20, 128, 14); stroke(7, 'rgba(255,240,222,.5)');
    g.beginPath(); g.ellipse(-34, 178, 58, 25, .2, 0, TAU); g.save(); g.translate(0, -8); g.fillStyle = 'rgba(70,14,40,.3)'; g.fill(); g.restore(); g.fillStyle = skin('#f7a78b'); g.fill(); g.beginPath(); g.ellipse(-42, 174, 36, 10, .2, 0, TAU); g.fillStyle = skin('#ffc4a5'); g.fill();
  });
};

const DIM = [[0, '#f39c85'], [22, '#dd7468'], [52, '#b14c57'], [84, '#7e2f49'], [130, '#4d1a38'], [210, '#32102b'], [400, '#260b23']], CLEAN = [[0, '#f7a68c'], [22, '#ea8a78'], [52, '#d5706a'], [84, '#c15d62'], [130, '#aa4c5a'], [210, '#8f3b51'], [400, '#6f2a47']];
const drawHole = () => {
  const lip = ringAt(0, 1.05), hot = clamp(sore * .7 + pain * .3, 0, 1); loopPath(lip); g.fillStyle = mix('#ffcdb0', '#ff6a55', hot * .8); g.fill();
  const n = 34; for (let i = 0; i <= n; i++) { const z = 400 * (i / n) ** 1.7; loopPath(ringAt(z)); g.fillStyle = mix(mix(ramp(DIM, z), ramp(CLEAN, z), Math.max(lit, glow * .4)), '#e2333c', hot * .45 * (1 - z / 420)); g.fill(); }
  g.save(); loopPath(ringAt(0)); g.clip(); g.lineCap = 'round';
  for (const [z, a0, a1, al] of [[16, 3.5, 4.6, .4], [40, 2.7, 3.3, .22], [46, 5, 5.7, .25], [120, 3.6, 4.4, .16 * lit], [210, .4, 1.4, .16 * lit], [180, 4, 5.2, .14 * lit]]) { const [ax, ay] = axis(z); g.beginPath(); for (let i = 0; i <= 10; i++) { const a = lerp(a0, a1, i / 10), r = wall(a, z) - 4, q = at3(ax + Math.cos(a) * r, ay + Math.sin(a) * r, z); i ? g.lineTo(q.x, q.y) : g.moveTo(q.x, q.y); } stroke(5 * at3(0, 0, z).s, `rgba(255,226,200,${al})`); } // 壁のつや
  const [cx, cy] = axis(END), c = at3(cx, cy, END), R = radius(END) * c.s; if (lit > .02) { const d = g.createRadialGradient(c.x - R * .3, c.y - R * .3, 2, c.x, c.y, R); d.addColorStop(0, '#f3d6cc'); d.addColorStop(.6, '#dba9a6'); d.addColorStop(1, '#a5637a'); g.globalAlpha = lit * .92; g.beginPath(); g.ellipse(c.x, c.y, R * .96, R * .92, .3, 0, TAU); g.fillStyle = d; g.fill(); g.beginPath(); g.moveTo(c.x - R * .1, c.y - R * .7); g.quadraticCurveTo(c.x + R * .16, c.y - R * .2, c.x, c.y + R * .1); stroke(R * .1, 'rgba(150,84,104,.5)'); g.beginPath(); g.moveTo(c.x, c.y + R * .1); g.lineTo(c.x + R * .5, c.y + R * .62); g.lineTo(c.x + R * .2, c.y + R * .74); g.closePath(); g.fillStyle = 'rgba(255,248,240,.6)'; g.fill(); g.globalAlpha = 1; } // 鼓膜
  const blush = (a, al, r) => { const q = spot(a, 34), o = at3(...q), rr = r * o.s, gr = g.createRadialGradient(o.x, o.y, 3, o.x, o.y, rr); gr.addColorStop(0, `rgba(226,18,36,${al})`); gr.addColorStop(.45, `rgba(232,34,44,${al * .55})`); gr.addColorStop(1, 'rgba(232,34,44,0)'); g.fillStyle = gr; g.fillRect(o.x - rr, o.y - rr, rr * 2, rr * 2); };
  for (const k of reds) blush(k.a, k.k * .85, 96); if (pain > .02 && tool === 1) blush(at, clamp(pain * 1.1, 0, 1), 36 + pain * 60); g.restore();
  for (let i = 0; i < 13; i++) { const a = 1.9 + i * .37 + (i % 3) * .1, r = wall(a, 0) + 5, len = (15 + (i * 5) % 11) * (1 - .75 * clamp(pain * .6 + clench, 0, 1)), w = Math.sin(clock * 1.3 + i) * .05 + (Math.random() - .5) * pain * .25, q = at3(Math.cos(a) * r, Math.sin(a) * r, 0), m = at3(Math.cos(a + .06) * (r - len * .5), Math.sin(a + .06) * (r - len * .5), -14), e = at3(Math.cos(a + .14 + w) * (r - len), Math.sin(a + .14 + w) * (r - len), -10); g.beginPath(); g.moveTo(q.x, q.y); g.quadraticCurveTo(m.x, m.y, e.x, e.y); stroke(1.7 * Z, '#8b3547'); } // うぶ毛
};

const WAX = [['#dd9a36', '#c96f12'], ['#f7d489', '#f7a93a'], ['#a8641c', '#7d3407'], ['#6b3410', '#5a2206']]; // 地、明るい所、影、ふち。左が乾いたとき、右がぬれたとき
const tone = (k, wet, dark = 0) => mix(mix(WAX[k][0], WAX[k][1], wet), '#260b20', dark);
const shade = z => z <= 0 ? 0 : clamp((z - 34) / 105, 0, .93) * (1 - lit * .5);
const frame3 = (nx, ny, nz) => { const m = Math.hypot(nx, ny, nz) || 1; nx /= m; ny /= m; nz /= m; let ux = 1 - nx * nx, uy = -nx * ny, uz = -nx * nz; const q = Math.hypot(ux, uy, uz) || 1; ux /= q; uy /= q; uz /= q; return { n: [nx, ny, nz], u: [ux, uy, uz], v: [uy * nz - uz * ny, uz * nx - ux * nz, ux * ny - uy * nx] }; };
const drawPlug = (a, z, mine) => {
  const P = pose(a, z), wet = soak(), B = [], n = P.length; g.lineJoin = 'round'; g.lineCap = 'round';
  const Q = P.map((p, i) => { const o = P[Math.max(0, i - 1)], q = P[Math.min(n - 1, i + 1)]; return frame3(o.x - q.x, o.y - q.y, n < 2 ? -1 : o.z - q.z); });
  for (let i = n - 1; i >= 0; i--) for (let t = i < n - 1 ? .75 : 0; t >= 0; t -= .25) { // 輪切りを奥から重ねる。横倒しの所は薄い楕円になる
    const p = P[i], j = Math.min(n - 1, i + 1), q = P[j], L = node[a + i].lump, w = lerp(p.w, q.w, t) * (1 + .05 * lerp(L[0], node[a + j].lump[0], t)) * (i === n - 1 ? .9 : 1), z1 = lerp(p.z, q.z, t), c = at3(lerp(p.x, q.x, t), lerp(p.y, q.y, t), z1), nx = lerp(Q[i].n[0], Q[j].n[0], t), ny = lerp(Q[i].n[1], Q[j].n[1], t), nz = Math.abs(lerp(Q[i].n[2], Q[j].n[2], t));
    B.push({ x: c.x, y: c.y, r: w * c.s, s: c.s, z: z1, f: i === n - 1 ? 1 : Math.max(.12, nz), a: Math.atan2(ny, nx), i, t }); }
  if (P[0].z < -4) { g.beginPath(); for (const p of P) if (p.z < 6) { const s = at3(p.x - p.z * .2, p.y - p.z * .3, 0), r = p.w * s.s * .98; g.moveTo(s.x + r, s.y); g.arc(s.x, s.y, r, 0, TAU); } g.fillStyle = 'rgba(52,10,30,.3)'; g.fill(); } // 耳に落ちる影
  const pass = (k, grow, dx, dy, col) => { let o = null; for (const b of B) { const x = b.x + dx * b.r, y = b.y + dy * b.r, r = Math.max(.5, b.r * k + grow * b.s), e = { x: x - Math.sin(b.a) * r, y: y + Math.cos(b.a) * r, x2: x + Math.sin(b.a) * r, y2: y - Math.cos(b.a) * r }; g.fillStyle = tone(col, wet, shade(b.z)); g.beginPath(); g.ellipse(x, y, r * b.f, r, b.a, 0, TAU); g.fill();
    if (o && b.f < .97) { g.beginPath(); g.moveTo(o.x, o.y); g.lineTo(e.x, e.y); g.lineTo(e.x2, e.y2); g.lineTo(o.x2, o.y2); g.closePath(); g.fill(); } o = e; } };
  pass(1, 3, 0, 0, 3); pass(1, 0, 0, 0, 2); pass(.86, 0, -.09, -.1, 0); if (P[0].z < 30) { g.globalAlpha = .5; pass(.42, 0, -.28, -.32, 1); g.globalAlpha = 1; }
  for (const b of B) if (b.t === 0 && b.i && b.i < n - 1 && b.f < .9 && b.z < 30) { g.beginPath(); g.ellipse(b.x, b.y, b.r * b.f, b.r * .97, b.a, Math.PI * 1.5, Math.PI * .5, true); g.globalAlpha = .3; stroke(2.2 * b.s, '#8a4a12'); g.globalAlpha = 1; } // 輪切りのすじ
  for (let i = n - 2; i > 0; i--) { const p = P[i]; if (p.z > 60) continue; const q = P[i + 1], o = P[i - 1], f = frame3(o.x - q.x, o.y - q.y, o.z - q.z); // 側面のかけらとつや
    for (const m of node[a + i].skin) { const c = Math.cos(m.a), s = Math.sin(m.a), nx = f.u[0] * c + f.v[0] * s, ny = f.u[1] * c + f.v[1] * s, nz = f.u[2] * c + f.v[2] * s; if (nz > -.15) continue; const e = at3(p.x + nx * p.w + (o.x - q.x) * .5 * m.t, p.y + ny * p.w + (o.y - q.y) * .5 * m.t, p.z + nz * p.w); chip(e.x, e.y, m.r * e.s, m.s, m.k > .45 ? '#fbe0a2' : '#a4621d', (.7 * (1 - wet) + .12) * (1 - shade(p.z)) * clamp(-nz * 2.2, 0, 1)); }
    if (wet > .1) { const e = at3(p.x, p.y, p.z), e2 = at3(q.x, q.y, q.z); g.globalAlpha = wet * .75 * (1 - shade(p.z)); g.beginPath(); g.moveTo(e.x - p.w * .38 * e.s, e.y - p.w * .44 * e.s); g.lineTo(e2.x - q.w * .38 * e2.s, e2.y - q.w * .44 * e2.s); stroke(6 * e.s, '#fff1c8'); g.globalAlpha = 1; } }
  // 頭の面。くっついている所は壁まで届き、はがれた所はふちが離れる
  const h = P[0], h1 = P[1] ?? { x: h.x, y: h.y, z: h.z + 1 }, d = Math.hypot(h.x - h1.x, h.y - h1.y, h.z - h1.z) || 1, f = mine && !rope && !popped ? frame3((h.x - h1.x) / d * .3 + tilt[0] * .55, (h.y - h1.y) / d * .3 + tilt[1] * .55, -1) : frame3(h.x - h1.x, h.y - h1.y, h.z - h1.z); if (f.n[2] > -.06) return f;
  const live1 = mine && !popped && !rope, on = (c, r, up = 0) => { const co = Math.cos(c) * r, si = Math.sin(c) * r; return at3(h.x + f.u[0] * co + f.v[0] * si + f.n[0] * up, h.y + f.u[1] * co + f.v[1] * si + f.n[1] * up, h.z + f.u[2] * co + f.v[2] * si + f.n[2] * up); }, L = node[a].lump, rr = c => live1 ? rim(c) : h.w * (1 + .04 * Math.sin(c * 4 + L[0] * 5) + .03 * Math.sin(c * 7 + L[1] * 5));
  const M = 72, face = (k, up = 0) => Array.from({ length: M }, (_, i) => { const c = i * TAU / M; return on(c, rr(c) * k + (k === 1 ? L[i % 12] * 1.6 : 0), up); }), dk = shade(h.z) * .75, w = h.w;
  const F1 = face(1); loopPath(F1); stroke(5 * F1[0].s, tone(3, wet, dk)); g.fillStyle = tone(2, wet, dk); g.fill(); g.save(); loopPath(F1); g.clip();
  loopPath(face(.93, 5).map(q => ({ x: q.x - 2 * Z, y: q.y - 3 * Z }))); g.fillStyle = tone(0, wet, dk); g.fill();
  const c0 = on(3.9, w * .3, 10), gl = g.createRadialGradient(c0.x, c0.y, 2, c0.x, c0.y, w * 1.05 * c0.s); const lt = hex(tone(1, wet, dk)).join(','); gl.addColorStop(0, `rgba(${lt},.95)`); gl.addColorStop(.45, `rgba(${lt},.5)`); gl.addColorStop(1, `rgba(${lt},0)`); g.fillStyle = gl; g.fillRect(c0.x - 200 * Z, c0.y - 200 * Z, 400 * Z, 400 * Z);
  for (const [k, al] of [[.8, .3], [.58, .26], [.34, .22]]) { loopPath(Array.from({ length: 24 }, (_, i) => { const c = i * TAU / 24; return on(c + k * 2, rr(c) * k * (1 + L[(i * 5) % 12] * .06), 7); })); g.globalAlpha = al; stroke(2.4 * Z, '#8a4a12'); g.globalAlpha = 1; } // 年輪のような層
  for (const m of node[a].face) { const q = on(m.a, rr(m.a) * m.d * .94, 6); chip(q.x, q.y, m.r * q.s, m.s, m.k > .42 ? '#fbe0a2' : '#a4621d', (.72 * (1 - wet) + .1) * (1 - dk)); }
  if (live1) for (const s of sec) { if (stuck(s) && clear(s) < .5) for (let i = 0; i < 3; i++) { const c = s.a + (i - 1) * .12, q = on(c, rr(c) - 5 - i * 3, 3); chip(q.x, q.y, (5 + (i * 3 + s.k) % 4) * q.s, s.seed * 6 + i, i % 2 ? '#7a4214' : '#c98a35', .8 * (1 - dk) * (1 - clear(s) * 2)); } if (s.wet > .05) { const q = on(s.a, w * .82, 4), r = 38 * q.s, y = g.createRadialGradient(q.x, q.y, 1, q.x, q.y, r); y.addColorStop(0, `rgba(150,62,4,${s.wet * .55})`); y.addColorStop(1, 'rgba(150,62,4,0)'); g.fillStyle = y; g.fillRect(q.x - r, q.y - r, r * 2, r * 2); } }
  const st = a < N - 1 ? link[a].str : 1, nc = live1 ? Math.floor((1 - st) * 7 + .3) : 0; for (let k = 0; k < nc; k++) { const c = 1.1 + k * 2.4; g.beginPath(); for (let i = 0; i <= 5; i++) { const q = on(c + (i % 2 ? .12 : -.1), w * (.12 + i * .17), 6); i ? g.lineTo(q.x, q.y) : g.moveTo(q.x, q.y); } stroke(2.6 * Z, '#5a2608'); }
  if (tear > .15 && live1) { const c = Math.atan2(dir[1], dir[0]) + TAU / 4; g.beginPath(); for (let i = 0; i <= 8; i++) { const u = (i / 4 - 1) * clamp(tear * 1.1, 0, 1), q = on(u < 0 ? c + Math.PI : c, Math.abs(u) * w + (i % 2 ? 5 : 0), 6); i ? g.lineTo(q.x, q.y) : g.moveTo(q.x, q.y); } stroke((2 + tear * 4) * Z, '#4d1e06'); }
  for (const [c, k, r, need] of [[3.5, .72, 9, .12], [4.3, .8, 6, .2], [4.9, .45, 5, .4], [2.9, .5, 5, .55]]) if (wet > need) { const q = on(c, w * k, 8), e = on(c + .32, w * k, 8); g.globalAlpha = clamp((wet - need) * 3, 0, .85); g.beginPath(); g.moveTo(q.x, q.y); g.lineTo(e.x, e.y); stroke(r * Z, '#fff1c8'); g.globalAlpha = 1; }
  g.restore();
  if (live1) { g.beginPath(); let pen = false; for (let i = 0; i <= 90; i++) { const c = i * TAU / 90, k = gapAt(c), q = on(c, rr(c) - 2, 3); if (k > .3 && Math.cos(c - 3.9) > -.35) { pen ? g.lineTo(q.x, q.y) : g.moveTo(q.x, q.y); pen = true; } else pen = false; } g.globalAlpha = .8 * (1 - dk); stroke(2.6 * Z, '#ffe7b0'); g.globalAlpha = 1; } // はがれたふちの明るい線
  return f;
};
const drawGlue = () => { // 隙間の底に残っているくっつき
  if (popped || rope || headOf() < 0) return; const z0 = top();
  for (const s of sec) { const c = clear(s); if (!stuck(s) || c < .03) continue; const z = Math.min(s.open, z0 + 120), [ax, ay] = axis(z), pt = (a, r, zz) => at3(ax + Math.cos(a) * r, ay + Math.sin(a) * r, zz), inn = rim(s.a) * lerp(1.02, 1.12, c), q = [pt(s.a - .21, wall(s.a - .21, z) + 2, z), pt(s.a - .1, (wall(s.a, z) + inn) / 2, z + 4), pt(s.a - .15, inn - 8, z), pt(s.a + .15, inn - 8, z), pt(s.a + .1, (wall(s.a, z) + inn) / 2, z + 4), pt(s.a + .21, wall(s.a + .21, z) + 2, z)]; poly(q); g.fillStyle = tone(0, s.wet, shade(z) * .8); g.fill(); stroke(1.6 * Z, tone(3, s.wet, shade(z))); }
};
const drawHard = () => { // 頑固な所。黒くてごつごつ
  if (popped || rope || headOf() < 0) return; const z0 = top(), up = lift * .5;
  for (const s of sec) for (const h of s.hard) { if (h.hp <= 0) continue; const near = clamp((s.open + 26 - h.z) / 20, 0, 1); if (near <= 0) continue; const z = clamp(h.z, z0, z0 + 46), [ax, ay] = axis(z), k = .55 + .45 * h.hp, d = shade(z) * .55;
    const blob = (grow, col) => { for (let i = 0; i < 5; i++) { const u = h.seed * 9 + i * 1.9, a = s.a + (i - 2) * .075 * k, r = wall(s.a, z) - 10 + Math.cos(u * 1.7) * 6, q = at3(ax + Math.cos(a) * r, ay + Math.sin(a) * r, z - up * .4), R = (9.5 + (i * 5) % 6) * k * q.s; chip(q.x, q.y, R * 1.25 + grow * Z, u, col, near, 1.1); if (!grow && i % 2 === 0) chip(q.x - R * .2, q.y - R * .3, R * .5, u + .4, mix('#8a4a26', '#1a0a10', d), near * .8); } };
    blob(2.6, '#1d0a08'); blob(0, mix(mix('#4a2010', '#7d3407', s.wet), '#1a0a10', d)); }
};

const drawFlat = ns => { // 取れた塊を横から
  const n = ns.length, L = [], R = []; ns.forEach((p, i) => { const q = ns[Math.min(n - 1, i + 1)], hw = i < n - 1 ? (p.w + q.w) / 2 : p.w * .8, mx = (p.x + q.x) / 2; L.push({ x: p.x, y: p.y - p.w * .62 + p.bump[0] * 2.6 }); R.push({ x: p.x, y: p.y + p.w * .62 + p.bump[1] * 2.6 }); if (i < n - 1) { L.push({ x: mx, y: (p.y + q.y) / 2 - hw * .62 + p.bump[2] * 2.6 }); R.push({ x: mx, y: (p.y + q.y) / 2 + hw * .62 + p.bump[3] * 2.6 }); } });
  const a = ns[0], z = ns[n - 1], wet = ns.reduce((s, p) => s + p.wet, 0) / n, out = [{ x: a.x - 9, y: a.y + a.w * .3 }, { x: a.x - 13, y: a.y - a.w * .1 }, { x: a.x - 8, y: a.y - a.w * .4 }, ...L, { x: z.x + 10, y: z.y - z.w * .3 }, { x: z.x + 11, y: z.y + z.w * .25 }, ...R.reverse()];
  g.lineJoin = 'round'; loopPath(out); stroke(6, tone(3, wet)); g.fillStyle = tone(0, wet); g.fill(); g.save(); loopPath(out); g.clip(); const band = (u0, u1, k, al) => { g.beginPath(); ns.forEach((p, i) => g[i ? 'lineTo' : 'moveTo'](p.x + (i ? i === n - 1 ? 24 : 0 : -24), p.y + p.w * u0)); [...ns].reverse().forEach((p, i) => g.lineTo(p.x + (i ? i === n - 1 ? -24 : 0 : 24), p.y + p.w * u1)); g.closePath(); g.globalAlpha = al; g.fillStyle = tone(k, wet); g.fill(); g.globalAlpha = 1; };
  band(.2, .8, 2, .4); band(.42, .8, 2, .5); band(-.5, -.18, 1, .55); for (const [u, al] of [[-.3, .3], [.04, .28], [.32, .35]]) { g.beginPath(); ns.forEach((p, i) => g[i ? 'lineTo' : 'moveTo'](p.x, p.y + p.w * (u + p.bump[1] * .06))); g.globalAlpha = al; stroke(2, '#8a4a12'); g.globalAlpha = 1; }
  for (const p of ns) for (const m of p.mark) chip(p.x + GAP * m.v, p.y + p.w * .62 * m.u, m.r * (.6 + p.w / 90), m.a, m.k > .42 ? '#fbe0a2' : '#a4621d', .75 * (1 - wet) + .1); if (wet > .1) { g.beginPath(); ns.forEach((p, i) => { if (i && i % 3) g.lineTo(p.x, p.y - p.w * .38); else g.moveTo(p.x, p.y - p.w * .38); }); g.globalAlpha = wet * .8; g.lineCap = 'round'; stroke(6, '#fff1c8'); g.globalAlpha = 1; } g.restore();
};

const taper = (x0, y0, r0, x1, y1, x2, y2, r2, c) => { const L = [], R = []; for (let i = 0; i <= 14; i++) { const t = i / 14, u = 1 - t, x = u * u * x0 + 2 * u * t * x1 + t * t * x2, y = u * u * y0 + 2 * u * t * y1 + t * t * y2, dx = 2 * u * (x1 - x0) + 2 * t * (x2 - x1), dy = 2 * u * (y1 - y0) + 2 * t * (y2 - y1), m = Math.hypot(dx, dy) || 1, r = lerp(r0, r2, t * t * .5 + t * .5); L.push({ x: x - dy / m * r, y: y + dx / m * r }); R.push({ x: x + dy / m * r, y: y - dx / m * r }); } poly([...L, ...R.reverse()]); g.fillStyle = c; g.fill(); };
const drawTool = f => { // 柄は手元（右下）へ向かって太くなる
  if (phase === 'end') return; const q = at3(tip.x, tip.y, tipZ), ex = q.x + W * .16 + 40, ey = H + 80; g.lineCap = 'round'; g.lineJoin = 'round';
  if (tool === 1) {
    const [ax, ay] = axis(top()), a = Math.atan2(tip.y - ay, tip.x - ax), deep = inGap ? shade(Math.max(0, tipZ)) * .55 : 0, r = 5.5 * q.s, c = v => mix(v, '#2a0c20', deep), ox = Math.cos(a) * 16 * Z, oy = Math.sin(a) * 16 * Z, mx = q.x + (inGap ? ox * 1.6 : 6), my = q.y + (inGap ? oy * 1.6 : 40) + 46;
    if (!inGap) { const s = at3(tip.x + 10, tip.y + 14, Math.min(40, top())); taper(s.x, s.y, r * .8, mx + 22, my + 24, ex + 40, ey, 12 * U, 'rgba(50,8,30,.22)'); }
    taper(q.x, q.y, r * .75 + 2, mx, my, ex, ey, 15 * U, '#7a4a1c'); taper(q.x, q.y, r * .75, mx, my, ex, ey, 12.5 * U, '#e9bf74'); taper(q.x - 1, q.y - 1, r * .25, mx - 2, my, ex - 5 * U, ey, 4 * U, '#fbe5b4');
    g.save(); g.translate(q.x, q.y); g.rotate(a); g.beginPath(); g.ellipse(0, 0, r * 1.15, r * 1.9, 0, 0, TAU); g.fillStyle = c('#f3cd85'); g.fill(); stroke(2.4, c('#7a4a1c')); g.beginPath(); g.ellipse(r * .15, 0, r * .55, r * 1.15, 0, 0, TAU); g.fillStyle = c('#c99746'); g.fill(); g.restore();
  } else if (tool === 0) {
    const mx = q.x + 10, my = q.y + 60; taper(q.x, q.y, 4 * Z, mx, my, ex, ey, 27 * U, 'rgba(8,50,64,.55)'); taper(q.x, q.y, 2.6 * Z, mx, my, ex, ey, 24 * U, 'rgba(205,240,247,.5)'); taper(q.x + 6, q.y + 22, 3, mx + 2, my + 14, ex, ey, 17 * U, 'rgba(76,190,224,.85)'); taper(q.x - 2, q.y + 8, 1, mx - 8, my, ex - 14 * U, ey, 3 * U, 'rgba(255,255,255,.75)');
    g.beginPath(); g.arc(q.x, q.y, 6 * Z, 0, TAU); g.fillStyle = '#d6f3f8'; g.fill(); stroke(2, '#2b7f95'); if (tip.on) { g.beginPath(); g.arc(q.x, q.y, (2 + 4 * (1 - (tip.dt ?? 0) / .2)) * Z, 0, TAU); g.fillStyle = '#7fdcf5'; g.fill(); }
  } else {
    const held = grab >= 0, h = held ? pose(headOf(), tailOf(headOf()))[0] : { x: tip.x, y: tip.y, z: tipZ }, b = held && f ? f : frame3(0, 0, -1), on = (c, r, up) => at3(h.x + b.u[0] * Math.cos(c) * r + b.v[0] * Math.sin(c) * r + b.n[0] * up, h.y + b.u[1] * Math.cos(c) * r + b.v[1] * Math.sin(c) * r + b.n[1] * up, h.z + b.u[2] * Math.cos(c) * r + b.v[2] * Math.sin(c) * r + b.n[2] * up), disc = (r, up) => Array.from({ length: 22 }, (_, i) => on(i * TAU / 22, r, up)), w = held ? 33 + tension * 4 : 27;
    if (!held) { const s = at3(h.x + 9, h.y + 13, Math.min(60, top())); g.beginPath(); g.arc(s.x, s.y, 27 * s.s, 0, TAU); g.fillStyle = 'rgba(50,8,30,.25)'; g.fill(); }
    loopPath(disc(w, held ? 5 : 0)); g.fillStyle = '#ff8a5c'; stroke(5, '#083642'); g.fill(); loopPath(disc(w * .74, 14)); g.fillStyle = '#e96f45'; g.fill(); loopPath(disc(w * .52, 22)); g.fillStyle = '#ff9d73'; g.fill();
    const c = on(0, 0, 26), t = at3(tip.x, tip.y, -90), k = held ? clamp(force, 0, 1) : 0, sh = Math.sin(clock * 60) * tension * 2.4 * (calm ? 0 : 1), mx = c.x + (held ? lerp(14, (t.x - c.x) * .5, k * .6) : 14) + sh, my = c.y + 84 * U; taper(c.x, c.y, 11 * c.s, mx, my, ex, ey, 27 * U, '#083642'); taper(c.x, c.y, 8.5 * c.s, mx, my, ex, ey, 23 * U, '#36b5b0'); taper(c.x - 3, c.y, 1.5, mx - 6, my, ex - 11 * U, ey, 4 * U, '#a9f0e6');
    if (tip.on && !held) for (let i = 0; i < 3; i++) { const u = (clock * 1.8 + i / 3) % 1; g.beginPath(); g.arc(q.x, q.y, (30 + (1 - u) * 30) * q.s, 0, TAU); stroke(2, `rgba(190,250,240,${u * .7})`); }
    if (held && !pulled && !outT) for (let i = 0; i < 4; i++) { const a = i * TAU / 4 + TAU / 8, u = (clock * 1.1) % 1, r = (70 + u * 56) * Z, x = OX + Math.cos(a) * r, y = OY + Math.sin(a) * r; g.save(); g.translate(x, y); g.rotate(a); g.beginPath(); g.moveTo(-6 * Z, -11 * Z); g.lineTo(6 * Z, 0); g.lineTo(-6 * Z, 11 * Z); g.lineCap = 'round'; stroke(6 * Z, `rgba(255,248,220,${Math.sin(u * Math.PI) * .9})`); g.restore(); }
  }
};
const drawGuide = () => { // 最初の一手だけ、触る場所を示す
  if (phase !== 'play' || grab >= 0 || tip.on || headOf() < 0) return; const z = top(), [ax, ay] = axis(z), t = (clock * .8) % 1; let q = headAt();
  if (tool === 1) { if (touched) return; const k = Math.sin(clock * 1.5) * .5, a = 1.5 + k, r = wall(a, z) - 10; g.lineCap = 'round'; g.beginPath(); for (let i = 0; i <= 14; i++) { const c = 1 + i / 14, e = at3(ax + Math.cos(c) * r, ay + Math.sin(c) * r, z); i ? g.lineTo(e.x, e.y) : g.moveTo(e.x, e.y); } stroke(3, 'rgba(255,248,220,.55)'); q = at3(ax + Math.cos(a) * r, ay + Math.sin(a) * r, z); g.beginPath(); g.arc(q.x, q.y, 11, 0, TAU); stroke(4, 'rgba(255,248,220,.95)'); return; }
  g.beginPath(); g.arc(q.x, q.y, 10 + t * 24, 0, TAU); stroke(4 * (1 - t), `rgba(255,248,220,${1 - t})`);
};
const under = b => b.z > top() - (popped || rope ? p : 0) + 24 || (rope && b.z > 0);
const drawBits = low => { for (const b of bits) { if (b.z < -300 || under(b) !== low) continue; const q = at3(b.x, b.y, b.z), r = b.r * q.s; g.save(); g.translate(q.x, q.y); g.rotate(b.a); g.globalAlpha = clamp((4.5 - b.t) * 1.2, 0, 1); g.fillStyle = mix(b.wet > .4 ? '#d57f1c' : b.k > .5 ? '#f3cf86' : '#c98a35', '#260b20', shade(b.z) * .8); g.beginPath(); g.moveTo(-r, -r * .5); g.lineTo(r * .3, -r); g.lineTo(r, r * .2); g.lineTo(-r * .2, r); g.closePath(); g.fill(); g.restore(); } };
const drawFx = () => {
  drawBits(false); for (const d of drops) { const q = at3(d.x, d.y, d.z); g.beginPath(); g.arc(q.x, q.y, 7 * q.s, 0, TAU); g.fillStyle = '#8ee3fa'; g.fill(); g.beginPath(); g.arc(q.x - 2 * q.s, q.y - 2 * q.s, 2 * q.s, 0, TAU); g.fillStyle = '#fff'; g.fill(); }
  for (const s of sparks) { const q = at3(s.x, s.y, s.z), k = 1 - s.t / s.d; g.beginPath(); if (s.bub) { g.arc(q.x, q.y, s.r * q.s * (1.4 - k * .5), 0, TAU); stroke(1.4, `rgba(214,246,255,${k})`); } else { const r = s.r * k * 1.6 * q.s, x = q.x, y = q.y; g.moveTo(x, y - r); g.quadraticCurveTo(x, y, x + r, y); g.quadraticCurveTo(x, y, x, y + r); g.quadraticCurveTo(x, y, x - r, y); g.quadraticCurveTo(x, y, x, y - r); g.fillStyle = s.c; g.fill(); } }
  for (const r of rings) { if (r.t < 0) continue; const q = at3(r.x, r.y, r.z), k = r.t / r.d; g.beginPath(); g.arc(q.x, q.y, r.r * (1 - (1 - k) ** 3) * q.s, 0, TAU); stroke(Math.min(12, r.r * .16) * (1 - k), `rgba(${r.c ?? '255,243,207'},${(1 - k) * .8})`); }
  if (glow > .02) { const r = 230 * Z, q = g.createRadialGradient(OX, OY, 20, OX, OY, r); q.addColorStop(0, `rgba(255,232,180,${glow * .42})`); q.addColorStop(1, 'rgba(255,232,180,0)'); g.fillStyle = q; g.fillRect(OX - r, OY - r, r * 2, r * 2); }
  if (clenchT < .75) { const k = Math.min(1, clenchT / .1), a = 1 - smooth(.5, .75, clenchT), sd = Math.cos(at) < 0 ? -1 : 1; g.save(); g.globalAlpha = a; g.translate(OX + sd * 106 * S, OY - 168 * S - clenchT * 14); g.rotate(sd * .14); g.scale(.6 + k * .45, .6 + k * .45); g.font = `400 ${34 * U}px ${BIG}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round'; g.lineWidth = 9; g.strokeStyle = '#7d1026'; g.strokeText('ビクッ', 0, 0); g.fillStyle = '#fff3df'; g.fillText('ビクッ', 0, 0); g.restore(); }
};

let ui = [];
const TOOLS = [['液', '垂らした所から、くっつきがふやけていく'], ['耳かき', 'ふちに沿ってやさしくこする。黒い所は頑固'], ['吸引', '塊にくっつけて、そのまま外へ引っぱる']];
const icon = (k, x, y, u) => { g.save(); g.translate(x, y); g.scale(u, u); g.lineCap = 'round'; g.lineJoin = 'round';
  if (k === 0) { g.rotate(.5); g.fillStyle = '#ff8a5c'; round(-7, -21, 14, 13, 6); g.fill(); g.fillStyle = '#d6f3f8'; round(-5, -9, 10, 21, 3); g.fill(); g.fillStyle = '#3cb6da'; g.fillRect(-5, 0, 10, 11); g.beginPath(); g.moveTo(-4, 12); g.lineTo(0, 20); g.lineTo(4, 12); g.fillStyle = '#d6f3f8'; g.fill(); }
  if (k === 1) { g.rotate(.6); g.lineWidth = 5; g.strokeStyle = '#f3cd85'; g.beginPath(); g.moveTo(0, -10); g.lineTo(0, 14); g.quadraticCurveTo(0, 20, 6, 19); g.stroke(); g.fillStyle = '#fffaf0'; for (const [a, b, r] of [[0, -15, 8], [-5, -12, 5], [5, -12, 5], [0, -20, 5]]) { g.beginPath(); g.arc(a, b, r, 0, TAU); g.fill(); } }
  if (k === 2) { g.lineWidth = 7; g.strokeStyle = '#36b5b0'; g.beginPath(); g.moveTo(11, -20); g.quadraticCurveTo(0, -18, 0, -4); g.stroke(); g.beginPath(); g.moveTo(-5, -5); g.quadraticCurveTo(-5, 6, -16, 14); g.quadraticCurveTo(0, 20, 16, 14); g.quadraticCurveTo(5, 6, 5, -5); g.closePath(); g.fillStyle = '#ff8a5c'; g.fill(); }
  g.restore(); };
const drawUI = () => {
  ui = []; const hh = 104 * U, y0 = H - hh, bw = Math.min(W, 460 * U), x0 = (W - bw) / 2, e = phase === 'end' ? smooth(1.3, 1.9, endT) : 0;
  g.font = `400 ${17 * Math.min(1.1, U)}px ${BIG}`; g.textAlign = 'left'; g.textBaseline = 'middle'; g.lineJoin = 'round'; g.lineWidth = 6; g.strokeStyle = 'rgba(34,20,30,.72)'; g.strokeText('ミミホリ', 16, 31); text('ミミホリ', 16, 31, 17 * Math.min(1.1, U), '#fff3df', 'left', BIG, 400);
  const btn = (x, id, draw) => { g.beginPath(); g.arc(x, 31, 21, 0, TAU); g.fillStyle = 'rgba(6,40,50,.72)'; g.fill(); g.strokeStyle = '#fff3df'; g.lineWidth = 2.4; g.lineCap = 'round'; g.lineJoin = 'round'; draw(x, 31); ui.push({ id, x: x - 24, y: 7, w: 48, h: 48 }); };
  btn(W - 34, 'sound', (x, y) => { g.beginPath(); g.moveTo(x - 9, y - 3); g.lineTo(x - 5, y - 3); g.lineTo(x, y - 8); g.lineTo(x, y + 8); g.lineTo(x - 5, y + 3); g.lineTo(x - 9, y + 3); g.closePath(); g.stroke(); g.beginPath(); if (snd.on) { g.arc(x + 2, y, 5, -.9, .9); g.moveTo(x + 7.5, y - 7); g.arc(x + 2, y, 9.5, -.9, .9); } else { g.moveTo(x + 4, y - 4); g.lineTo(x + 11, y + 4); g.moveTo(x + 11, y - 4); g.lineTo(x + 4, y + 4); } g.stroke(); });
  btn(W - 84, 'again', (x, y) => { g.beginPath(); g.arc(x, y, 8, -1, 3.9); g.stroke(); g.beginPath(); g.moveTo(x + 4.5, y - 13); g.lineTo(x + 5, y - 6.5); g.lineTo(x - 2, y - 6); g.stroke(); });
  // 道具の台
  g.save(); g.translate(0, e * (hh + 60)); g.fillStyle = '#0a333d'; g.fillRect(0, y0, W, hh + 80); g.fillStyle = '#1b6a70'; g.fillRect(0, y0, W, 3);
  const m = 8 * U, pw = (bw - m * 4) / 3, py = y0 + 34 * U, ph = 62 * U; text(hintT > 0 ? hint : TOOLS[tool][1], W / 2, y0 + 19 * U, 13.5 * U, hintT > 0 ? '#ffd27a' : '#d3efec', 'center');
  TOOLS.forEach(([name], i) => { const x = x0 + m + i * (pw + m), on = tool === i; round(x, py + (on ? 0 : 3), pw, ph - (on ? 0 : 3), 16 * U); g.fillStyle = on ? '#fff0d4' : '#15525b'; g.fill(); if (on) { stroke(3, '#ffb23e'); g.beginPath(); g.arc(x + 27 * U, py + ph / 2, 23 * U, 0, TAU); g.fillStyle = '#0f454e'; g.fill(); } icon(i, x + 27 * U, py + ph / 2, .82 * U);
    text(name, x + (pw + 52 * U) / 2, py + ph / 2 + 1, 15.5 * U, on ? '#3a1d12' : '#e2f5f2', 'center', FONT, 900); if (phase === 'play') ui.push({ id: i, x, y: py - 4, w: pw, h: ph + 12 }); });
  g.restore();
  for (const f of fly) { const k = smooth(0, 1, f.t), c = at3(f.x, f.y, -90), s = S * lerp(.85, .2, k), n = f.ns.length; g.save(); g.translate(lerp(c.x, 48, k), lerp(c.y, 92, k) - Math.sin(k * Math.PI) * 40); g.rotate(k * 2.4 + 1.2); g.scale(s, s); drawFlat(f.ns.map((p, i) => ({ ...p, x: (i - n / 2) * GAP, y: 0 }))); g.restore(); }
  if (phase === 'play' && took.length > (fly.length ? 1 : 0)) { round(12, 56, 78, 25, 12.5); g.fillStyle = 'rgba(6,40,50,.78)'; g.fill(); text(`取れた ${took.length}`, 51, 69, 14, '#ffd27a', 'center'); }
  if (e > 0) result(e);
};
const result = e => {
  const h = Math.min(H * .56, 350 * U), y = H - h * e; g.fillStyle = '#fff0d4'; round(0, y, W, h + 60, 28 * U); g.fill();
  const sum = took.reduce((a, t) => a + Math.round(t.len * .068), 0), one = took.length === 1, cw = Math.min(W - 32, 520), X = (W - cw) / 2, wet = took.reduce((a, t) => a + t.ns.reduce((p, n) => p + n.wet, 0), 0) / N;
  text(one ? 'まるごと抜けた' : `${took.length}つに分けて取れた`, W / 2, y + 38 * U, 25 * U, '#3a1d12', 'center', BIG, 400);
  const by = y + 60 * U, bh = h - 60 * U - 142 * U; round(X, by, cw, bh, 16); g.fillStyle = '#12313b'; g.fill();
  const total = took.reduce((a, t) => a + t.len + 34, -14), k = Math.min((cw - 36) / total, bh / 170), pop = .9 + .1 * smooth(1.7, 2.2, endT); g.save(); g.translate(W / 2, by + bh / 2 - 6); g.scale(k * pop, k * pop); g.translate(-total / 2, 0);
  let x = 10; for (const t of took) { drawFlat(t.ns.map((n, i) => { const o = { ...n, x, y: Math.sin(i * .45 + t.ns[0].bump[0]) * 6 }; x += n.step; return o; })); x += 48; } g.restore();
  g.beginPath(); for (let i = 0, q = 0; q < cw - 24; i++, q = i * k * 12.2) { g.moveTo(X + 12 + q, by + bh); g.lineTo(X + 12 + q, by + bh - (i % 10 ? i % 5 ? 5 : 8 : 13)); } stroke(1.5, 'rgba(255,240,212,.55)');
  text(`${sum}mm`, W / 2, by + bh + 27 * U, 27 * U, '#c2561c', 'center', BIG, 400);
  text(!one ? flinches > 1 ? 'やさしくこすると、早くて、まるごと抜ける' : 'くっついた所を残して引くと、そこで割れる' : wet > .35 ? 'ふやかして抜いた。次は乾いたままはがしてみる？' : '乾いたまま抜いた。次はふやかしてみる？', W / 2, by + bh + 56 * U, 13.5 * U, '#6a4433', 'center');
  const bw = Math.min(230 * U, W - 44), yy = by + bh + 78 * U; round(W / 2 - bw / 2, yy, bw, 48 * U, 24 * U); g.fillStyle = '#0f454e'; g.fill(); text('もう一回', W / 2, yy + 25 * U, 16.5 * U, '#fff3df', 'center', FONT, 900); if (e > .9) ui.push({ id: 'again', x: W / 2 - bw / 2 - 4, y: yy - 8, w: bw + 8, h: 64 * U });
};

const draw = () => {
  g.setTransform(DPR, 0, 0, DPR, 0, 0); g.fillStyle = '#3b2430'; g.fillRect(0, 0, W, H); Z = S * zoom; OX = W / 2 + pan.x * S; OY = (H - 104 * U) * .5 + 8 + pan.y * S; const up = phase === 'end' ? smooth(1.2, 1.9, endT) * H * .2 : 0; g.save(); const q = calm ? 0 : shake + (tension > .5 ? (tension - .5) * 3 : 0); g.translate((Math.random() - .5) * q, (Math.random() - .5) * q - up);
  drawEar(); drawHole(); const pieces = []; for (let i = 0; i < N;) { const z = tailOf(i); if (!node[i].gone) pieces.push([i, z]); i = z + 1; }
  drawBits(true); drawGlue(); let f = null; for (const [a, z] of pieces.reverse()) f = drawPlug(a, z, a === headOf()); drawHard(); drawGuide(); if (tool === 1) drawTool(); drawFx(); if (tool !== 1) drawTool(f); g.restore(); drawUI();
};

// ── 進める ───────────────────────────────────────────
let last = 0, acc = 0;
const frame = t => {
  let dt = Math.min(.05, (t - last) / 1000 || 0); last = t; clock += dt; if (hold > 0) { hold -= dt; dt = 0; } else if (slow > 0) { slow -= dt; dt *= .32; }
  if (finger) aim(finger.x, finger.y, finger.up);
  if (dt > 0) { acc += dt; while (acc >= 1 / 120) { acc -= 1 / 120; step(1 / 120); if (hold > 0) { acc = 0; break; } } }
  draw(); requestAnimationFrame(frame);
};

// ── 入力（指は道具の少し下を持つ） ─────────────────────────
const aim = (x, y, up) => { [tip.tx, tip.ty] = grab >= 0 ? [(x - W / 2) / S, (y - up - H / 2) / S] : back(x, y - up, clamp(top(), HEAD, 200)); }; // 引いているあいだは、画面の引きや寄りで力が変わらないようにする
const choose = id => { if (id === 'sound') snd.toggle(); else if (id === 'again') { reset(); snd.pick(); } else if (phase === 'play') { if (grab >= 0) letGo(); if (phase !== 'play') return; tool = id; tip.on = false; snd.pick(); } };
const where = e => { const r = cv.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
cv.addEventListener('pointerdown', e => {
  snd.start(); if (finger) return; const [x, y] = where(e), b = ui.find(b => x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h); if (b) { choose(b.id); return; }
  if (phase !== 'play' || y > H - 104 * U) return; try { cv.setPointerCapture(e.pointerId); } catch {}
  finger = { id: e.pointerId, x, y, up: e.pointerType === 'mouse' ? 0 : 62 }; aim(x, y, finger.up); tip.x = tip.lx = tip.tx; tip.y = tip.ly = tip.ty; tip.on = true; tip.dt = 0;
});
cv.addEventListener('pointermove', e => { if (finger?.id === e.pointerId) [finger.x, finger.y] = where(e); });
const release = e => { snd.start(); if (finger?.id !== e.pointerId) return; finger = null; tip.on = false; if (grab >= 0) letGo(); };
cv.addEventListener('pointerup', release); cv.addEventListener('pointercancel', release);
cv.addEventListener('touchstart', e => e.preventDefault(), { passive: false }); cv.addEventListener('contextmenu', e => e.preventDefault());
addEventListener('keydown', e => { const k = { 1: 0, 2: 1, 3: 2, r: 'again', m: 'sound' }[e.key.toLowerCase()]; if (k !== undefined && !e.metaKey && !e.ctrlKey) { snd.start(); choose(k); } });
addEventListener('resize', fit); document.addEventListener('visibilitychange', () => { last = performance.now(); });
document.fonts?.load?.('400 20px "Mochiy Pop One"', 'ミミホリビクッまるごと抜けたつに分けて取れた0123456789mm').catch(() => {});
document.fonts?.load?.('700 16px "Zen Maru Gothic"', TOOLS.flat().join('') + '取れた頑固な所が外れた滑ったまだ全体くっついている反対の向き残って途中で割れた奥の残りも同じように抜けるここから届かない').catch(() => {}); document.fonts?.load?.('900 16px "Zen Maru Gothic"', '液耳かき吸引もう一回').catch(() => {});
fit(); reset(); Z = S * zoom; if (globalThis.__earTest) globalThis.__earTest({ get node() { return node; }, get link() { return link; }, get sec() { return sec; }, get tool() { return tool; }, get grab() { return grab; }, get ui() { return ui; }, get phase() { return phase; }, get took() { return took; }, get outT() { return outT; }, get popped() { return popped; }, get p() { return p; }, get cork() { return cork; }, get tear() { return tear; }, get force() { return force; }, get hint() { return hint; }, get flinches() { return flinches; }, get fv() { return fv; }, get pain() { return pain; }, get inGap() { return inGap; }, get tip() { return tip; }, get endT() { return endT; }, get zoom() { return zoom; }, get S() { return S; }, get OX() { return OX; }, get OY() { return OY; }, at3, axis, wall, rim, top, reach, stuck, stuckNow, holdSum, clear, block, headAt, soak, soundness, T });
requestAnimationFrame(t => { last = t; frame(t); });
}
