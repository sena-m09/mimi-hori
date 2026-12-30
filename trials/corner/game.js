{
// ミミホリ — 塊を道具3つで抜く試作。レベル3まで
// 上から: 調整用の数字 / 耳と塊の形 / 状態 / 音 / 動き / 絵 / 入力
// ── 調整用の数字（手触りはここで変える） ─────────────────────────
const T = {
  free: 1.4, cork: .75, burst: 620,                                   // くっつきゼロのときのちぎれにくさ、くびれで踏ん張る秒数、抜けた勢い
  // レベル2: 乾いた所は液に弱く、粘る所は液がないと取れない。ぬれ具合は左右べつべつ
  crumbleAt: .32, crumble: .75, dryOff: .02,               // 崩れ始めるぬれ具合、崩れる速さ、乾く速さ
  gooRub: .035, gooTorn: .22, gooB: 1260, gooMelt: .75, soak: 1.2, splash: .3,      // 乾いた粘りをこする効き、粘りの切れにくさ、溶ける速さ、乾いた所への直撃と飛び散り
  pass: .22, cross: .55, flat: .9,                                   // 液が通り道の乾いた所をぬらす量、粘り同士で左右にしみる速さ、塊の割れやすさ
  // レベル3: 皮は塊についたまま滑る。こぶが出っぱりを越えるあいだに、逃がす隙間と引く向きとやわらかさを見る
  drag: 95, stiffK: 700, stiffB: 1.35, softB: 700, slow3: 6,                     // 皮1か所の重さ、塊の硬さ、引く力でのちぎれにくさ、ふやけた所のちぎれる力、滑る速さの抑え
  hold: .5, thin: .12, ease: .85, soften: [.3, .55], snapT: 1.3, mend: .4, // 折れずに耐える曲がり（ふつう、両側を削った所）、向きや液で減る割合、ふやけるぬれ具合、折れるまでの秒数、戻る速さ
  lean: 62, shave: 4, shift: 6,                                      // 引く向きが効く指の横ずれ、皮を削ったときの細り、寄る幅
  mass: .05, linkK: 210, linkKWet: 70, linkB: 1260, linkBWet: 710,   // 塊のつながりの硬さと、ちぎれる力
  cupK: 11, cupCap: 1400, cupCapWet: 830, cupSlip: 1.3,                              // 引く強さ、上限、上限のまま滑るまでの秒数
  weak: 230, strong: 1750, stickK: 85,                               // 壁へのくっつき（普通、頑固）
  scrape: 2.3, scrapeStrong: .8,                                     // ちょうどいい速さでこすったとき、1秒で剥がれる量
  gentle: [25, 90], rough: [520, 950], roughEff: .2,                 // 指の速さ（px/秒）。ここまでは弱い／ここから雑、雑なときの効き
  painFrom: 620, pain: 1.9, dig: 1, digFrom: 32, calmDown: .8,                  // 痛がり始める速さ、たまる早さ、壁に食い込んだとき、引く早さ
  strike: .05, shakeOff: .3,                                         // 勢いよくぶつけたとき、ビクッとしたときに少しだけ剥がれる量
  shut: .7,                                                          // ビクッとしてから、また入れるまでの秒数
  flinchCrack: .15, rubCrack: .9, rubThin: 9,                         // ビクッとしたときの塊の傷み、塊をこすったときの傷みと削れ方
  dissolve: .34, dissolveStrong: .16, seep: .3, drop: .13,           // 液で溶ける速さ、しみ広がる速さ、1滴のぬれ具合
  squeeze: 21, gravity: 300,                                       // くびれの抵抗、重さ
};
const N = 18, GAP = 24, TOP = 300, MOUTH = 250, NECK = 338, END = 722, REACH = 572, BELLY = 8;
const clamp = (v, a, b) => v < a ? a : v > b ? b : v, lerp = (a, b, t) => a + (b - a) * t;
const smooth = (a, b, v) => { v = clamp((v - a) / (b - a), 0, 1); return v * v * (3 - 2 * v); };
const TAU = Math.PI * 2;
const rnd = seed => { let s = seed; return () => (s = (s * 16807) % 2147483647) / 2147483647; };
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;

// ── 耳の穴と塊の形 ───────────────────────────────────────
const BEND = [[330, 195], [446, 238], [578, 150], [722, 184]]; // レベル3の穴の中心。446と578が曲がり角
const cx3 = y => { if (y <= BEND[0][0]) return 195; for (let i = 1; i < BEND.length; i++) if (y <= BEND[i][0]) return lerp(BEND[i - 1][1], BEND[i][1], smooth(BEND[i - 1][0], BEND[i][0], y)); return BEND.at(-1)[1]; };
const cx = y => lv === 3 ? cx3(y) : 195 + 20 * Math.sin((y - 300) / 92) * smooth(262, 360, y);
const HW3 = [[230, 96], [250, 74], [290, 58], [380, 57], [446, 50], [512, 57], [578, 50], [650, 54], [END, 46]];
const HW1 = [[230, 96], [250, 74], [285, 58], [NECK, 42], [385, 54], [440, 66], [500, 68], [560, 62], [620, 54], [680, 47], [END, 44]];
let puff = 0; // 抜けた瞬間に壁がふくらむ量
let sore = 0, clench = 0; // 赤みとしての腫れ、ビクッと縮んだ量
const tight = y => (sore * 3.5 + clench * 9) * smooth(262, 300, y) * (1 - smooth(END - 50, END, y));
const half = y => {
  const HW = lv === 3 ? HW3 : HW1;
  if (y <= HW[0][0]) return HW[0][1]; y = +y; const t = tight(y);
  for (let i = 1; i < HW.length; i++) if (y <= HW[i][0]) return lerp(HW[i - 1][1], HW[i][1], smooth(HW[i - 1][0], HW[i][0], y)) + puff * Math.exp(-(((y - NECK) / 70) ** 2)) - t;
  return HW.at(-1)[1];
};
const LEVELS = [null, null, { tank: 13, // レベル1は下の WIDTH と STICK。side は左右それぞれの、上から見た材質（d: 乾いた所、g: 粘る所）
  width: [42, 41, 40, 46, 54, 61, 63, 62, 64, 65, 61, 57, 51, 45, 37, 28, 19, 11],
  side: ['dddggggdddd'+'ggggggg', 'dddddgggggd'+'dddgggg'],
  stick: [[1, -1], [4, -1], [6, -1], [8, -1], [10, -1, 1], [12, -1], [14, -1], [2, 1], [4, 1, 1], [6, 1], [8, 1], [11, 1], [15, 1]],
}, { // knots は黒いこぶ: 何番目の節の、左右どちらか。左のこぶは左の出っぱり、右のこぶは右の出っぱりに当たる
  tank: 6, width: [34, 40, 42, 44, 46, 47, 48, 48, 48, 48, 47, 47, 46, 46, 45, 44, 40, 28],
  knots: [[8, -1], [13, 1], [15, 1], [16, -1]],
  stick: [[1, -1], [3, -1], [6, -1], [8, -1], [11, -1], [13, -1], [15, -1], [17, -1], [2, 1], [4, 1], [6, 1], [8, 1], [10, 1], [13, 1], [14, 1], [16, 1]],
}];
const CORNER = { '-1': 446, 1: 578 }; // 左の出っぱり、右の出っぱりの高さ
const W2 = (n, side) => n.ws ? n.ws[side < 0 ? 0 : 1] : n.wet, K2 = (n, side) => n.sk ? n.sk[side < 0 ? 0 : 1] : ''; // その側のぬれ具合と材質
let lv = 1, tank = Infinity, knots = [], lean = 0, caught = null, broke = '';
const WIDTH = [36, 41, 39, 45, 53, 60, 63, 64, 64, 62, 59, 55, 50, 44, 35, 25, 16, 9];
const STICK = [[1, -1], [2, 1], [4, -1, 1], [5, 1], [6, -1], [7, 1, 1], [8, -1], [9, 1], [10, -1, 1], [11, 1], [13, -1], [14, 1]];

// ── 状態 ─────────────────────────────────────────────
let node, link, stick, bits, drops, sparks, rings, tool = 1, grab = -1, slipT = 0, tension = 0, cam = 0, shake = 0, slow = 0, hold = 0;
let lit = 0, phase = 'play', endT = 0, took, outT = 0, popped, clock = 0, tip, rod, tornN = 0, usedDrops = 0, hint = '', hintT = 0, glow = 0, fly = [], pulledMax = 0, touched = false;
let pain = 0, clenchT = 9, reds = [], fv = 0, eff = 0, flinches = 0, rubT = 0, goo = [];
const reset = () => {
  pain = sore = clench = fv = eff = flinches = rubT = 0; clenchT = 9; reds = []; goo = [];
  const r = rnd(71);
  const L = LEVELS[lv]; tank = L ? L.tank : Infinity; lean = 0; caught = null; broke = '';
  node = (L?.width ?? WIDTH).map((w, i) => {
    const y = TOP + i * GAP;
    const sk = L?.side && [0, 1].map(k => L.side[k][i] === 'd' ? 'dry' : 'goo'); return { sk, ws: sk && [0, 0], knot: L?.knots?.find(k => k[0] === i)?.[1] ?? 0, kind: sk ? sk.includes('dry') ? 'dry' : 'goo' : '', w0: w, x: cx(y), y, y0: y, vx: 0, vy: 0, w, wet: 0, off: 0, open: [0, 0], gone: false,
      bump: [r(), r(), r(), r()].map(v => v * 2 - 1),
      mark: Array.from({ length: 7 }, () => ({ u: r() * 1.7 - .85, v: r() - .5, r: 2 + r() * 5, a: r() * TAU, k: r() })) };
  });
  link = WIDTH.slice(1).map((_, i) => ({ rest: GAP, base: GAP, bend: 0, str: L ? T.flat : i === 2 ? .86 : i === 10 ? .92 : 1, tired: 0, cut: false, crack: 0, z: r() * 2 - 1 }));
  stick = (L?.stick ?? STICK).map(([i, side, strong]) => ({ i, side, strong: !!strong, goo: K2(node[i], side) === 'goo', hp: 1, seed: r(), load: 0, y0: node[i].y0, dug: false }));
  knots = (L?.knots ?? []).map(([i, side]) => ({ i, side, y: CORNER[side], bend: 0, done: false }));
  if (lv === 3) link.forEach((l, i) => { l.base = l.rest = Math.hypot(node[i + 1].x - node[i].x, GAP); });
  bits = []; drops = []; sparks = []; rings = []; fly = [];
  told = {}; grab = -1; tension = 0; slow = hold = shake = 0; lit = 340; phase = 'play'; endT = 0; took = []; outT = 0; popped = false;
  tip = { x: 195, y: 190, tx: 195, ty: 190, on: false }; rod = { y: 200, side: -1, tr: 0, ly: 190 }; tornN = 0; usedDrops = 0; glow = 0; pulledMax = 0; puff = puffV = cork = 0;
  say('');
};
const reach = () => { if (lv === 3) return 606; const h = lv > 1 ? headOf() : -1; return h > 0 ? Math.max(REACH, Math.min(END - 40, node[h].y + 200)) : REACH; }; // 手前が取れると、奥まで届く
let told = {}, flip = 1;
let puffV = 0, camOut = null, cork = 0;
const live = document.getElementById('live');
const say = (s, t = 3.2) => { hint = s; hintT = s ? t : 0; if (s) live.textContent = s; };
const headOf = () => node.findIndex(n => !n.gone);
const tailOf = i => { while (i < N - 1 && !link[i].cut) i++; return i; };
const frontier = side => { // その側で、上から最初に残っているくっつき
  let best = null; for (const s of stick) if (s.side === side && s.hp > 0 && !node[s.i].gone && (!best || s.i < best.i)) best = s; return best;
};
const widthAt = n => n.w - (lv === 3 ? T.shave : 2.5) * (n.open[0] + n.open[1]);
const dugAt = (i, side) => { let s = null; for (const k of stick) if (k.side === side && (k.i >= i ? !s || s.i < i || k.i < s.i : !s || s.i < k.i)) s = k; return s.dug; }; // レベル3: その節の、その側の皮を耳かきで削ってあるか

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
    creak(p) { const f = lerp(210, 520, p) * (.85 + Math.random() * .3); hit(f * 3, 9, .35 + p * .35, .05, 'bandpass', f * 4.2); tone(f, f * 1.35, .1 + p * .16, .07, 0, 'triangle'); },
    over() { hit(900, 3, .6, .05, 'bandpass', 380); tone(210, 120, .4, .09); },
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
const crumb = (x, y, n, pow, wet = 0) => { for (let i = 0; i < n && bits.length < 140; i++) { const a = Math.random() * TAU, v = pow * (.3 + Math.random()); bits.push({ x: x + Math.cos(a) * 4, y: y + Math.sin(a) * 4, vx: Math.cos(a) * v, vy: Math.sin(a) * v - pow * .4, r: 1.4 + Math.random() * 3.6, a: a, s: (Math.random() - .5) * 12, t: 0, wet, k: Math.random() }); } };
const spark = (x, y, n, pow, c = '#fff3cf') => { for (let i = 0; i < n; i++) { const a = Math.random() * TAU, v = pow * (.3 + Math.random()); sparks.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, t: 0, d: .5 + Math.random() * .7, r: 2 + Math.random() * 4, c }); } };
const edge = (i, side) => { const n = node[i]; return { x: n.x + side * widthAt(n), y: n.y }; };

const freeStick = (s, pulled) => {
  s.hp = 0; const y = node[s.i].y, wy = lv === 3 ? y : node[s.i].y0, w = s.side * half(wy) + cx(wy);
  crumb(w, y, s.strong ? 12 : 5, s.strong ? 130 : 70, node[s.i].wet); node[s.i].vx -= s.side * (s.strong ? 90 : 45);
  if (pulled) snd.snap(12 - stick.filter(k => k.hp > 0).length); else snd.peel(s.strong);
  shake = Math.max(shake, s.strong ? 5 : 2); buzz(s.strong ? 18 : 8);
  if (s.strong) { rings.push({ x: w, y, t: 0, d: .35, r: 34 }); if (!pulled) say('頑固な所が外れた', 1.6); }
};
const flinch = (y, side) => { // 耳がビクッと縮む。塊にもひびが入る
  clenchT = 0; pain = 0; flinches++; sore = Math.min(1, sore + .5); shake = Math.max(shake, 12); buzz([30, 20, 30]); snd.flinch(); reds.push({ y, side, a: 1 });
  const f = frontier(side); if (f) { f.hp -= T.shakeOff * (f.goo && !tornN ? .1 : 1); if (f.hp <= 0) { f.dug = true; freeStick(f, false); } }
  let b = null; for (let i = 0; i < N - 1; i++) if (!link[i].cut && !node[i].gone && (!b || Math.abs(node[i].y - y) < Math.abs(node[b.i].y - y))) b = { i }; if (b) hurt(b.i, T.flinchCrack * (1 - node[b.i].wet * .7));
  say('ビクッとした。やさしくこする', 2.4);
};
const hurt = (i, v) => { const l = link[i], c = l.crack; l.str = Math.max(lv > 1 ? .2 : .42, l.str - v); l.crack = clamp((.95 - l.str) * 5, 0, 3); if (Math.floor(l.crack) > Math.floor(c)) snd.crack(); };
const cut = i => {
  const l = link[i], a = node[i], b = node[i + 1]; l.cut = true; tornN++;
  crumb((a.x + b.x) / 2, (a.y + b.y) / 2, 16, 170, a.wet); snd.tear(a.wet); shake = Math.max(shake, 9); buzz([12, 30, 12]);
  say(lv === 3 ? a.wet > .5 ? 'ちぎれた。続きから抜ける' : '折れた。続きから抜ける' : a.wet > .5 ? 'ちぎれた。残りも同じように抜ける' : '割れた。残りも同じように抜ける', 3);
};
const pop = big => {
  const p = clamp(big, .4, 1), h = node[BELLY]; popped = true; hold = .06; slow = calm ? 0 : .22; for (let i = headOf(); i <= tailOf(headOf()); i++) node[i].vy -= T.burst * p * lerp(1, .6, h.wet); puffV = 330 * p; shake = 15 * p; glow = 1; buzz([28, 20, 45]);
  snd.pop(p, h.wet); crumb(cx(NECK), NECK - 14, 26 * p | 0, 330 * p, h.wet); spark(cx(NECK), NECK - 20, 16 * p | 0, 330 * p);
  rings.push({ x: cx(NECK), y: NECK - 20, t: 0, d: .55, r: 150 * p }, { x: cx(NECK), y: NECK - 20, t: -.07, d: .55, r: 210 * p });
};

// レベル3の曲がり角。こぶが出っぱりを越えるとき、反対側へ逃がせないと塊が曲がり、続けると折れる
const pieceOf = i => { let a = i; while (a > 0 && !link[a - 1].cut) a--; return [a, tailOf(i)]; };
const loaded = k => { const [a, z] = pieceOf(k.i); return !node[k.i].gone && k.i > a && k.i < z; }; // 端にあるこぶは、塊ごと向きを変えて抜けられる
const corner = dt => {
  const want = grab >= 0 ? clamp((tip.tx - cx(node[grab].y)) / T.lean, -1, 1) : 0; lean += (want - lean) * Math.min(1, dt * 12);
  caught = null;
  for (const k of knots) {
    const n = node[k.i], d = n.y - k.y, l = link[k.i < 15 ? k.i : k.i - 1]; if (k.done) continue;
    if (d < -14) { k.done = true; l.bend = 0; if (grab >= 0 && loaded(k)) { snd.over(); spark(n.x + k.side * n.w, n.y, 6, 120, '#ffe9a8'); buzz(14); } continue; }
    let over = 0;
    if (d < 14 && loaded(k)) {
      const [o0, o1] = n.open, room = k.side < 0 ? o1 : o0, both = o0 * o1, soft = smooth(...T.soften, n.wet);
      const S = (1 - T.ease * smooth(.35, .75, -lean * k.side) * room) * (1 - T.ease * soft), C = lerp(T.hold, T.thin, both) * lerp(.55, 1, clamp(l.str / T.flat, 0, 1));
      over = S - C; if (over > 0) { n.stop = true; k.why = both > .5 ? 'thin' : room < .5 ? 'room' : 'lean'; if (grab >= 0 && (!caught || k.bend > caught.bend)) caught = k; k.bend += dt * lerp(.6, 1, S) * smooth(.2, .9, tension) / T.snapT; }
    }
    if (over <= 0 || tension < .2) k.bend = Math.max(0, k.bend - dt * T.mend);
    l.bend = k.bend;
    if (k.bend >= 1) { broke ||= k.why; k.done = true; l.bend = 0; cut(l === link[k.i] ? k.i : k.i - 1); }
  }
};

const step = dt => {
  const head = headOf(), stuck = grab >= 0 && stick.some(s => s.hp > 0 && s.i >= grab && s.i <= tailOf(grab));
  const hard = grab >= 0 && stick.some(s => s.strong && s.hp > 0 && s.i >= grab && s.i <= tailOf(grab)); // 頑固な所がなければ、途中で止まっても必ず抜ける
  const jam = lv !== 3 && grab >= 0 && !popped && (node[BELLY].y < NECK + 62 || !hard && Math.abs(node[grab].vy) < 40); if (jam && tension > .72) cork = Math.min(1, cork + dt / T.cork * lerp(1, 1.5, node[BELLY].wet));
  const grip = popped ? .3 : lerp(2.3, .35, smooth(.5, 1, cork));
  let F = null;
  tension = 0;
  if (grab >= 0) {
    const n = node[grab]; let fx = T.cupK * (tip.tx - n.x) - 1.7 * n.vx, fy = T.cupK * (tip.ty - n.y) - 1.7 * n.vy, m = Math.hypot(fx, fy), cap = lerp(T.cupCap, T.cupCapWet, n.wet);
    if (m > cap) { fx *= cap / m; fy *= cap / m; }
    F = { fx, fy }; tension = clamp(-fy / cap, 0, 1);
    const speed = Math.abs(n.vy);
    slipT = m >= cap && speed < 30 ? slipT + dt : Math.max(0, slipT - dt * 2);
    if (slipT > T.cupSlip) { grab = -1; slipT = 0; tip.on = false; F = null; snd.slip(); say('滑った。くっつきを減らしてから引く', 3); }
  }
  for (const n of node) { n.fx = 0; n.fy = 0; n.stop = false; }
  if (lv === 3) corner(dt);
  if (F) { node[grab].fx += F.fx; node[grab].fy += F.fy; }
  for (let i = 0; i < N - 1; i++) {
    const l = link[i], a = node[i], b = node[i + 1]; if (l.cut || a.gone) continue;
    const dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy) || 1, w = lv > 1 && (a.kind === 'dry' || b.kind === 'dry') ? 0 : (a.wet + b.wet) / 2, k = lv === 3 ? T.stiffK : lerp(T.linkK, T.linkKWet, w);
    const f = k * (d < l.rest ? 1.8 : 1) * (d - l.rest) + 1.4 * ((b.vx - a.vx) * dx + (b.vy - a.vy) * dy) / d, thin = i > 13 ? .75 : 1;
    a.fx += f * dx / d; a.fy += f * dy / d; b.fx -= f * dx / d; b.fy -= f * dy / d;
    const pull = k * (d - l.rest), B = lerp(T.linkB, b.kind === 'goo' ? T.gooB : lv === 3 ? T.softB : T.linkBWet, w) * lerp(l.str, 1, a.kind === 'dry' ? 0 : w) * thin * (stuck ? 1 : T.free) * (lv === 3 ? T.stiffB / thin : 1);
    l.pull = pull / B;
    if (w > .25 && !outT && pull > B * .4) l.rest = Math.min(l.base * lerp(1, lv === 3 ? 1.08 : 1.45, w), l.rest + dt * 55 * w * (pull / B - .4)); // ふやけると伸びる
    l.tired = pull > B ? l.tired + dt * (pull / B - 1) * (lv === 3 ? 3 : 14) : Math.max(0, l.tired - dt * .4);
    if (lv === 3 && l.tired > .3 && !told.soft) { told.soft = 1; say('ふやけた所が、のびてきた', 2.6); }
    if (l.tired > 1 && grab >= 0) { if (lv === 3) broke ||= 'wet'; cut(i); }
  }
  if (grab >= 0) for (let i = grab + 1, z = tailOf(grab); i < z; i++) { // 外に出た部分のしなり
    const n = node[i], a = node[i - 1], b = node[i + 1]; if (n.y > 262) break;
    const k = lerp(90, 26, n.wet), c = lerp(1.2, .5, n.wet), f = k * ((a.x + b.x) / 2 - n.x) + c * ((a.vx + b.vx) / 2 - n.vx), h = k * ((a.y + b.y) / 2 - n.y) + c * ((a.vy + b.vy) / 2 - n.vy);
    n.fx += f; a.fx -= f / 2; b.fx -= f / 2; n.fy += h; a.fy -= h / 2; b.fy -= h / 2;
  }
  for (const s of stick) {
    const n = node[s.i]; if (s.hp <= 0 || n.gone) continue;
    if (lv === 3) { // 皮は壁をこすりながら、塊と一緒に滑る。液では溶けるが、隙間はできない
      const m = T.drag * (.4 + .6 * s.hp) * (1 - .8 * n.wet) / T.stickK; s.y0 = clamp(s.y0, n.y - m, n.y + m); s.load = T.stickK * (n.y - s.y0); n.fy -= s.load;
      s.hp -= dt * smooth(.3, .6, n.wet) * T.dissolve; if (s.hp <= 0 || n.y < MOUTH + 16) freeStick(s, false); continue;
    }
    s.load = T.stickK * (n.y - n.y0); n.fy -= s.load;
    const S = (s.strong || s.goo ? T.strong : T.weak) * (.35 + .65 * s.hp) * (1 - .86 * W2(n, s.side)), r = Math.abs(s.load) / S;
    if (r > .55) s.hp -= dt * 1.5 * (r - .5) * (s.strong || s.goo ? .25 : 1);
    s.hp -= dt * W2(n, s.side) * (s.goo ? T.gooMelt : s.strong ? T.dissolveStrong : T.dissolve);
    if (r > 1 || s.hp <= 0) freeStick(s, r > .4);
  }
  for (let i = 0; i < N; i++) {
    const n = node[i]; if (n.gone) continue;
    const inside = smooth(236, 268, n.y), m = T.mass, held = grab >= 0 && i >= grab && i <= tailOf(grab);
    if (held) n.fy += T.gravity * m * (1 - inside) * (outT ? 2.4 : 1);
    n.vx += n.fx / m * dt; n.vy += n.fy / m * dt; if (n.stop && n.vy < 0) n.vy = 0;
    const sq = Math.max(0, widthAt(n) * lerp(1, .93, n.wet) - half(n.y) - tight(n.y)) * T.squeeze * (1 - .72 * n.wet) * (held ? grip : 2), stop = sq * dt / m;
    n.vy -= Math.sign(n.vy) * Math.min(Math.abs(n.vy), stop);
    const damp = Math.exp(-dt * (held ? lerp(1.6, lerp(lv === 3 && !popped ? T.slow3 : 1.2, lv === 3 ? T.slow3 : 3, n.wet), inside) : 30)); n.vx *= damp * (inside > .5 ? .97 : 1); n.vy *= damp;
    n.x += n.vx * dt; n.y += n.vy * dt;
    if (inside > 0) { const room = Math.max(0, half(n.y) - widthAt(n)), tx = cx(n.y) + clamp(n.off, -room - 2, room + 2); n.x += (tx - n.x) * Math.min(1, dt * 26 * inside); }
    if (n.y > n.y0 + 3) { n.y = n.y0 + 3; n.vy = Math.min(0, n.vy); }
  }
  // 腹がくびれを越えた瞬間
  const b = node[BELLY], clear = lv === 3 ? grab >= 0 && node[grab].y < MOUTH - 20 && knots.every(k => k.done || !loaded(k)) : !b.gone && b.y < NECK - 8;
  if (!popped && clear) { const a = head, z = tailOf(head); pop(.45 + (z - a + 1) / N * .62); }
};

const slowStep = dt => { // 60Hz で足りるもの
  const head = headOf();
  for (const side of [-1, 1]) { const f = frontier(side), k = side < 0 ? 0 : 1; for (let i = 0; i < N; i++) { const n = node[i]; n.open[k] += (((lv === 3 ? dugAt(i, side) : !f || i < f.i) ? 1 : 0) - n.open[k]) * Math.min(1, dt * 9); } }
  for (const n of node) n.off = (n.open[0] - n.open[1]) * 5;
  if (lv === 3 && !told.melt && knots.some(k => !node[k.i].gone && node[k.i].wet > .42)) { told.melt = 1; say('黒いこぶが、ふやけてやわらかくなった', 3); }
  if (lv === 3) { // 引いた向きに隙間があれば、塊がそちらへ寄る。こぶが当たると、そこがしなる
    for (const n of node) n.off = (n.open[0] - n.open[1]) * T.shave * (1 - Math.abs(lean)) + (lean < 0 ? n.open[0] : n.open[1]) * lean * (T.shave + T.shift);
    for (const k of knots) if (k.bend > 0) for (const [o, a] of [[-2, -.5], [-1, .3], [0, 1], [1, .3], [2, -.5]]) if (node[k.i + o]) node[k.i + o].off -= k.side * a * k.bend * 9;
    if (caught && tension > .2) {
      const b = caught.bend; if (Math.random() < dt * lerp(5, 17, b)) { snd.creak(b); buzz(4 + b * 14 | 0); shake = Math.max(shake, b * 5); if (b > .5) crumb(node[caught.i].x + caught.side * 40, node[caught.i].y, 1, 60); }
      if (b > .5 ? !told.creak : !told.knot && hintT <= 0) { told[b > .5 ? 'creak' : 'knot'] = 1; say(b > .5 ? 'ミシミシいっている。いま離せば折れない' : '黒いこぶが、出っぱりに引っかかった', 3); }
    }
  }
  if (lv === 2) for (let i = 0; i < N; i++) { // 粘る所どうしは、下へも左右へもしみる。乾いた所へは広がらない
    const n = node[i], m = node[i + 1]; for (const k of [0, 1]) { if (n.sk[k] === 'dry') { n.ws[k] = Math.max(0, n.ws[k] - T.dryOff * dt); continue; } if (m && !link[i].cut && m.sk[k] === 'goo') { const f = (n.ws[k] - m.ws[k]) * T.seep * 2.4 * dt; n.ws[k] -= f * .6; m.ws[k] += f; } }
    if (n.sk[0] === 'goo' && n.sk[1] === 'goo') { const f = (n.ws[0] - n.ws[1]) * T.cross * dt; n.ws[0] -= f; n.ws[1] += f; }
    n.ws = n.ws.map(v => clamp(v, 0, 1)); n.wet = (n.ws[0] + n.ws[1]) / 2;
  } else if (lv < 2) for (let i = N - 2; i >= 0; i--) if (!link[i].cut) { const f = (node[i].wet - node[i + 1].wet) * T.seep * dt; if (f > 0) { node[i].wet -= f * .35; node[i + 1].wet += f; } }
  for (const n of node) { n.wet = clamp(n.wet, 0, 1); if (!n.gone && n.wet > .15 && n.y > 240 && Math.random() < dt * n.wet * 1.6) { sparks.push({ x: n.x + (Math.random() * 2 - 1) * n.w * .9, y: n.y, vx: 0, vy: -26, t: 0, d: .6, r: 1.5 + Math.random() * 2.5, bub: 1 }); if (Math.random() < .5) snd.fizz(); } }
  // 道具
  const want = { x: tip.tx, y: tip.ty }, hy = head < 0 ? END - 14 : node[head].y - 16, inX = Math.abs(want.x - cx(MOUTH)) < 110;
  let scr = 0;
  if (lv === 2 && head >= 0) for (let i = head; i < N; i++) for (const k of [0, 1]) { // 乾いた所は、ぬれると崩れる
    const n = node[i], v = n.ws[k] - T.crumbleAt; if (n.gone || n.sk[k] !== 'dry' || v <= 0) continue; const l = i < N - 1 && !link[i].cut ? i : i - 1; if (l >= 0 && !link[l].cut) hurt(l, dt * T.crumble * (.3 + v)); n.w = Math.max(n.w0 * .82, n.w - dt * 4 * v);
    if (Math.random() < dt * 7) { crumb(n.x + (k ? 1 : -1) * n.w * .8, n.y, 2, 45); if (Math.random() < .6) snd.horo(); } if (hintT <= 0 && !told.wet) { told.wet = 1; say('乾いた所が、液で崩れてきた', 2.6); }
  }
  for (const k of goo) k.t += dt; goo = goo.filter(k => k.t < .3);
  // 指の速さを「力」の代わりに使う
  clenchT += dt; clench = clenchT < .08 ? clenchT / .08 : 1 - smooth(.4, .85, clenchT); sore = Math.max(0, sore - dt * .14); reds = reds.filter(k => (k.a -= dt * .16) > 0);
  const raw = tip.on ? Math.abs(tip.ty - rod.ly) / dt : 0; rod.ly = tip.ty; fv += (Math.min(raw, 2400) - fv) * Math.min(1, dt * 9); let hurting = false; eff = 0;
  if (tool === 1) {
    const far = reach();
    const f0 = frontier(rod.side), gate = Math.max(lv === 3 ? MOUTH - 14 : -1e9, f0 ? Math.min(hy, node[f0.i].y - 54) : hy); // ここより下は、壁と塊の隙間
    const deep = want.y > gate && head >= 0 && (lv === 3 || node[head].y > MOUTH - 10); let ty = Math.min(want.y, END - 14);
    const side = want.x < cx(clamp(want.y, 250, END)) ? -1 : 1;
    if (side === rod.side || rod.y <= gate + 6 || !tip.on) rod.over = false; else if (deep && Math.abs(want.x - cx(clamp(want.y, 250, END))) > (lv === 3 ? 40 : 26)) rod.over = true; // 反対側へは、いったん上まで戻って入り直す
    if (rod.over) ty = gate - 2; else if (rod.y <= gate + 6) rod.side = side;
    const f = frontier(rod.side); let lim = Infinity;
    if (deep || rod.y > gate) { lim = Math.min(far, f ? node[f.i].y - 9 : far); if (f && head > f.i) lim = END; }
    if (clenchT < T.shut) lim = Math.min(lim, gate - 14); // 縮んでいるあいだは入れない
    const over = ty - lim; ty = Math.min(ty, lim); rod.y += clamp(ty - rod.y, -6000 * dt, 6000 * dt);
    const inn = tip.on && deep && rod.y > gate + 6 && clenchT >= T.shut, hw = half(rod.y), dist = (want.x - cx(rod.y)) * rod.side, onWax = inn && dist < hw * (lv === 3 ? .15 : .42), intoWall = inn ? clamp((dist - hw - T.digFrom - (lv === 3 ? 18 : 0)) / 24, 0, 1) : 0; // 曲がった穴では、指のずれを大目に見る
    const quick = clamp((fv - T.painFrom) / 400, 0, 1.6);
    if (inn && !onWax && (quick > 0 || intoWall > 0)) { hurting = true; pain += dt * (quick * T.pain + intoWall * T.dig * smooth(10, 60, fv)); }
    if (inn) rod.tr += fv * dt;
    if (onWax && fv > 40) { // 塊そのものをこすると、削れて崩れやすくなる
      let j = head; for (let i = head; i <= tailOf(head); i++) if (Math.abs(node[i].y - rod.y) < Math.abs(node[j].y - rod.y)) j = i;
      const k = clamp(fv / 260, .3, 1.6), n = node[j]; n.w = Math.max(n.w0 * .66, n.w - dt * T.rubThin * k); if (j < N - 1 && !link[j].cut) hurt(j, dt * T.rubCrack * k); rubT += dt * k; for (const e of [frontier(-1), frontier(1)]) if (e && node[e.i].y < far && Math.abs(node[e.i].y - rod.y) < 60) { e.hp -= dt * k * (e.goo && !tornN ? .03 : e.strong ? .12 : .3); if (e.hp <= 0) { e.dug = true; freeStick(e, false); } } // 削れながら、少しずつは緩む
      if (rod.tr > 13) { rod.tr = 0; crumb(tip.x, tip.y, 3, 70, n.wet); snd.poro(); } if (rubT > .5 && hintT <= 0) { rubT = -2; say('塊が崩れていく。壁との境目をこする', 2.4); }
    } else if (inn && f && lim - rod.y < 44) {
      const s = f, n = node[s.i], sw = W2(n, s.side), wx = cx(n.y) + s.side * (half(n.y) - 5); touched = true;
      eff = smooth(...T.gentle, fv) * lerp(1, T.roughEff, smooth(...T.rough, fv)) * (1 - intoWall * .7) * (1 - sore * .3);
      const tacky = s.goo ? 1 - smooth(.15, .5, sw) : 0; // 粘りは、ふやけるまでこすってもほとんど取れない
      s.hp -= dt * eff * (s.strong ? T.scrapeStrong : T.scrape) * (1 + sw * 1.4) * lerp(1, tornN ? T.gooTorn : T.gooRub, tacky); // 割れたあとは、残りもこすって取れる
      if (!rod.near && fv > T.rough[0]) { if (!s.goo) s.hp -= T.strike; pain += .08; snd.zari(); } rod.near = true;
      const good = eff > .6 && tacky < .5; scr = good ? .35 : clamp(fv / 900, 0, 1);
      if (rod.tr > (good ? 17 : 26)) { rod.tr = 0; if (good) { snd.kari((s.strong ? .72 : K2(n, s.side) === 'dry' ? 1.25 : 1) * (1 + (1 - s.hp) * .55)); spark(wx, n.y - 6, 2, 95, '#ffe9a8'); crumb(wx, n.y - 6, 1, 50, n.wet); n.vx -= s.side * 26; } else if (tacky >= .5) { snd.necha(); n.vx -= s.side * 60; if (Math.random() < .6) goo.push({ x0: wx, y0: n.y, t: 0 }); if (hintT <= 0 && !told.goo) { told.goo = 1; say('ねばって、こすっても取れない', 3); } } else if (fv > T.rough[0]) { snd.zari(); shake = Math.max(shake, 2.5); } }
      if (s.hp <= 0) { s.dug = true; freeStick(s, false); }
    } else if (inn && fv > T.rough[0] && rod.tr > 26) { rod.tr = 0; snd.zari(); }
    if (!f || lim - rod.y >= 44 || !inn) rod.near = false;
    if (tip.on && deep && clenchT >= T.shut && over > 40 && hintT <= 0 && (!f || node[f.i].y > far)) say('ここから奥は届かない。吸引で引いてみる', 3);
    if (pain >= 1) flinch(rod.y, rod.side);
    const inC = smooth(236, 262, rod.y), lane = onWax ? Math.max(dist, hw * .1) : hw - 6 + intoWall * 15, gx = rod.y > gate + 4 && head >= 0 ? cx(rod.y) + rod.side * lane : cx(rod.y) + clamp(want.x - cx(rod.y), -hw + 9, hw - 9);
    tip.x += (lerp(want.x, gx, inC) - tip.x) * Math.min(1, dt * 30); tip.y = rod.y;
  } else if (grab < 0) {
    const ty = inX && head >= 0 && node[head].y > 200 ? Math.min(want.y, hy) : Math.min(want.y, END - 14), inC = smooth(236, 262, ty), hw = half(ty) - 14;
    tip.x += (lerp(want.x, cx(ty) + clamp(want.x - cx(ty), -hw, hw), inC) - tip.x) * Math.min(1, dt * 34); tip.y += (ty - tip.y) * Math.min(1, dt * 34);
  } else { tip.x = node[grab].x; tip.y = node[grab].y - 16; }
  if (!hurting) pain = Math.max(0, pain - dt * T.calmDown);
  snd.loop('scrape', tool === 1 ? scr * .3 : 0, eff > .6 ? 2700 : 800);
  if (tool === 0 && tip.on && phase === 'play' && tank <= 0 && hintT <= 0) say('液を使い切った。あとはこすって、引いて取る', 3);
  if (tool === 0 && tip.on && phase === 'play' && tank > 0) { tip.dt = (tip.dt ?? 0) - dt; if (tip.dt <= 0) { tip.dt = .2; drops.push({ x: tip.x, y: tip.y + 8, vy: 40, run: 0 }); usedDrops++; tank--; } }
  if (tool === 2 && tip.on && grab < 0 && head >= 0 && phase === 'play' && Math.hypot(tip.x - node[head].x, tip.y - node[head].y + 16) < 34) { grab = head; slipT = 0; cork = 0; popped = lv !== 3 && (tailOf(head) < BELLY || head > BELLY || node[BELLY].y < NECK); if (lv === 3 && !told.lean) { told.lean = 1; say('左右にずらすと、引く向きが変わる', 3.4); } snd.grip(); spark(node[head].x, node[head].y - 10, 5, 60); buzz(8); }
  snd.loop('suck', tool === 2 && tip.on && phase === 'play' ? .16 + tension * .12 : 0, 380 + tension * 620);
  const sp = grab >= 0 ? Math.abs(node[grab].vy) : 0; snd.loop('slide', clamp(sp / 500, 0, 1) * .75, 420 + sp * 1.3);
  if (tension > .3 && sp < 140 && Math.random() < dt * 34 * tension) { snd.tick(.25 + tension * .5); }
  // しずく
  for (const d of drops) {
    if (!d.run) {
      d.vy += 1100 * dt; d.y += d.vy * dt; const inn = Math.abs(d.x - cx(Math.max(d.y, 250))) < half(d.y) - 2;
      if (d.y > 236 && !inn) { if (Math.abs(d.x - cx(250)) < 105) d.x += Math.sign(cx(d.y) - d.x) * 3; else { d.dead = 1; spark(d.x, 238, 3, 40, '#a9ecff'); } }
      if (d.y > END - 12) { d.dead = 1; spark(d.x, END - 12, 3, 40, '#a9ecff'); }
      if (head >= 0 && inn && (lv === 3 ? d.y > Math.max(node[head].y - 14, MOUTH - 4) : d.y > node[head].y - 14 && node[head].y > 236)) { const l = frontier(-1), r = frontier(1); d.run = l && (!r || l.i < r.i - 1) ? 1 : r && (!l || r.i < l.i - 1) ? -1 : Math.random() < .5 ? -1 : 1; if (d.run > 0 && !r && l) d.run = -1; if (lv > 1) { const o = d.x - (lv === 3 ? cx(d.y) : node[head].x); d.run = Math.abs(o) < 4 ? (flip = -flip) : Math.sign(o); d.at = head; } snd.drop(); if (lv < 2) node[head].wet += T.drop * .35; }
    } else {
      const f = frontier(d.run), goal = f && !node[f.i].gone ? node[f.i].y - 6 : node[tailOf(head < 0 ? 0 : head)].y; d.y += 330 * dt; if (lv === 2) while (d.at < N && node[d.at].y < Math.min(d.y, goal)) { const n = node[d.at++], k = d.run < 0 ? 0 : 1; if (!n.gone && n.sk[k] === 'dry') n.ws[k] += T.drop * T.pass; } d.x = cx(d.y) + d.run * (half(d.y) - 4);
      if (d.y >= goal || head < 0) { d.dead = 1; if (head >= 0) { const at = f ? f.i : tailOf(head); for (const [o, a] of [[-2, .25], [-1, .55], [0, 1], [1, .7], [2, .4], [3, .2]]) { const n = node[at + o]; if (!n || n.gone) continue; if (lv !== 2) n.wet += T.drop * a; else { const k = d.run < 0 ? 0 : 1; if (n.sk[k] === 'goo') n.ws[k] += T.drop * a; else if (o >= 0) n.ws[k] += T.drop * a * (o ? T.splash * (node[at].sk[k] === 'goo' ? .5 : 1) : T.soak); } } } }
    }
  }
  drops = drops.filter(d => !d.dead);
  // 取り出し
  if (grab >= 0) {
    const z = tailOf(grab); let low = -1e9; for (let i = grab; i <= z; i++) low = Math.max(low, node[i].y + 6);
    pulledMax = Math.max(pulledMax, TOP - node[grab].y);
    if (low < MOUTH - 14) { if (!outT) { outT = .001; snd.out(); const n = node[z]; spark(n.x, n.y, 14, 190); rings.push({ x: cx(MOUTH), y: MOUTH, t: 0, d: .5, r: 90 }); if (headOfRest(z) < 0) { snd.shine(); say(tornN ? 'ぜんぶ取れた' : 'まるごと抜けた', 9); } else say('抜けた。まだ奥に残っている', 3); }
      outT += dt; if (outT > 3.4) letGo(); }
  }
  // 粉、光、輪
  for (const b of bits) { b.t += dt; b.vy += 620 * dt; b.x += b.vx * dt; b.y += b.vy * dt; b.a += b.s * dt; b.vx *= .985;
    if (b.y > 236) { const h = half(b.y) - 3, c = cx(b.y); if (Math.abs(b.x - c) > h) { if (b.y < 262 && Math.abs(b.x - c) > h + 24) { b.y = 236; b.vy *= -.25; b.vx *= .6; b.s *= .5; } else { b.x = c + Math.sign(b.x - c) * h; b.vx *= -.3; } } if (b.y > END - 2 - b.k * 12) { b.y = END - 2 - b.k * 12; b.vy *= -.2; b.vx *= .7; b.s = 0; } }
    if (tool === 2 && tip.on && grab < 0) { const dx = tip.x - b.x, dy = tip.y - b.y, d = Math.hypot(dx, dy); if (d < 80) { b.vx += dx / d * 3600 * dt; b.vy += dy / d * 3600 * dt; if (d < 14) { b.t = 99; snd.tick(1.5); } } } }
  bits = bits.filter(b => b.t < 5);
  for (const s of sparks) { s.t += dt; s.x += s.vx * dt; s.y += s.vy * dt; s.vx *= .95; if (!s.bub) s.vy = s.vy * .95 + 60 * dt; } sparks = sparks.filter(s => s.t < s.d);
  for (const r of rings) r.t += dt; rings = rings.filter(r => r.t < r.d);
  for (const f of fly) f.t += dt * 1.9;
  if (fly.some(f => f.t >= 1)) { snd.set(); fly = fly.filter(f => f.t < 1); }
  puffV += ((lv !== 3 && grab >= 0 && !popped && node[BELLY].y < NECK + 62 ? tension * 5 : 0) * 420 - puff * 420 - puffV * 9) * dt; puff += puffV * dt; shake *= Math.exp(-dt * 9); glow *= Math.exp(-dt * 1.6); hintT -= dt;
  // カメラと明かり
  let ct = 0; if (grab >= 0) ct = outT ? (camOut ??= cam - 30) : Math.min(0, node[grab].y - 250); else if (head >= 0) ct = Math.min(0, node[head].y - 180);
  const want2 = phase === 'play' ? ct : 64; cam += (want2 - cam) * Math.min(1, dt * (grab >= 0 ? 7 : 4)); 
  const deepest = head < 0 ? END + 60 : node[head].y > MOUTH ? Math.max(frontier(-1) ? node[frontier(-1).i].y0 : reach(), frontier(1) ? node[frontier(1).i].y0 : reach()) + (lv > 1 ? 74 : 44) : END;
  if (lv === 3) lit = 640; else lit += (Math.min(deepest, head < 0 ? END + 80 : 640) - lit) * Math.min(1, dt * 3);
  if (phase === 'end') endT += dt;
};
const headOfRest = z => { for (let i = z + 1; i < N; i++) if (!node[i].gone) return i; return -1; };
const letGo = () => {
  if (grab < 0) return; const a = grab, z = tailOf(a); grab = -1; tip.on = false;
  camOut = null; if (!outT) return; outT = 0;
  let len = 0; for (let i = a; i < z; i++) len += link[i].rest; const ns = [];
  for (let i = a; i <= z; i++) { ns.push({ ...node[i], step: i < z ? link[i].rest : 0, link: link[i] }); node[i].gone = true; }
  took.push({ ns, len: len + 14 }); fly.push({ ns, t: 0 });
  if (headOf() < 0) { phase = 'end'; endT = 0; }
};

// ── 絵 ──────────────────────────────────────────────
const cv = document.getElementById('c'), g = cv.getContext('2d');
let W = 390, H = 844, S = 1, OX = 0, U = 1, DPR = 1;
const fit = () => {
  W = cv.clientWidth || innerWidth; H = cv.clientHeight || innerHeight; DPR = Math.min(2, devicePixelRatio || 1);
  cv.width = W * DPR; cv.height = H * DPR; U = clamp(Math.min(W / 390, H / 760), .86, 1.25); S = Math.min(W / 390, (H - 112 * U) / 738); OX = W / 2 - 195 * S;
};
const hex = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
const mix = (a, b, t) => { const p = hex(a), q = hex(b); return `rgb(${p.map((v, i) => Math.round(lerp(v, q[i], t)))})`; };
const FONT = '"Zen Maru Gothic","Hiragino Maru Gothic ProN","Hiragino Sans",sans-serif', BIG = '"Mochiy Pop One","Hiragino Maru Gothic ProN","Hiragino Sans",sans-serif';
const text = (t, x, y, px, c, align = 'left', f = FONT, w = 700) => { g.font = `${w} ${px}px ${f}`; g.textAlign = align; g.textBaseline = 'middle'; g.fillStyle = c; g.fillText(t, x, y); };
const round = (x, y, w, h, r) => { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); };
const curve = (pts, move = true) => { if (move) g.moveTo(pts[0].x, pts[0].y); for (let i = 1; i < pts.length - 1; i++) { const p = pts[i], q = pts[i + 1]; g.quadraticCurveTo(p.x, p.y, (p.x + q.x) / 2, (p.y + q.y) / 2); } const e = pts.at(-1); g.lineTo(e.x, e.y); };
const loopPath = pts => { const n = pts.length, m = i => ({ x: (pts[i % n].x + pts[(i + 1) % n].x) / 2, y: (pts[i % n].y + pts[(i + 1) % n].y) / 2 }); g.beginPath(); const a = m(0); g.moveTo(a.x, a.y); for (let i = 1; i <= n; i++) { const p = pts[i % n], q = m(i); g.quadraticCurveTo(p.x, p.y, q.x, q.y); } g.closePath(); };

const cavity = () => {
  const l = [], r = []; for (let y = 214; y <= END; y += 12) { const h = half(y) + (y < 236 ? (236 - y) * 1.6 : 0); l.push({ x: cx(y) - h, y }); r.push({ x: cx(y) + h, y }); }
  const c = cx(END), h = half(END); return [...l, { x: c - h * .8, y: END + 14 }, { x: c - h * .3, y: END + 22 }, { x: c + h * .3, y: END + 22 }, { x: c + h * .8, y: END + 14 }, ...r.reverse()];
};
const ground = () => {
g.beginPath(); g.moveTo(-1400, 1500); g.lineTo(-1400, 330); g.bezierCurveTo(-700, 290, -260, 236, -60, 226); g.bezierCurveTo(-6, 224, 40, 196, 84, 206); g.bezierCurveTo(118, 216, 136, 236, 166, 280); g.lineTo(184, 340);
  g.lineTo(204, 340); g.lineTo(224, 280); g.bezierCurveTo(250, 236, 272, 212, 306, 200); g.bezierCurveTo(340, 190, 380, 214, 440, 222); g.bezierCurveTo(660, 236, 1100, 290, 1800, 330); g.lineTo(1800, 1500); g.closePath();
};
const HAIR = [[236, -1, 26, -.5], [246, -1, 20, -.2], [262, -1, 22, .1], [240, 1, 24, -.6], [254, 1, 20, -.1], [272, 1, 16, .2]];

const drawEar = () => {
  // 寝る前の部屋。ぼかしは重ねた光だけで作る
  const wall = g.createLinearGradient(0, -760, 0, 240); wall.addColorStop(0, '#16222f'); wall.addColorStop(.55, '#22384a'); wall.addColorStop(1, '#2d4a58'); g.fillStyle = wall; g.fillRect(-1400, -2200, 3200, 2600);
  const soft = (x, y, w, h, c, a) => { if (cam > -20) return; for (let k = 0; k < 14; k++) { const p = 30 - k * 4, ww = w + p * 2, hh = h + p * 2; if (ww < 2 || hh < 2) break; round(x - p, y - p, ww, hh, Math.min(ww / 2, hh / 2, 30 + p * .5)); g.fillStyle = `rgba(${c},${a / 11})`; g.fill(); } };
  soft(-60, -590, 128, 250, '120,160,190', .3); soft(-6, -590, 5, 250, '22,34,47', .7); soft(-60, -470, 128, 5, '22,34,47', .7); soft(-250, -620, 150, 330, '84,72,104', .5); // 夜の窓とカーテン
  const lamp = (x, y, R, a) => { const q = g.createRadialGradient(x, y, 4, x, y, R); q.addColorStop(0, `rgba(255,206,138,${a})`); q.addColorStop(.35, `rgba(246,164,92,${a * .42})`); q.addColorStop(1, 'rgba(246,164,92,0)'); g.fillStyle = q; g.fillRect(x - R, y - R, R * 2, R * 2); };
  lamp(372, -300, 330, .55); soft(338, -330, 74, 58, '255,222,170', .62); soft(369, -262, 9, 130, '58,44,52', .6); soft(286, -128, 260, 40, '58,44,52', .6); // 枕元の明かり
  // 髪。頭の丸みが耳の向こうに見える
  g.beginPath(); g.moveTo(-1400, 420); g.lineTo(-1400, 200); g.bezierCurveTo(-700, 180, -330, 60, -150, 24); g.bezierCurveTo(40, -16, 330, -20, 520, 50); g.bezierCurveTo(760, 130, 1000, 190, 1800, 200); g.lineTo(1800, 420); g.closePath(); g.fillStyle = '#3b2430'; g.fill();
  g.save(); g.clip(); g.lineCap = 'round'; for (let i = 0; i < 26; i++) { const x = -330 + i * 40, k = (i * 7) % 5; g.beginPath(); g.moveTo(x + 60, -40); g.bezierCurveTo(x - 10 - k * 4, 50, x - 56, 130, x - 120 + k * 8, 300); g.lineWidth = 5 + k * 3; g.strokeStyle = i % 3 ? 'rgba(98,62,70,.5)' : 'rgba(150,98,92,.42)'; g.stroke(); } g.restore();
  // 耳介の奥半分。左が耳たぶ、右が耳の上
  const shell = (d, c) => { g.beginPath(); g.moveTo(-6 + d, 330); g.bezierCurveTo(-26 + d, 236 - d * .3, -14 + d, 142 + d * .5, 46 + d * .7, 124 + d * .75); g.bezierCurveTo(84 + d * .4, 112 + d * .9, 96, 72 + d, 176, 62 + d); g.bezierCurveTo(292 - d * .4, 48 + d, 400 - d, 92 + d * .8, 404 - d, 206); g.lineTo(404 - d, 330); g.closePath(); g.fillStyle = c; g.fill(); };
  const hot = clamp(sore * .5 + clench * .3, 0, 1), skin = (c) => mix(c, '#f0524c', hot * .5);
  shell(-4, '#8c3b45'); shell(0, skin('#f39a83')); shell(11, skin('#ffbf9f')); shell(26, skin('#dd7468')); shell(46, skin('#c65f5b'));
  g.lineCap = 'round'; g.lineJoin = 'round'; // 内側のひだ（対耳輪）と、くぼみ
  const fold = (w, c) => { g.beginPath(); g.moveTo(66, 214); g.bezierCurveTo(74, 150, 128, 122, 196, 120); g.bezierCurveTo(254, 118, 286, 112, 326, 128); g.moveTo(262, 118); g.bezierCurveTo(300, 124, 330, 146, 346, 178); g.lineWidth = w; g.strokeStyle = c; g.stroke(); };
  fold(30, skin('#ea8875')); fold(13, skin('#ffb696'));
  const bowl = g.createRadialGradient(195, 236, 10, 195, 214, 124); bowl.addColorStop(0, '#6a2443'); bowl.addColorStop(.6, '#8f3b4c'); bowl.addColorStop(1, skin('#b9545a')); g.beginPath(); g.moveTo(70, 330); g.bezierCurveTo(66, 190, 122, 142, 200, 140); g.bezierCurveTo(280, 138, 326, 180, 330, 330); g.closePath(); g.fillStyle = bowl; g.fill();
  g.beginPath(); g.moveTo(352, 232); g.bezierCurveTo(330, 196, 296, 190, 262, 202); g.lineWidth = 17; g.strokeStyle = skin('#ee917c'); g.stroke(); // 耳輪の付け根
  if (glow > .02) { const q = g.createRadialGradient(195, 230, 10, 195, 200, 190); q.addColorStop(0, `rgba(255,232,180,${glow * .5})`); q.addColorStop(1, 'rgba(255,232,180,0)'); g.fillStyle = q; g.fillRect(0, 10, 390, 260); }
  // 肉の断面
  g.save(); ground(); const flesh = g.createLinearGradient(0, 180, 0, 900); flesh.addColorStop(0, '#ee7f70'); flesh.addColorStop(1, '#b8434f'); g.fillStyle = flesh; g.fill(); g.clip();
  const pts = cavity(); g.lineJoin = 'round'; ground(); for (const [w, c] of [[52, 'rgba(255,178,144,.4)'], [20, mix('#ffd3b6', '#ff6a55', clamp(sore * .6, 0, 1))]]) { g.lineWidth = w; g.strokeStyle = c; g.stroke(); }
  for (const [w, c] of [[250, 'rgba(255,150,120,.16)'], [170, 'rgba(255,164,130,.24)'], [104, 'rgba(255,178,144,.38)'], [56, mix('#fbb495', '#f0705f', sore * .8)], [24, mix('#ffd3b6', '#ff6a55', clamp(sore * .75 + pain * .25, 0, 1))]]) { loopPath(pts); g.lineWidth = w; g.strokeStyle = c; g.stroke(); }
  const blush = (y, side, a, r) => { const x = cx(y) + side * (half(y) + 6), q = g.createRadialGradient(x, y, 3, x, y, r); q.addColorStop(0, `rgba(226,18,36,${a})`); q.addColorStop(.45, `rgba(232,34,44,${a * .55})`); q.addColorStop(1, 'rgba(232,34,44,0)'); g.fillStyle = q; g.fillRect(x - r, y - r, r * 2, r * 2); };
  for (const k of reds) blush(k.y, k.side, k.a * .8, 82); if (pain > .02) blush(rod.y, rod.side, clamp(pain * 1.1, 0, 1), 34 + pain * 52);
  if (caught) blush(caught.y, caught.side, .35 + caught.bend * .65, 44 + caught.bend * 40);
  g.fillStyle = 'rgba(120,28,52,.22)'; for (const [x, y, r] of [[34, 330, 5], [62, 470, 7], [20, 560, 4], [348, 400, 6], [326, 540, 4], [370, 630, 7], [52, 680, 5], [-60, 420, 8], [450, 500, 9], [-120, 600, 6], [520, 380, 6]]) { g.beginPath(); g.ellipse(x, y, r * 1.5, r, .3, 0, TAU); g.fill(); }
  g.restore();
  // 穴の中
  const hole = g.createLinearGradient(0, 214, 0, END); hole.addColorStop(0, 'rgba(110,38,66,0)'); hole.addColorStop(.09, '#7b2d4b'); hole.addColorStop(.45, '#5b1f3f'); hole.addColorStop(1, '#4a1838'); loopPath(pts); g.fillStyle = hole; g.fill();
  g.save(); loopPath(pts); g.clip();
  for (const d of [-1, 1]) { const q = []; for (let y = 246; y <= END + 10; y += 12) q.push({ x: cx(y) + d * half(y), y }); g.lineWidth = 13; g.strokeStyle = 'rgba(255,146,122,.2)'; g.lineCap = 'butt'; g.beginPath(); curve(q); g.stroke(); }
  // 鼓膜
  const e = clamp((lit - 640) / 120, 0, 1), c = cx(END), dr = g.createRadialGradient(c - 12, END - 2, 2, c, END + 8, 54); dr.addColorStop(0, '#ffffff'); dr.addColorStop(.45, '#f6d9d2'); dr.addColorStop(1, '#b98394');
  g.beginPath(); g.ellipse(c, END + 12, half(END) + 6, 20, 0, 0, TAU); g.fillStyle = dr; g.globalAlpha = .4 + .6 * e; g.fill(); g.globalAlpha = 1;
  g.restore();
  g.lineCap = 'round'; for (const [y, d, len, k] of HAIR) { const x = cx(y) + d * (half(y) + 2), w = Math.sin(clock * 1.3 + y) * 2 + puff * .8 + (Math.random() - .5) * pain * 5, up = clamp(pain * .6 + clench, 0, 1) * 20; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x - d * len * .5, y - 8 + k * 10 - up * .4, x - d * len + w, y - 14 + k * 26 - up); g.lineWidth = 1.8; g.strokeStyle = '#8b3547'; g.stroke(); }
};

const WET = ['#dd9a36', '#c96f12'], LITE = ['#f7d489', '#f7a93a'], DARK = ['#a8641c', '#7d3407'];
const SKIN = { // 手前は白っぽくて粉をふき、奥は赤茶でてらてら
  '': [WET, LITE, DARK, ['#6b3410', '#5a2206']],
  dry: [['#ecd38f', '#b9a271'], ['#fff3c9', '#d8c79a'], ['#bd9450', '#7f6a45'], ['#8a6126', '#5c4a2c']],
  goo: [['#a13d15', '#dc8a24'], ['#e0752f', '#ffc458'], ['#5c1a08', '#9c4a0c'], ['#3f0f05', '#6b2c08']],
};
const drawWax = (ns, links) => { // ns: 上から下への節、links[i]: i と i+1 の間
  const n = ns.length; if (!n) return; const L = [], R = [], C = [];
  const tan = i => { const a = ns[Math.max(0, i - 1)], b = ns[Math.min(n - 1, i + 1)], d = Math.hypot(b.x - a.x, b.y - a.y) || 1; return n < 2 ? [0, 1] : [(b.x - a.x) / d, (b.y - a.y) / d]; };
  const wide = i => { const p = ns[i], st = links[i] && !links[i].cut ? links[i].rest / links[i].base : 1; return Math.min(widthAt(p), p.lay ? 99 : half(p.y) + 1 - clench * 6) / Math.sqrt(Math.max(1, st)); };
  for (let i = 0; i < n; i++) {
    const p = ns[i], [tx, ty] = tan(i), w = wide(i), J = sd => { const k = K2(p, sd); return k === 'goo' ? 1.2 : k ? lerp(5.4, 3, W2(p, sd)) : lerp(3.6, 1.2, p.wet); }, nx = -ty, ny = tx; C.push({ x: p.x, y: p.y, nx, ny, tx, ty, w });
    const put = (arr, k, sgn, along, ww) => arr.push({ x: p.x + nx * sgn * ww + tx * along + p.bump[k] * J(-sgn), y: p.y + ny * sgn * ww + ty * along + p.bump[(k + 1) % 4] * J(-sgn) });
    const w2 = i < n - 1 ? (w + wide(i + 1)) / 2 : w * .8, neck = links[i]?.pull > .35 && i < n - 1 ? lerp(1, .84, clamp((links[i].pull - .35) / .65, 0, 1)) : 1;
    put(L, 0, 1, 0, w); put(R, 1, -1, 0, w); if (i < n - 1) { put(L, 2, 1, GAP / 2, w2 * neck); put(R, 3, -1, GAP / 2, w2 * neck); }
  }
  const a = C[0], z = C.at(-1), capA = Math.min(12, a.w * .4), capZ = Math.min(13, z.w * .9);
  const top = [{ x: a.x - a.nx * a.w * .55 - a.tx * capA, y: a.y - a.ny * a.w * .55 - a.ty * capA }, { x: a.x + a.nx * a.w * .1 - a.tx * capA * 1.5, y: a.y + a.ny * a.w * .1 - a.ty * capA * 1.5 }, { x: a.x + a.nx * a.w * .62 - a.tx * capA * .8, y: a.y + a.ny * a.w * .62 - a.ty * capA * .8 }];
  const bot = [{ x: z.x + z.nx * z.w * .55 + z.tx * capZ, y: z.y + z.ny * z.w * .55 + z.ty * capZ }, { x: z.x - z.nx * z.w * .5 + z.tx * capZ * .8, y: z.y - z.ny * z.w * .5 + z.ty * capZ * .8 }];
  const out = [...top, ...L, ...bot, ...R.reverse()];
  const grad = (P, sd = -1) => { const gr = g.createLinearGradient(a.x, a.y, z.x + .01, z.y + .01); C.forEach((_, i) => { const c = SKIN[K2(ns[i], sd)][P], h = mix(c[0], c[1], W2(ns[i], sd)), t = n > 1 ? i / (n - 1) : 0, e = n > 1 ? .36 / (n - 1) : 0; if (ns[i].sk) { gr.addColorStop(clamp(t - e, 0, 1), h); gr.addColorStop(clamp(t + e, 0, 1), h); } else gr.addColorStop(t, h); }); return gr; };
  g.lineJoin = 'round'; loopPath(out); g.lineWidth = 6; g.strokeStyle = grad(3); g.stroke(); g.fillStyle = grad(0); g.fill();
  g.save(); loopPath(out); g.clip();
  const strip = (u0, u1, col, al) => { g.beginPath(); const A = C.map(c => ({ x: c.x + c.nx * c.w * u0, y: c.y + c.ny * c.w * u0 })), B = C.map(c => ({ x: c.x + c.nx * c.w * u1, y: c.y + c.ny * c.w * u1 })).reverse(); const e = 20; A.unshift({ x: A[0].x - a.tx * e, y: A[0].y - a.ty * e }); A.push({ x: A.at(-1).x + z.tx * e, y: A.at(-1).y + z.ty * e }); B.unshift({ x: B[0].x + z.tx * e, y: B[0].y + z.ty * e }); B.push({ x: B.at(-1).x - a.tx * e, y: B.at(-1).y - a.ty * e }); curve(A); g.lineTo(B[0].x, B[0].y); curve(B, false); g.closePath(); g.globalAlpha = al; g.fillStyle = col; g.fill(); g.globalAlpha = 1; };
if (ns[0].sk) { // 右半分は右側の材質で塗る。境目は少し波打つ
    g.beginPath(); C.forEach((c, i) => { const u = ns[i].bump[1] * .16 - .02, q = i ? 'lineTo' : 'moveTo'; if (!i) g.moveTo(c.x + c.nx * c.w * u - a.tx * 24, c.y + c.ny * c.w * u - a.ty * 24); g.lineTo(c.x + c.nx * c.w * u, c.y + c.ny * c.w * u); }); g.lineTo(z.x + z.tx * 24, z.y + z.ty * 24); [...C].reverse().forEach((c, i) => { if (!i) g.lineTo(c.x - c.nx * c.w * 1.5 + c.tx * 24, c.y - c.ny * c.w * 1.5 + c.ty * 24); g.lineTo(c.x - c.nx * c.w * 1.5, c.y - c.ny * c.w * 1.5); }); g.lineTo(a.x - a.nx * a.w * 1.5 - a.tx * 24, a.y - a.ny * a.w * 1.5 - a.ty * 24); g.closePath(); g.fillStyle = grad(0, 1); g.fill();
    strip(-.5, -1.4, grad(2, 1), .42); strip(.32, .8, grad(1), .5);
  } else { strip(-.3, -1.4, grad(2), .38); strip(-.68, -1.4, grad(2), .5); strip(.28, .8, grad(1), .5); }
  // 層のすじ
  for (const [u, al] of [[-.48, .4], [-.08, .28], [.5, .3]]) { g.beginPath(); const Q = C.map((c, i) => { const v = u + ns[i].bump[1] * .1; return { x: c.x + c.nx * c.w * v, y: c.y + c.ny * c.w * v }; }); if (Q.length > 1) curve(Q); g.lineWidth = 2; g.globalAlpha = al; g.strokeStyle = '#8a4a12'; g.stroke(); g.globalAlpha = 1; }
  // かさぶた状のかけら、ぬれると艶
  ns.forEach((p, i) => { const c = C[i]; for (const m of p.mark) { const sd = m.u > 0 ? -1 : 1, kind = K2(p, sd), dry = kind === 'goo' ? .12 : 1 - W2(p, sd) * (kind ? .4 : 1); if (kind === 'goo' && m.k > .5) continue;
    const x = c.x + c.nx * c.w * m.u + c.tx * GAP * m.v, y = c.y + c.ny * c.w * m.u + c.ty * GAP * m.v, r = m.r * (.6 + c.w / 90);
    g.save(); g.translate(x, y); g.rotate(m.a); g.beginPath(); g.moveTo(-r, -r * .3); g.lineTo(-r * .2, -r * .8); g.lineTo(r, -r * .2); g.lineTo(r * .5, r * .7); g.lineTo(-r * .6, r * .6); g.closePath();
    g.globalAlpha = .75 * dry + .1; g.fillStyle = kind === 'dry' ? m.k > .35 ? '#fffbe6' : '#a98246' : m.k > .42 ? '#fbe0a2' : '#a4621d'; if (kind === 'dry') g.scale(1.35, 1.1); g.fill(); g.restore(); g.globalAlpha = 1;
  }
    for (const [v, sd] of p.sk ? [[.6, -1], [-.34, 1]] : [[.6, -1]]) { const kind = K2(p, sd), wv = W2(p, sd), shine = kind === 'goo' ? .62 + wv * .38 : kind ? 0 : wv; if (!(shine > .1 && i < n - 1 && (p.bump[2] > -.55 || kind))) continue; const d = C[i + 1], w = lerp(2.5, 6.5, clamp(c.w / 60, 0, 1)); g.globalAlpha = shine * .8; g.lineCap = 'round'; g.lineWidth = w; g.strokeStyle = '#fff1c8'; g.beginPath(); g.moveTo(c.x + c.nx * c.w * v, c.y + c.ny * c.w * v); g.lineTo(lerp(c.x + c.nx * c.w * v, d.x + d.nx * d.w * v, .98), lerp(c.y + c.ny * c.w * v, d.y + d.ny * d.w * v, .98)); g.stroke(); g.globalAlpha = 1; } });
  // ひび
  for (let i = 0; i < n - 1; i++) { const l = links[i]; if (!l || l.cut) continue; const k = Math.max(l.crack / 3, l.tired, l.bend); if (k <= 0) continue; const c = C[i], d = C[i + 1], mx = (c.x + d.x) / 2, my = (c.y + d.y) / 2, w = (c.w + d.w) / 2; g.beginPath(); for (let q = 0; q <= 6; q++) { const u = -1 + q / 6 * 2 * clamp(.35 + k * .7, 0, 1), o = (q % 2 ? 5 : -4) * (1 + l.z * .4); const X = mx + c.nx * w * u + c.tx * o, Y = my + c.ny * w * u + c.ty * o; q ? g.lineTo(X, Y) : g.moveTo(X, Y); } g.lineWidth = 2 + k * 2; g.strokeStyle = '#5a2608'; g.stroke(); }
  g.restore();
  ns.forEach((p, i) => { if (!p.knot) return; const c = C[i], q = p.knot < 0 ? 1 : -1, soft = smooth(...T.soften, p.wet), x = c.x + c.nx * q * (c.w - 5), y = c.y + c.ny * q * (c.w - 5); // 黒いこぶ。ふやけると飴色になる
    g.save(); g.translate(x, y); g.beginPath(); for (let k = 0; k < 9; k++) { const a = k / 9 * TAU, r = 14 * (1 + (k * 5 % 9 / 9 - .45) * .22 * (1 - soft)); g[k ? 'lineTo' : 'moveTo'](Math.cos(a) * r * .92, Math.sin(a) * r); } g.closePath(); g.lineJoin = 'round'; g.lineWidth = 5; g.strokeStyle = mix('#160807', '#7a3a0c', soft); g.stroke(); g.fillStyle = mix('#3b211b', '#c9741c', soft); g.fill();
    g.fillStyle = mix('#6d4a3e', '#f2b04a', soft); g.beginPath(); g.moveTo(-8, -3); g.lineTo(-2, -9); g.lineTo(5, -7); g.lineTo(-1, -2); g.closePath(); g.fill(); g.restore(); });
};

const drawStick = strong => { // 壁とのくっつき。黒い塊が頑固な所
  for (const s of stick) {
    const n = node[s.i]; if (s.hp <= 0 || n.gone || (s.strong || s.goo) !== strong) continue; const e = edge(s.i, s.side), wy = lv === 3 ? s.y0 : n.y0, wx = cx(wy) + s.side * (half(wy) + 3), h = (s.strong ? 21 : s.goo ? 17 : 11) * (.45 + .55 * s.hp), ex = e.x - s.side * (s.strong ? 13 : 9), st = clamp(Math.abs(n.y - wy) / 10, 0, 1);
    const col = s.goo ? mix('#7d210a', '#d98a2a', W2(n, s.side)) : s.strong ? mix('#3d1a0c', '#6b2c08', n.wet) : mix('#8d5019', '#a5530e', n.wet);
    g.beginPath(); g.moveTo(wx, wy - h); g.quadraticCurveTo((wx + ex) / 2, wy - h * .35 * (1 - st) + (e.y - wy) * .4, ex, e.y - h * .7); g.quadraticCurveTo(ex - s.side * h * .5, e.y, ex, e.y + h * .7); g.quadraticCurveTo((wx + ex) / 2, wy + h * .35 * (1 - st) + (e.y - wy) * .4, wx, wy + h); g.closePath(); g.fillStyle = col; g.fill();
    if (s.goo) { g.lineCap = 'round'; g.lineWidth = 3; g.strokeStyle = 'rgba(255,190,130,.75)'; g.beginPath(); g.moveTo(lerp(wx, ex, .25), lerp(wy, e.y, .25) - h * .45); g.lineTo(lerp(wx, ex, .75), lerp(wy, e.y, .75) - h * .3); g.stroke(); }
    if (s.strong) { g.fillStyle = '#7a3a18'; for (let i = 0; i < 6; i++) { const a = i * 1.1 + s.seed * 6, r = (3 + i % 3 * 1.4) * (.5 + s.hp * .5); g.beginPath(); g.arc(lerp(wx, ex, .5) + Math.cos(a) * 8, lerp(wy, e.y, .5) + Math.sin(a) * h * .6, r, 0, TAU); g.fill(); } g.fillStyle = 'rgba(255,205,150,.5)'; g.beginPath(); g.arc(lerp(wx, ex, .5) - 3, lerp(wy, e.y, .5) - h * .4, 2.4, 0, TAU); g.fill(); }
  }
};
const drawDark = () => { // 奥は暗くて見えない
  const pts = cavity(); g.save(); loopPath(pts); g.clip(); const y = lit, d = g.createLinearGradient(0, y - 70, 0, y + 70); d.addColorStop(0, 'rgba(24,6,24,0)'); const see = lv === 3 ? .4 : lv > 1 ? .72 : 1; d.addColorStop(.55, `rgba(24,6,24,${.74 * see})`); d.addColorStop(1, `rgba(24,6,24,${.95 * see})`); // レベル2と3は、先を読めるように透かす
   g.fillStyle = d; g.fillRect(0, y - 70, 390, 900);
  if (glow > .02) { const q = g.createLinearGradient(0, 240, 0, 760); q.addColorStop(0, 'rgba(255,226,160,0)'); q.addColorStop(.2, `rgba(255,226,160,${glow * .2})`); q.addColorStop(1, 'rgba(255,226,160,0)'); g.fillStyle = q; g.fillRect(0, 230, 390, 540); } g.restore();
};

const stem = (x, y) => { // 道具の柄。穴の口を通って上へ
  if (lv === 3 && y > MOUTH + 40) { const o = x - cx(y), P = [{ x, y }]; for (let q = y - 36; q > MOUTH + 14; q -= 36) P.push({ x: cx(q) + o * lerp(.95, .75, clamp((y - q) / 200, 0, 1)), y: q }); const m = cx(MOUTH) + o * .5; return [...P, { x: m, y: MOUTH }, { x: m + 26, y: MOUTH - 260 }, { x: m + 70, y: MOUTH - 900 }]; }
  const mx = clamp(lerp(x, 195, .35), cx(MOUTH) - 46, cx(MOUTH) + 46); return y > MOUTH ? [{ x, y }, { x: lerp(x, cx(y - 50), .75), y: Math.max(y - 60, MOUTH + 6) }, { x: mx, y: MOUTH }, { x: mx + 26, y: MOUTH - 260 }, { x: mx + 70, y: MOUTH - 900 }] : [{ x, y }, { x: x + 10, y: y - 100 }, { x: x + 34, y: y - 300 }, { x: x + 90, y: y - 900 }];
};
const drawTool = () => {
  if (phase === 'end') return; const { x, y } = tip, P = stem(x, y); g.lineCap = 'round'; g.lineJoin = 'round'; const line = (w, c, o = 0) => { g.beginPath(); curve(P.map(p => ({ x: p.x + o, y: p.y }))); g.lineWidth = w; g.strokeStyle = c; g.stroke(); };
  if (tool === 1) {
    const d = y > (node[Math.max(0, headOf())].y - 16) ? rod.side : -1; line(9, '#7a4a1c'); line(6, '#e9bf74'); line(2, '#fbe5b4', -1);
    g.save(); g.translate(x, y); g.beginPath(); g.moveTo(-3, -16); g.quadraticCurveTo(-3, -2, d * 5, 5); g.quadraticCurveTo(d * 11, 7, d * 8, 0); g.quadraticCurveTo(4, -4, 4, -16); g.closePath(); g.lineWidth = 3; g.strokeStyle = '#7a4a1c'; g.stroke(); g.fillStyle = '#f3cd85'; g.fill(); g.restore();
  } else if (tool === 0) {
    line(20, 'rgba(8,50,64,.55)'); line(15, 'rgba(205,240,247,.45)'); if (tank > 0) line(9, 'rgba(76,190,224,.85)'); line(3, 'rgba(255,255,255,.75)', -5);
    g.beginPath(); g.moveTo(x - 7, y - 14); g.lineTo(x - 2.5, y + 5); g.lineTo(x + 2.5, y + 5); g.lineTo(x + 7, y - 14); g.closePath(); g.fillStyle = '#d6f3f8'; g.fill(); g.lineWidth = 1.5; g.strokeStyle = '#2b7f95'; g.stroke();
    if (tip.on && tank > 0) { g.beginPath(); g.arc(x, y + 9, 2 + 3 * (1 - (tip.dt ?? 0) / .2), 0, TAU); g.fillStyle = '#7fdcf5'; g.fill(); }
  } else {
    if (grab >= 0) { P[0] = { x, y }; const k = tension * 5; P[1].x += Math.sin(clock * 60) * k * .4; }
    line(17, '#083642'); line(12, '#36b5b0'); line(3, '#a9f0e6', -3); const w = grab >= 0 ? 23 + tension * 3 : 18, h = grab >= 0 ? 15 - tension * 4 : 17;
    g.beginPath(); g.moveTo(x - 7, y - h - 5); g.quadraticCurveTo(x - 9, y - 6, x - w, y + 6); g.quadraticCurveTo(x, y + 13, x + w, y + 6); g.quadraticCurveTo(x + 9, y - 6, x + 7, y - h - 5); g.closePath(); g.lineWidth = 4; g.strokeStyle = '#083642'; g.stroke(); g.fillStyle = '#ff8a5c'; g.fill(); g.beginPath(); g.moveTo(x - w * .6, y + 2); g.quadraticCurveTo(x - 6, y - 5, x - 4, y - h); g.lineWidth = 3; g.strokeStyle = '#ffd0b0'; g.stroke();
    if (tip.on && grab < 0) for (let i = 0; i < 3; i++) { const t = (clock * 1.8 + i / 3) % 1; g.beginPath(); g.ellipse(x, y + 10 + (1 - t) * 24, 10 + (1 - t) * 14, 4, 0, 0, TAU); g.lineWidth = 2; g.strokeStyle = `rgba(190,250,240,${t * .7})`; g.stroke(); }
  }
};
const drawLean = () => { // レベル3: いま引いている向き
  if (lv !== 3 || grab < 0 || outT) return; const { x, y } = tip; g.lineCap = 'round'; g.lineJoin = 'round';
  for (const d of [-1, 1]) { const on = smooth(.2, .75, lean * d), X = x + d * (50 + on * 10); for (const [w, c] of [[11, `rgba(60,16,30,${.35 + on * .5})`], [6, `rgba(255,243,223,${.38 + on * .62})`]]) { g.beginPath(); g.moveTo(X - d * 6, y - 11); g.lineTo(X + d * 5, y); g.lineTo(X - d * 6, y + 11); g.lineWidth = w; g.strokeStyle = c; g.stroke(); } }
};
const drawGuide = () => { // 最初の一手だけ、触る場所を示す
  if (phase !== 'play' || grab >= 0) return; let p = null; const h = headOf(); if (h < 0) return;
  if (tool === 1 && !touched) { const a = frontier(-1), b = frontier(1), s = a && (!b || a.i < b.i) ? a : b; if (s) p = { x: cx(node[s.i].y) + s.side * (half(node[s.i].y) - 6), y: node[s.i].y }; } else if (tool !== 1 && !tip.on) p = { x: node[h].x, y: node[h].y - 14 };
  if (!p || tip.on) return; const t = (clock * .8) % 1; g.beginPath(); g.arc(p.x, p.y, 10 + t * 24, 0, TAU); g.lineWidth = 4 * (1 - t); g.strokeStyle = `rgba(255,248,220,${1 - t})`; g.stroke();
};
const drawFx = () => {
  for (const b of bits) { g.save(); g.translate(b.x, b.y); g.rotate(b.a); g.globalAlpha = clamp((5 - b.t) * 1.2, 0, 1); g.fillStyle = b.wet > .4 ? '#d57f1c' : b.k > .5 ? '#f3cf86' : '#c98a35'; g.beginPath(); g.moveTo(-b.r, -b.r * .5); g.lineTo(b.r * .3, -b.r); g.lineTo(b.r, b.r * .2); g.lineTo(-b.r * .2, b.r); g.closePath(); g.fill(); g.restore(); }
  for (const d of drops) { const l = d.run ? 9 : 6; g.beginPath(); g.moveTo(d.x, d.y - l - 5); g.quadraticCurveTo(d.x + 7, d.y + 2, d.x, d.y + 5); g.quadraticCurveTo(d.x - 7, d.y + 2, d.x, d.y - l - 5); g.fillStyle = '#8ee3fa'; g.fill(); }
  for (const s of sparks) { const k = 1 - s.t / s.d; g.beginPath(); if (s.bub) { g.arc(s.x, s.y, s.r * (1.3 - k * .3), 0, TAU); g.lineWidth = 1.4; g.strokeStyle = `rgba(214,246,255,${k})`; g.stroke(); } else { const r = s.r * k * 1.6; g.moveTo(s.x, s.y - r); g.quadraticCurveTo(s.x, s.y, s.x + r, s.y); g.quadraticCurveTo(s.x, s.y, s.x, s.y + r); g.quadraticCurveTo(s.x, s.y, s.x - r, s.y); g.quadraticCurveTo(s.x, s.y, s.x, s.y - r); g.fillStyle = s.c; g.fill(); } }
  if (clenchT < .75) { const k = Math.min(1, clenchT / .1), a = 1 - smooth(.5, .75, clenchT); g.save(); g.globalAlpha = a; g.translate(rod.side < 0 ? 86 : 312, 168 - clenchT * 14); g.rotate(rod.side * .14); g.scale(.6 + k * .45, .6 + k * .45); g.font = `400 34px ${BIG}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round'; g.lineWidth = 9; g.strokeStyle = '#7d1026'; g.strokeText('ビクッ', 0, 0); g.fillStyle = '#fff3df'; g.fillText('ビクッ', 0, 0); g.restore(); }
  if (caught && caught.bend > .04) { const b = caught.bend, j = calm ? 0 : b * 3; g.save(); g.globalAlpha = clamp(b * 5, 0, 1); g.translate(cx(caught.y) + caught.side * 104 + (Math.random() - .5) * j, caught.y - 6 + (Math.random() - .5) * j); g.rotate(caught.side * -.1); g.scale(.65 + b * .45, .65 + b * .45); g.font = `400 26px ${BIG}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round'; g.lineWidth = 8; g.strokeStyle = '#7d1026'; g.strokeText('ミシミシ', 0, 0); g.fillStyle = mix('#fff3df', '#ffc23c', b); g.fillText('ミシミシ', 0, 0); g.restore(); }
  for (const r of rings) { if (r.t < 0) continue; const k = r.t / r.d; g.beginPath(); g.arc(r.x, r.y, r.r * (1 - (1 - k) ** 3), 0, TAU); g.lineWidth = 12 * (1 - k); g.strokeStyle = `rgba(255,243,207,${(1 - k) * .8})`; g.stroke(); }
};

let ui = [];
const TOOLS = [['液', '押しているあいだ垂れる。隙間があるほど奥へ届く'], ['耳かき', '壁との境目をやさしくこする。黒い所は頑固'], ['吸引', '頭にくっつけて、そのまま上へ引き抜く']];
const icon = (k, x, y, u) => { g.save(); g.translate(x, y); g.scale(u, u); g.lineCap = 'round'; g.lineJoin = 'round';
  if (k === 0) { g.rotate(.5); g.fillStyle = '#ff8a5c'; round(-7, -21, 14, 13, 6); g.fill(); g.fillStyle = '#d6f3f8'; round(-5, -9, 10, 21, 3); g.fill(); g.fillStyle = '#3cb6da'; g.fillRect(-5, 0, 10, 11); g.beginPath(); g.moveTo(-4, 12); g.lineTo(0, 20); g.lineTo(4, 12); g.fillStyle = '#d6f3f8'; g.fill(); }
  if (k === 1) { g.rotate(.6); g.lineWidth = 5; g.strokeStyle = '#f3cd85'; g.beginPath(); g.moveTo(0, -10); g.lineTo(0, 14); g.quadraticCurveTo(0, 20, 6, 19); g.stroke(); g.fillStyle = '#fffaf0'; for (const [a, b, r] of [[0, -15, 8], [-5, -12, 5], [5, -12, 5], [0, -20, 5]]) { g.beginPath(); g.arc(a, b, r, 0, TAU); g.fill(); } }
  if (k === 2) { g.lineWidth = 7; g.strokeStyle = '#36b5b0'; g.beginPath(); g.moveTo(11, -20); g.quadraticCurveTo(0, -18, 0, -4); g.stroke(); g.beginPath(); g.moveTo(-5, -5); g.quadraticCurveTo(-5, 6, -16, 14); g.quadraticCurveTo(0, 20, 16, 14); g.quadraticCurveTo(5, 6, 5, -5); g.closePath(); g.fillStyle = '#ff8a5c'; g.fill(); }
  g.restore(); };
const drawUI = () => {
  ui = []; const hh = 104 * U, y0 = H - hh, bw = Math.min(W, 460 * U), x0 = (W - bw) / 2, e = phase === 'end' ? smooth(1.1, 1.7, endT) : 0;
  g.font = `400 ${17 * Math.min(1.1, U)}px ${BIG}`; g.textAlign = 'left'; g.textBaseline = 'middle'; g.lineJoin = 'round'; g.lineWidth = 6; g.strokeStyle = 'rgba(34,20,30,.72)'; g.strokeText('ミミホリ', 16, 31);
  text('ミミホリ', 16, 31, 17 * Math.min(1.1, U), '#fff3df', 'left', BIG, 400);
  [1, 2, 3].forEach(k => { const x = 32 + (k - 1) * 46, on = lv === k; g.beginPath(); g.arc(x, 70, 17, 0, TAU); g.fillStyle = on ? '#fff0d4' : 'rgba(6,40,50,.72)'; g.fill(); text(String(k), x, 71, 16, on ? '#3a1d12' : '#fff3df', 'center', FONT, 900); ui.push({ id: 'lv' + k, x: x - 23, y: 47, w: 46, h: 46 }); });
  const btn = (x, id, draw) => { g.beginPath(); g.arc(x, 31, 21, 0, TAU); g.fillStyle = 'rgba(6,40,50,.72)'; g.fill(); g.strokeStyle = '#fff3df'; g.lineWidth = 2.4; g.lineCap = 'round'; g.lineJoin = 'round'; draw(x, 31); ui.push({ id, x: x - 24, y: 7, w: 48, h: 48 }); };
  btn(W - 34, 'sound', (x, y) => { g.beginPath(); g.moveTo(x - 9, y - 3); g.lineTo(x - 5, y - 3); g.lineTo(x, y - 8); g.lineTo(x, y + 8); g.lineTo(x - 5, y + 3); g.lineTo(x - 9, y + 3); g.closePath(); g.stroke(); g.beginPath(); if (snd.on) { g.arc(x + 2, y, 5, -.9, .9); g.moveTo(x + 7.5, y - 7); g.arc(x + 2, y, 9.5, -.9, .9); } else { g.moveTo(x + 4, y - 4); g.lineTo(x + 11, y + 4); g.moveTo(x + 11, y - 4); g.lineTo(x + 4, y + 4); } g.stroke(); });
  btn(W - 84, 'again', (x, y) => { g.beginPath(); g.arc(x, y, 8, -1, 3.9); g.stroke(); g.beginPath(); g.moveTo(x + 4.5, y - 13); g.lineTo(x + 5, y - 6.5); g.lineTo(x - 2, y - 6); g.stroke(); });
  // 道具の台
  g.save(); g.translate(0, e * (hh + 60)); g.fillStyle = '#0a333d'; g.fillRect(0, y0, W, hh + 80); g.fillStyle = '#1b6a70'; g.fillRect(0, y0, W, 3);
  const m = 8 * U, pw = (bw - m * 4) / 3, py = y0 + 34 * U, ph = 62 * U; text(hintT > 0 ? hint : lv === 3 ? ['垂らした側を伝い、最初の皮でしみる。残りは少ない', 'こすった側に隙間ができる。両側だと細くなる', '左右にずらすと、隙間のある側へ塊が寄る'][tool] : tool === 0 && lv > 1 ? '垂らした側へ流れる。残りは少ない' : TOOLS[tool][1], W / 2, y0 + 19 * U, 13.5 * U, hintT > 0 ? '#ffd27a' : '#d3efec', 'center');
  TOOLS.forEach(([name], i) => { const x = x0 + m + i * (pw + m), on = tool === i; round(x, py + (on ? 0 : 3), pw, ph - (on ? 0 : 3), 16 * U); g.fillStyle = on ? '#fff0d4' : '#15525b'; g.fill(); if (on) { g.lineWidth = 3; g.strokeStyle = '#ffb23e'; g.stroke(); }
    if (on) { g.beginPath(); g.arc(x + 27 * U, py + ph / 2, 23 * U, 0, TAU); g.fillStyle = '#0f454e'; g.fill(); } icon(i, x + 27 * U, py + ph / 2, .82 * U); const gauge = i === 0 && lv > 1; if (gauge) { const gx = x + 54 * U, gw = pw - 66 * U, gy = py + ph - 19 * U; const full = LEVELS[lv].tank, q = gw / full; for (let k = 0; k < full; k++) { round(gx + k * q, gy, q - 1.6, 9 * U, 1.4); g.fillStyle = k < tank ? '#35b4da' : on ? '#d8c3a0' : '#0a333d'; g.fill(); } }
    text(name, x + (pw + 52 * U) / 2, py + ph / 2 + 1 - (gauge ? 9 * U : 0), 15.5 * U, on ? '#3a1d12' : '#e2f5f2', 'center', FONT, 900); if (phase === 'play') ui.push({ id: i, x, y: py - 4, w: pw, h: ph + 12 }); });
  g.restore();
  // 取れたものの置き場
  for (const f of fly) { const k = smooth(0, 1, f.t), c = f.ns[f.ns.length >> 1]; g.save(); g.translate(lerp(c.x * S + OX, 44, k), lerp((c.y - cam) * S, 132, k) - Math.sin(k * Math.PI) * 40); g.scale(S * lerp(1, .2, k), S * lerp(1, .2, k)); g.rotate(k * 1.2); g.translate(-c.x, -c.y); drawWax(f.ns.map(n => ({ ...n, lay: 1 })), f.ns.map(n => n.link)); g.restore(); }
  if (phase === 'play' && took.length > (fly.length ? 1 : 0)) { round(12, 94, 78, 25, 12.5); g.fillStyle = 'rgba(6,40,50,.78)'; g.fill(); text(`取れた ${took.length}`, 51, 107, 14, '#ffd27a', 'center'); }
  if (e > 0) result(e);
};
const result = e => {
  const h = Math.min(H * .6, 370 * U), y = H - h * e; g.fillStyle = '#fff0d4'; round(0, y, W, h + 60, 28 * U); g.fill();
  const mm = took.map(t => Math.round(t.len * .068)), sum = mm.reduce((a, b) => a + b, 0), one = took.length === 1, cw = Math.min(W - 32, 520), X = (W - cw) / 2, wet = took.reduce((a, t) => a + t.ns.reduce((p, n) => p + n.wet, 0), 0) / N;
  text(one ? 'まるごと抜けた' : `${took.length}つに分けて取れた`, W / 2, y + 40 * U, 25 * U, '#3a1d12', 'center', BIG, 400);
  const by = y + 62 * U, bh = h - 62 * U - 142 * U; round(X, by, cw, bh, 16); g.fillStyle = '#12313b'; g.fill();
  const total = took.reduce((a, t) => a + t.len + 26, -10), k = Math.min((cw - 36) / total, bh / 150), pop = .9 + .1 * smooth(1.5, 2, endT); g.save(); g.translate(W / 2, by + bh / 2 - 8); g.scale(k * pop, k * pop); g.translate(-total / 2, 0);
  let x = 8; for (const t of took) { const ns = t.ns.map((n, i) => { const o = { ...n, lay: 1, x, y: Math.sin(i * .45 + t.ns[0].bump[0]) * 6 }; x += n.step; return o; }); g.fillStyle = 'rgba(0,0,0,.25)'; drawWax(ns, t.ns.map(n => ({ ...n.link, pull: 0 }))); x += 40; } g.restore();
  g.strokeStyle = 'rgba(255,240,212,.55)'; g.lineWidth = 1.5; g.beginPath(); for (let i = 0, q = 0; q < cw - 24; i++, q = i * k * 14.7) { g.moveTo(X + 12 + q, by + bh); g.lineTo(X + 12 + q, by + bh - (i % 10 ? i % 5 ? 5 : 8 : 13)); } g.stroke();
  text(`${sum}mm`, W / 2, by + bh + 27 * U, 27 * U, '#c2561c', 'center', BIG, 400);
const soggy = lv === 2 && took.some(t => t.ns.some(n => [0, 1].some(k => n.sk[k] === 'dry' && n.ws[k] > T.crumbleAt - .08)));
  text(!one ? flinches > 1 ? 'やさしくこすると、早くて、まるごと抜ける' : lv === 3 ? { thin: '両側を削って、細くなった所で折れた', room: 'こぶを逃がす隙間がなくて、折れた', lean: '隙間はあったのに、引く向きが合わなくて折れた', wet: 'ふやけた所が、引く力に負けてちぎれた' }[broke] ?? '' : soggy ? '乾いた所がぬれて、そこから割れた' : lv > 1 ? 'ねばる所が残っていて、そこで割れた' : '頑固な所を先に外すと、もっと長く抜ける' : lv === 3 ? 'こぶを全部かわして、折らずに抜いた' : lv > 1 ? '乾いた所を守って、ぜんぶ剥がした' : wet > .35 ? 'ふやかして抜いた。次は乾いたまま剥がしてみる？' : '乾いたまま抜いた。次はふやかしてみる？', W / 2, by + bh + 56 * U, 13.5 * U, '#6a4433', 'center');
  const bw = Math.min(170 * U, (W - 44) / 2), yy = by + bh + 78 * U, key = (x, id, label, fill, ink) => { round(x, yy, bw, 48 * U, 24 * U); g.fillStyle = fill; g.fill(); text(label, x + bw / 2, yy + 25 * U, 16.5 * U, ink, 'center', FONT, 900); if (e > .9) ui.push({ id, x: x - 4, y: yy - 8, w: bw + 8, h: 64 * U }); };
  const quiet = ['#ecd6ae', '#3a1d12'], main = ['#0f454e', '#fff3df'];
  key(W / 2 - bw - 6, lv > 2 ? 'lv1' : 'again', lv > 2 ? 'レベル1へ' : 'もう一回', ...quiet); key(W / 2 + 6, lv > 2 ? 'again' : 'lv' + (lv + 1), lv > 2 ? 'もう一回' : `レベル${lv + 1}へ`, ...main);
};

const draw = () => {
  g.setTransform(DPR, 0, 0, DPR, 0, 0); g.fillStyle = '#2d4a58'; g.fillRect(0, 0, W, H); g.save();
  const q = calm ? 0 : shake + (grab >= 0 && tension > .5 ? (tension - .5) * 3 : 0); g.translate(OX + (Math.random() - .5) * q, (Math.random() - .5) * q); g.scale(S, S); g.translate(0, -cam);
  drawEar(); const pieces = []; for (let i = 0; i < N;) { const z = tailOf(i); if (!node[i].gone) pieces.push([i, z]); i = z + 1; }
  drawStick(false); for (const [a, z] of pieces.reverse()) drawWax(node.slice(a, z + 1), link.slice(a, z + 1)); drawStick(true);
  for (const k of goo) { g.lineCap = 'round'; for (const o of [-6, 1, 7]) { g.beginPath(); g.moveTo(k.x0, k.y0 + o); g.quadraticCurveTo((k.x0 + tip.x) / 2, (k.y0 + tip.y) / 2 + 12 + o, tip.x, tip.y + o * .3); g.lineWidth = 3.4 * (1 - k.t / .3); g.strokeStyle = '#c2541d'; g.stroke(); } }
  drawDark(); drawGuide(); if (tool === 1) drawTool(); drawFx(); if (tool !== 1) drawTool(); drawLean(); g.restore(); drawUI();
};

// ── 進める ───────────────────────────────────────────
let last = 0, acc = 0;
const frame = t => {
  let dt = Math.min(.05, (t - last) / 1000 || 0); last = t; clock += dt;
  if (hold > 0) { hold -= dt; dt = 0; } else if (slow > 0) { slow -= dt; dt *= .32; }
  if (finger) aim(finger.x, finger.y, finger.up);
  if (dt > 0) { acc += dt; while (acc >= 1 / 240) { acc -= 1 / 240; if (phase === 'play') step(1 / 240); if (hold > 0) { acc = 0; break; } } slowStep(dt); }
  draw(); requestAnimationFrame(frame);
};

// ── 入力（指は道具の少し下を持つ） ─────────────────────────
let finger = null;
const aim = (x, y, up) => { tip.tx = (x - OX) / S; tip.ty = (y - up) / S + cam; };
const pick = id => { if (id === 'sound') snd.toggle(); else if (id === 'again' || /^lv\d$/.test(id)) { if (id !== 'again') { lv = +id[2]; tool = 1; touched = false; } reset(); snd.pick(); } else if (phase === 'play') { if (grab >= 0) letGo(); tool = id; tip.on = false; tip.x = 195; tip.y = rod.y = Math.min(200, 200 + cam); snd.pick(); } };
const at = e => { const r = cv.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
cv.addEventListener('pointerdown', e => {
  snd.start(); if (finger) return; const [x, y] = at(e), b = ui.find(b => x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h); if (b) { pick(b.id); return; }
  if (phase !== 'play' || y > H - 104 * U) return; try { cv.setPointerCapture(e.pointerId); } catch {}
  finger = { id: e.pointerId, x, y, up: e.pointerType === 'mouse' ? 0 : 58 }; aim(x, y, finger.up); tip.on = true; tip.dt = lv === 3 ? .15 : 0;
});
cv.addEventListener('pointermove', e => { if (finger?.id === e.pointerId) [finger.x, finger.y] = at(e); });
const up = e => { snd.start(); if (finger?.id !== e.pointerId) return; finger = null; tip.on = false; if (grab >= 0) letGo(); };
cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
cv.addEventListener('touchstart', e => e.preventDefault(), { passive: false }); cv.addEventListener('contextmenu', e => e.preventDefault());
addEventListener('keydown', e => { const k = { 1: 0, 2: 1, 3: 2, r: 'again', m: 'sound' }[e.key.toLowerCase()]; if (k !== undefined && !e.metaKey && !e.ctrlKey) { snd.start(); pick(k); } });
addEventListener('resize', fit); document.addEventListener('visibilitychange', () => { last = performance.now(); });
document.fonts?.load?.('400 20px "Mochiy Pop One"', 'ミミホリビクッミシミシまるごと抜けたつに分けて取れた0123456789mm').catch(() => {});
document.fonts?.load?.('700 16px "Zen Maru Gothic"', TOOLS.flat().join('') + '取れた頑固な所を先に外すとねばってこすっても取れない乾いた所が液で崩れてきた使い切った垂らした側へ流れる残りは少ない伝い最初の皮でしみるふやけてやわらかくなったのびてきたこすった側に隙間ができる両側だと細くなる左右にずらすと塊が寄る引く向きが変わる黒いこぶが出っぱりに引っかかったいま離せば折れない折れた続きから抜ける逃がす合わなくて引く力に負けてかわして折らずに抜いた').catch(() => {}); document.fonts?.load?.('900 16px "Zen Maru Gothic"', '液耳かき吸引もう一回レベル123へ').catch(() => {});
fit(); reset(); if (globalThis.__earTest) globalThis.__earTest({ get node() { return node; }, get link() { return link; }, get stick() { return stick; }, get tool() { return tool; }, get grab() { return grab; }, get cam() { return cam; }, get S() { return S; }, get OX() { return OX; }, get ui() { return ui; }, get phase() { return phase; }, get took() { return took; }, get outT() { return outT; }, get tension() { return tension; }, get hint() { return hint; }, get flinches() { return flinches; }, get fv() { return fv; }, get pain() { return pain; }, get eff() { return eff; }, get lv() { return lv; }, get tank() { return tank; }, get W2() { return W2; }, get endT() { return endT; }, get tip() { return tip; }, get lit() { return lit; }, get knots() { return knots; }, get lean() { return lean; }, get caught() { return caught; }, get broke() { return broke; }, frontier, cx, half, T });
requestAnimationFrame(t => { last = t; frame(t); });
}
