{
// ミミホリ めくる試し — 壁に貼りついた薄い耳垢を、端からつまんで折り返す。手触りを決めるための、これだけの版
// 膜は細かい点の集まり。点ごとに、壁へのくっつき（hp）を持つ。つまむと、指とつまんだ所の真ん中に折り目ができ、折り目の手前の点からはがれていく
// ── 調整用の数字 ─────────────────────────────────────────
const T = {
  peel: 1.1, dot: .13, under: .05,           // つっぱり1pxあたり、1秒にはがれる量。ねばる粒、上に別の膜がのっている所での効き
  limit: 34, wetLimit: 1.3, tearT: .1,       // 破れるつっぱり（px）、ぬれているときの伸び、つっぱり続けて破れるまでの秒数
  warn: .55, grab: 36, loose: 22,            // つっぱりを知らせ始める割合、端をつまめる距離、浮いた端の広さ
  tank: 6, drop: 24, soak: .6,               // 液の量（滴）、1滴が広がる半径、しみる量
  step: 9, crumbs: 5, mm: .042,              // 点の間隔、これより小さい残りは粉になって落ちる、1pxのミリ
};
// 場面。films: [中心x, 中心y, 半径x, 半径y, 浮いた端の数, ねばる粒の数]。後に書いたものが上にのる
const SCENES = [
  { films: [[0, 0, 84, 66, 1, 0]] },
  { films: [[0, -6, 122, 104, 2, 4]] },
  { films: [[-34, 56, 108, 92, 1, 3], [30, -62, 112, 90, 2, 3]] },
];
const clamp = (v, a, b) => v < a ? a : v > b ? b : v, lerp = (a, b, t) => a + (b - a) * t, smooth = (a, b, v) => { v = clamp((v - a) / (b - a), 0, 1); return v * v * (3 - 2 * v); };
const TAU = Math.PI * 2, calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const rnd = seed => { let s = seed % 2147483646 + 1; return () => (s = s * 16807 % 2147483647) / 2147483647; };
const cv = document.getElementById('c'), screen = cv.getContext('2d'), live = document.getElementById('live'); let g = screen;
const canvas = (w, h) => { const c = document.createElement('canvas'); c.width = Math.max(1, Math.ceil(w)); c.height = Math.max(1, Math.ceil(h)); return c; };
const FONT = '"Zen Maru Gothic","Hiragino Maru Gothic ProN","Hiragino Sans",sans-serif', BIG = '"Mochiy Pop One","Hiragino Maru Gothic ProN","Hiragino Sans",sans-serif';
let W = 390, H = 844, U = 1, S = 1, OX = 195, OY = 370, DPR = 1;

// ── 音 ──────────────────────────────────────────────
const snd = (() => {
  let ac, out, noise, on = true;
  const start = () => { if (!ac) { const AC = globalThis.AudioContext || globalThis.webkitAudioContext; if (!AC) return; ac = new AC(); out = ac.createGain(); out.gain.value = .9; out.connect(ac.destination); noise = ac.createBuffer(1, ac.sampleRate, ac.sampleRate); const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; } if (ac.state !== 'running') ac.resume?.()?.catch?.(() => {}); };
  const env = (p, t, a, v, d) => { p.gain.setValueAtTime(.0001, t); p.gain.exponentialRampToValueAtTime(v, t + a); p.gain.exponentialRampToValueAtTime(.0001, t + a + d); };
  const hit = (f, q, v, d, f2, at = 0) => { if (!ac || !on) return; const t = ac.currentTime + at, s = ac.createBufferSource(), b = ac.createBiquadFilter(), p = ac.createGain(); s.buffer = noise; b.type = 'bandpass'; b.frequency.setValueAtTime(f, t); if (f2) b.frequency.exponentialRampToValueAtTime(f2, t + d); b.Q.value = q; env(p, t, .002, v, d); s.connect(b); b.connect(p); p.connect(out); s.start(t, Math.random() * .5); s.stop(t + d + .05); };
  const tone = (f, f2, v, d, at = 0) => { if (!ac || !on) return; const t = ac.currentTime + at, o = ac.createOscillator(), p = ac.createGain(); o.frequency.setValueAtTime(f, t); if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + d * .7); env(p, t, .004, v, d); o.connect(p); p.connect(out); o.start(t); o.stop(t + d + .05); };
  return { start, get on() { return on; }, toggle() { on = !on; if (out) out.gain.value = on ? .9 : 0; },
    peri: k => { hit(2600 + Math.random() * 2200 + k * 1600, 7, .16 + k * .14, .018); }, dot() { hit(900, 3, .6, .06, 2400); tone(300, 520, .16, .07); },
    creak: k => { hit(900 + k * 900, 9, .22 + k * .25, .04, 1500 + k * 900); }, tear() { hit(1500, .8, .9, .2, 5200); hit(700, 1.4, .5, .12, 300, .03); },
    pinch() { hit(3000, 6, .3, .02); tone(700, 520, .1, .04); }, slip() { tone(300, 700, .2, .07); }, drop() { tone(700, 1500, .17, .07); }, off() { hit(1300, 1.2, .7, .14, 4200); tone(420, 1250, .3, .12); },
    shine() { [523, 659, 784, 1047].forEach((f, i) => tone(f, 0, .13, .9, i * .08)); }, pick: () => tone(440, 560, .09, .05), miss: () => hit(500, 2, .25, .04) };
})();
const buzz = p => { try { navigator.vibrate?.(p); } catch {} };

// ── 膜 ──────────────────────────────────────────────
const Q = 2, PAD = 14; // 絵の細かさ、まわりの余白
const make = ([x, y, rx, ry, ends, dots], seed) => {
  const r = rnd(seed), wave = Array.from({ length: 5 }, (_, k) => [r() * TAU, (r() * .5 + .5) * [.05, .1, .07, .045, .03][k]]), turn = r() * TAU, long = lerp(.86, 1.12, r());
  const edge = a => 1 + wave.reduce((s, [p, m], k) => s + Math.sin(a * (k + 1) + p) * m, 0), R = 1.32, w = rx * long * R + PAD, h = ry / long * R + PAD;
  const rim = Array.from({ length: 72 }, (_, i) => { const a = i / 72 * TAU, e = edge(a + turn) * (1 + (r() - .5) * .035); return { x: Math.cos(a) * rx * long * e, y: Math.sin(a) * ry / long * e }; });
  const inside = (px, py) => { let c = false; for (let i = 0, j = rim.length - 1; i < rim.length; j = i++) if (rim[i].y > py !== rim[j].y > py && px < (rim[j].x - rim[i].x) * (py - rim[i].y) / (rim[j].y - rim[i].y) + rim[i].x) c = !c; return c; };
  const f = { x, y, w, h, cells: [], ends: [], dots: [], front: canvas(w * 2 * Q, h * 2 * Q), back: canvas(w * 2 * Q, h * 2 * Q), id: seed };
  for (let py = -h; py < h; py += T.step) for (let px = -w; px < w; px += T.step) if (inside(px, py)) f.cells.push({ x: px, y: py, hp: 1, dot: false, wet: 0, tick: r() });
  link(f); f.full = f.cells.length;
  for (let k = 0; k < dots; k++) { const c = f.cells[r() * f.cells.length | 0]; if (c.near.length < 8 || f.dots.some(d => Math.hypot(d.x - c.x, d.y - c.y) < 46)) { if (r() < .97) k--; continue; } f.dots.push({ x: c.x, y: c.y, r: 7 + r() * 4, k: r() }); for (const q of f.cells) if (Math.hypot(q.x - c.x, q.y - c.y) < 11) q.dot = true; }
  paint(f, rim, r);
  const a0 = r() * TAU; for (let k = 0; k < ends; k++) { const a = a0 + k / ends * TAU + (r() - .5) * .8, c = f.cells.filter(c => c.near.length < 8).sort((p, q) => Math.cos(a) * q.x + Math.sin(a) * q.y - Math.cos(a) * p.x - Math.sin(a) * p.y)[0]; loosen(f, c); }
  return f;
};
const link = f => { const m = new Map(f.cells.map(c => [Math.round(c.x / T.step * 2) + ',' + Math.round(c.y / T.step * 2), c])); for (const c of f.cells) { c.near = []; for (const [i, j] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]]) { const q = m.get(Math.round(c.x / T.step * 2) + i * 2 + ',' + (Math.round(c.y / T.step * 2) + j * 2)); if (q) c.near.push(q); } } };
const loosen = (f, c) => { // 端を浮かせる
  for (const q of f.cells) if (Math.hypot(q.x - c.x, q.y - c.y) < T.loose) q.hp = 0;
  let nx = 0, ny = 0; for (const q of f.cells) { const d = Math.hypot(q.x - c.x, q.y - c.y); if (d > 1 && d < 70) { nx += (q.x - c.x) / d; ny += (q.y - c.y) / d; } } const m = Math.hypot(nx, ny) || 1; f.ends.push({ x: c.x - nx / m * 4, y: c.y - ny / m * 4, nx: nx / m, ny: ny / m, cell: c, t: Math.random() * 9 });
};
const paint = (f, rim, r) => { // 乾いた蜜のような、割れやすい薄片。表は飴色、裏は白っぽい
  for (const [c, back] of [[f.front, 0], [f.back, 1]]) {
    const p = c.getContext('2d'); p.setTransform(Q, 0, 0, Q, f.w * Q, f.h * Q); const path = k => { p.beginPath(); rim.forEach((q, i) => p[i ? 'lineTo' : 'moveTo'](q.x * k, q.y * k)); p.closePath(); };
    path(1); p.save(); p.clip(); const l = p.createLinearGradient(-f.w, -f.h, f.w, f.h); for (const [t, a] of back ? [[0, '#fff3cf'], [1, '#f0d592']] : [[0, '#f3cd7c'], [.5, '#e6b355'], [1, '#d2953a']]) l.addColorStop(t, a); p.fillStyle = l; p.fillRect(-f.w, -f.h, f.w * 2, f.h * 2);
    for (let i = 0; i < 46; i++) { const x = (r() * 2 - 1) * f.w * .8, y = (r() * 2 - 1) * f.h * .8, s = 9 + r() * 20, a = r() * TAU; p.beginPath(); for (let k = 0; k < 5; k++) { const b = a + k / 5 * TAU + r() * .5, q = s * (.6 + r() * .5); p[k ? 'lineTo' : 'moveTo'](x + Math.cos(b) * q, y + Math.sin(b) * q * .75); } p.closePath(); p.globalAlpha = back ? .22 : .3; p.fillStyle = back ? (r() < .5 ? '#fffbe9' : '#e3c176') : r() < .55 ? '#fbe2a0' : '#c5832b'; p.fill(); }
    p.globalAlpha = 1; if (!back) for (const d of f.dots) { p.beginPath(); p.ellipse(d.x, d.y + 1.5, d.r * 1.12, d.r, d.k, 0, TAU); p.fillStyle = '#8f4f14'; p.fill(); p.beginPath(); p.ellipse(d.x, d.y, d.r, d.r * .88, d.k, 0, TAU); p.fillStyle = '#b86a1c'; p.fill(); p.beginPath(); p.ellipse(d.x - d.r * .3, d.y - d.r * .32, d.r * .34, d.r * .2, -.5, 0, TAU); p.fillStyle = 'rgba(255,232,180,.9)'; p.fill(); }
    p.restore(); path(1); p.lineJoin = 'round'; p.lineWidth = 2.4; p.strokeStyle = back ? '#d7b061' : '#b5792a'; p.stroke(); if (!back) { p.save(); path(1); p.clip(); path(.985); p.lineWidth = 3; p.strokeStyle = 'rgba(255,240,196,.6)'; p.stroke(); p.restore(); }
  }
};

// ── 状態 ─────────────────────────────────────────────
let films, pin, flop, scene, seed = Date.now() % 100000, tool = 1, tank, tip = { x: 130, y: 150, tx: 130, ty: 150, on: false }, drops, bits, rings, taken, fly, tears, phase, endT, nextT, shake, clock = 0, hint = '', hintT = 0, told, finger = null, ui = [], tense = 0, pops, zoomT = 0, idle = 0;
const say = (s, t = 3) => { hint = s; hintT = t; live.textContent = s; };
const open = k => { scene = k; films = SCENES[k].films.map((d, i) => make(d, seed * 7 + k * 31 + i * 101 + 1)); tank = T.tank; pin = flop = null; drops = []; nextT = 0; zoomT = .5; cover(); if (k === 2) say('2枚が重なっている', 3); };
const reset = () => { seed++; taken = []; fly = []; bits = []; rings = []; pops = []; tears = 0; phase = 'play'; endT = shake = tense = 0; told = {}; tool = 1; tip.on = false; finger = null; say('浮いた端をつまんで、ゆっくり折り返す', 5); open(0); };
const cover = () => { films.forEach((f, i) => { for (const c of f.cells) c.under = films.slice(i + 1).some(o => o.cells.some(q => Math.abs(q.x + o.x - c.x - f.x) < T.step * .8 && Math.abs(q.y + o.y - c.y - f.y) < T.step * .8)); }); };
const area = n => n * T.step * T.step * T.mm * T.mm, points = mm2 => Math.round(mm2 ** 1.5 * .8) * 10; // 点。大きいまま取るほど、ぐっと高い
const crumb = (x, y, n, pow) => { for (let i = 0; i < n && bits.length < 90; i++) { const a = Math.random() * TAU, v = pow * (.3 + Math.random()); bits.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - pow * .3, r: 1.2 + Math.random() * 2.6, a, t: 0, k: Math.random() }); } };

const grab = () => { // 浮いた端のうち、いちばん近いものをつまむ
  let best = null, bd = T.grab; for (let i = films.length - 1; i >= 0; i--) { const f = films[i]; for (const c of f.cells) if (c.hp <= 0 && !c.under && (c.near.length < 8 || c.near.some(q => q.hp > 0))) { const d = Math.hypot(c.x + f.x - tip.x, c.y + f.y - tip.y) + (c.near.length < 8 ? 0 : 14); if (d < bd) { bd = d; best = { f, c }; } } if (best) break; }
  if (best) { const { f, c } = best; pin = { f, x: c.x, y: c.y, d: 0, D: 0, nx: 0, ny: 0, strain: 0, tearT: 0, sx: tip.x - f.x - c.x, sy: tip.y - f.y - c.y }; flop = null; snd.pinch(); buzz(8); return; }
  const on = films.some(f => f.cells.some(c => Math.hypot(c.x + f.x - tip.x, c.y + f.y - tip.y) < 12)); snd.miss(); if (on) say('ここは貼りついている。浮いた端をさがす', 2.6); finger && (finger.dead = true); tip.on = false;
};
const drop = () => { if (pin) { flop = { ...pin }; pin = null; } };
const take = (f, cells, img, x, y, whole) => { const mm2 = area(cells.length), p = points(mm2), i = { img, mm2, p, whole, w: img.width / Q, h: img.height / Q }; fly.push({ i, x, y, t: 0 }); pops.push({ x, y: y - 20, t: 0, s: whole ? `1枚のまま +${p}` : `+${p}`, big: whole }); };
const cutOut = (f, src, side, line) => { // 折り目のこちら側（side<0）か向こう側だけを残した絵。切り口はぎざぎざ
  const c = canvas(src.width, src.height), p = c.getContext('2d'); p.drawImage(src, 0, 0); p.setTransform(Q, 0, 0, Q, f.w * Q, f.h * Q); p.globalCompositeOperation = 'destination-out'; p.beginPath(); const { px, py, nx, ny, d, saw } = line, M = 700, at = (s, u) => [px + nx * s - ny * u, py + ny * s + nx * u]; saw.forEach(([u, o], i) => p[i ? 'lineTo' : 'moveTo'](...at(d + o, u))); p.lineTo(...at(side < 0 ? M : -M, saw.at(-1)[0])); p.lineTo(...at(side < 0 ? M : -M, saw[0][0])); p.closePath(); p.fill(); return c;
};
const parts = cells => { const left = new Set(cells), out = []; while (left.size) { const q = [left.values().next().value], a = []; left.delete(q[0]); while (q.length) { const c = q.pop(); a.push(c); for (const n of c.near) if (left.delete(n)) q.push(n); } out.push(a); } return out; };
const tear = () => { // 折り目で破れる。めくれた分は取れて、残りに新しい端ができる
  const { f, x, y, nx, ny, d } = pin, saw = []; for (let u = -420; u <= 420; u += 9 + Math.random() * 9) saw.push([u, (Math.random() - .5) * 9]); const line = { px: x, py: y, nx, ny, d, saw }, s = c => (c.x - x) * nx + (c.y - y) * ny;
  const gone = f.cells.filter(c => s(c) < d), rest = f.cells.filter(c => s(c) >= d); tears++; snd.tear(); buzz([20, 20, 40]); shake = 9; crumb(tip.x, tip.y, 6, 90); crumb(f.x + x + nx * d, f.y + y + ny * d, 12, 130);
  if (gone.length > T.crumbs) take(f, gone, cutOut(f, f.front, -1, line), tip.x, tip.y, false);
  const front = cutOut(f, f.front, 1, line), back = cutOut(f, f.back, 1, line), at = films.indexOf(f), next = []; f.cells = rest; link(f);
  const ps = parts(rest); for (const cells of ps) {
    if (cells.length <= T.crumbs) { const c = cells[0]; crumb(f.x + c.x, f.y + c.y, 5, 60); const p = [front, back]; for (const k of p) { const q = k.getContext('2d'); q.setTransform(Q, 0, 0, Q, f.w * Q, f.h * Q); for (const c of cells) q.clearRect(c.x - T.step * .8, c.y - T.step * .8, T.step * 1.6, T.step * 1.6); } continue; }
    const n = { ...f, cells, ends: f.ends.filter(e => cells.includes(e.cell)), front, back }; if (ps.length > 1) for (const k of ['front', 'back']) { const c = canvas(front.width, front.height), q = c.getContext('2d'); q.setTransform(Q, 0, 0, Q, f.w * Q, f.h * Q); q.beginPath(); for (const c of cells) q.rect(c.x - T.step * .56, c.y - T.step * .56, T.step * 1.12, T.step * 1.12); q.fill(); q.setTransform(1, 0, 0, 1, 0, 0); q.globalCompositeOperation = 'source-in'; q.drawImage(n[k], 0, 0); n[k] = c; }
    link(n); if (!n.ends.length) { const near = cells.filter(c => c.near.length < 8 && !c.under), edge = near.filter(c => s(c) < d + 14), pool = edge.length ? edge : near.length ? near : cells; loosen(n, pool[Math.random() * pool.length | 0]); } next.push(n);
  }
  films.splice(at, 1, ...next); cover(); pin = null; if (finger) finger.dead = true; tip.on = false; say('破れた。残った端をさがす', 3);
};
const off = f => { // ぜんぶはがれた
  const whole = f.cells.length === f.full; take(f, f.cells, f.front, tip.x, tip.y, whole); rings.push({ x: f.x, y: f.y, t: 0, r: 130 }); snd.off(); if (whole) snd.shine(); buzz(whole ? [16, 30, 40] : 14); crumb(f.x, f.y, 6, 70); films = films.filter(q => q !== f); cover(); if (pin) { pin = null; if (finger) finger.dead = true; tip.on = false; }
};

// ── 動き ─────────────────────────────────────────────
const step = dt => {
  idle = tip.on ? 0 : idle + dt; if (idle > .7) { tip.tx = 130; tip.ty = 150; } // 手を離しているあいだは、道具をよけておく
  tip.x += (tip.tx - tip.x) * Math.min(1, dt * 40); tip.y += (tip.ty - tip.y) * Math.min(1, dt * 40);
  if (pin) {
    const f = pin.f, vx = tip.x - f.x - pin.x - pin.sx, vy = tip.y - f.y - pin.y - pin.sy, m = Math.hypot(vx, vy), k = Math.min(1, dt * 14 * smooth(4, 20, m)); // 折り返す向きは、指の向きに少し遅れて変わる
    if (m > 3) { if (!pin.nx && !pin.ny) { pin.nx = vx / m; pin.ny = vy / m; } pin.nx += (vx / m - pin.nx) * k; pin.ny += (vy / m - pin.ny) * k; const q = Math.hypot(pin.nx, pin.ny) || 1; pin.nx /= q; pin.ny /= q; }
    const D = Math.max(0, (vx * pin.nx + vy * pin.ny) / 2), s = c => (c.x - pin.x) * pin.nx + (c.y - pin.y) * pin.ny; let block = 1e9; for (const c of f.cells) if (c.hp > 0) block = Math.min(block, s(c)); const to = clamp(block - 5, 0, D);
    pin.d += (to - pin.d) * Math.min(1, dt * 26); if (pin.d > block - 4) pin.d = Math.max(0, block - 4); pin.D = D; pin.strain = Math.max(0, D - to);
    let wet = 0, n = 0; let ix = 0, iy = 0; for (const c of f.cells) if (c.hp > 0) { const q = Math.hypot(c.x - pin.x, c.y - pin.y) || 1; if (q < 80) { ix += (c.x - pin.x) / q; iy += (c.y - pin.y) / q; } } const inn = (ix * pin.nx + iy * pin.ny) / (Math.hypot(ix, iy) || 1), rate = T.peel * Math.min(pin.strain, T.limit) * smooth(-.05, .3, ix || iy ? inn : 1) * dt; // 膜の外へ引いても、めくれない
    if (rate > 0) for (const c of f.cells) if (c.hp > 0 && s(c) < pin.d + 15) { let free = 0; for (const q of c.near) if (q.hp <= 0) free++; if (!free) continue; n++; wet += c.wet; c.pull = rate * (.7 + free * .12) * (c.under ? T.under : c.dot && c.wet < .35 ? T.dot : 1); if (c.under && !told.under && pin.strain > 9) { told.under = 1; say('上に、別の膜がのっている', 3); } else if (c.dot && c.wet < .35 && pin.strain > T.limit * .5 && !told.dot) { told.dot = 1; say('ねばる粒。ゆっくり待つか、液でゆるめる', 3.4); } }
    for (const c of f.cells) if (c.pull) { c.hp -= c.pull; c.pull = 0; if (c.hp <= 0) { if (c.dot) { snd.dot(); buzz(10); } else if (c.tick < .4) snd.peri(clamp(pin.strain / T.limit, 0, 1)); if (Math.random() < .1) crumb(c.x + f.x, c.y + f.y, 1, 40); } }
    const lim = T.limit * lerp(1, T.wetLimit, n ? clamp(wet / n * 2, 0, 1) : 0), was = tense; tense = pin.strain / lim; if (tense > T.warn && Math.random() < dt * lerp(8, 26, tense)) { snd.creak(clamp(tense, 0, 1)); buzz(5); } if (tense > T.warn && was <= T.warn && !told.warn) { told.warn = 1; say('つっぱってきた。待つか、向きを変える', 3); }
    pin.tearT = tense > 1 ? pin.tearT + dt : 0;
    if (pin.tearT > T.tearT) { if (pin.d < 7) { snd.slip(); drop(); if (finger) finger.dead = true; tip.on = false; say('すべった。はがれていない側へ折り返す', 3); } else tear(); }
    else if (!f.cells.some(c => c.hp > 0)) off(f);
  } else tense = 0;
  for (const f of films) if (!pin || pin.f !== f) if (f.cells.length && !f.cells.some(c => c.hp > 0)) off(f);
  if (flop && (flop.d -= dt * 260) <= 0) flop = null;
  if (tool === 0 && tip.on && tank > 0) { tip.dt -= dt; if (tip.dt <= 0) { tip.dt = .28; tank--; drops.push({ x: tip.x, y: tip.y + 6, t: 0 }); } } else if (tool === 0 && tip.on && hintT <= 0) say('液を使い切った。粒の所は、ゆっくり待つ', 3);
  for (const d of drops) if ((d.t += dt) > .16 && !d.hit) { d.hit = 1; snd.drop(); rings.push({ x: d.x, y: d.y + 14, t: 0, r: 26, wet: 1 }); for (const f of films) for (const c of f.cells) { const q = Math.hypot(c.x + f.x - d.x, c.y + f.y - d.y - 14); if (q < T.drop) c.wet = Math.min(1, c.wet + T.soak * (1.2 - q / T.drop)); } }
  drops = drops.filter(d => !d.hit); for (const b of bits) { b.t += dt; b.vy += 420 * dt; b.x += b.vx * dt; b.y += b.vy * dt; } bits = bits.filter(b => b.t < 1.4); for (const r of rings) r.t += dt * 2; rings = rings.filter(r => r.t < 1); for (const p of pops) p.t += dt; pops = pops.filter(p => p.t < 1.5);
  for (const f of fly) f.t += dt * 1.7; for (const f of fly) if (f.t >= 1) taken.push(f.i); fly = fly.filter(f => f.t < 1); shake *= Math.exp(-dt * 9); hintT -= dt; zoomT = Math.max(0, zoomT - dt);
  if (!films.length && !fly.length && phase === 'play' && (nextT += dt) > .5) { if (scene < SCENES.length - 1) open(scene + 1); else { phase = 'end'; endT = 0; } } if (phase === 'end') endT += dt;
};

// ── 絵 ──────────────────────────────────────────────
const text = (t, x, y, px, c, align = 'left', f = FONT, w = 700) => { g.font = `${w} ${px}px ${f}`; g.textAlign = align; g.textBaseline = 'middle'; g.fillStyle = c; g.fillText(t, x, y); };
const round = (x, y, w, h, r) => { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); };
let wall = null; const drawWall = () => { // 正面から見た穴の壁。明かりの丸い光と、奥と手前の暗がりだけ
  if (!wall || wall.W !== W || wall.H !== H) { const c = canvas(W, H), p = c.getContext('2d'); wall = { c, W, H }; p.fillStyle = '#f2bda1'; p.fillRect(0, 0, W, H); for (const [x, y, rx, ry, a] of [[-.1, .3, .5, .16, '#f8cdb2'], [.95, .62, .6, .2, '#eab092'], [.3, .9, .7, .14, '#e6a98c']]) { p.beginPath(); p.ellipse(x * W, y * H, rx * W, ry * H, -.12, 0, TAU); p.fillStyle = a; p.globalAlpha = .55; p.fill(); } p.globalAlpha = 1; const R = Math.hypot(W, H) * .56, v = p.createRadialGradient(OX, OY, R * .22, OX, OY, R); v.addColorStop(0, 'rgba(255,236,210,.45)'); v.addColorStop(.4, 'rgba(240,186,158,0)'); v.addColorStop(.74, 'rgba(120,72,70,.5)'); v.addColorStop(1, 'rgba(66,45,51,.95)'); p.fillStyle = v; p.fillRect(0, 0, W, H); }
  g.drawImage(wall.c, 0, 0, W, H);
};
const tmp = canvas(1, 1); const half = (x, y, nx, ny, d, side) => { const M = 900, a = d * 1, p = (s, u) => [x + nx * s - ny * u, y + ny * s + nx * u]; g.beginPath(); g.moveTo(...p(a, -M)); g.lineTo(...p(a, M)); g.lineTo(...p(side * M, M)); g.lineTo(...p(side * M, -M)); g.closePath(); };
const flap = (f, { x, y, nx, ny, d, D }) => { // 折り返した所。裏が見えて、折り目に沿って丸く光る
  if (d < .5) return; if (tmp.width !== f.back.width || tmp.height !== f.back.height) { tmp.width = f.back.width; tmp.height = f.back.height; } const p = tmp.getContext('2d'); p.setTransform(1, 0, 0, 1, 0, 0); p.globalCompositeOperation = 'copy'; p.drawImage(f.back, 0, 0); p.globalCompositeOperation = 'source-atop'; p.setTransform(Q, 0, 0, Q, f.w * Q, f.h * Q);
  const l = p.createLinearGradient(x + nx * d, y + ny * d, x + nx * (d - 34), y + ny * (d - 34)); l.addColorStop(0, 'rgba(150,92,30,.62)'); l.addColorStop(.22, 'rgba(255,250,226,.75)'); l.addColorStop(.55, 'rgba(214,166,86,.28)'); l.addColorStop(1, 'rgba(214,166,86,0)'); p.fillStyle = l; p.fillRect(-f.w, -f.h, f.w * 2, f.h * 2); p.globalCompositeOperation = 'source-over';
  const k = clamp(2 * D / d, 1.7, 2.7), b = (d + x * nx + y * ny) * k; g.save(); g.shadowColor = 'rgba(70,34,30,.42)'; g.shadowBlur = 14 * S * DPR; g.shadowOffsetX = 4 * S * DPR; g.shadowOffsetY = 9 * S * DPR; g.transform(1 - k * nx * nx, -k * nx * ny, -k * nx * ny, 1 - k * ny * ny, b * nx, b * ny);
  p.globalCompositeOperation = 'destination-out'; p.fillStyle = '#000'; p.beginPath(); const M = 900, q = (s, u) => [x + nx * s - ny * u, y + ny * s + nx * u]; p.moveTo(...q(d, -M)); p.lineTo(...q(d, M)); p.lineTo(...q(M, M)); p.lineTo(...q(M, -M)); p.closePath(); p.fill(); p.globalCompositeOperation = 'source-over';
  g.drawImage(tmp, -f.w, -f.h, f.w * 2, f.h * 2); g.restore();
};
const drawFilm = f => {
  g.save(); g.translate(f.x, f.y); const p = pin?.f === f ? pin : flop?.f === f ? flop : null, folds = p ? (p.d > .5 ? [p] : []) : f.ends.filter(e => e.cell.hp <= 0 && !e.cell.under).map(e => { const near = clamp(1 - Math.hypot(e.x + f.x - tip.x, e.y + f.y - tip.y) / 90, 0, 1), d = 11 + Math.sin(clock * 2.2 + e.t) * (calm ? 0 : 1.2) + near * 3; return { ...e, d, D: d * .95 }; });
  g.save(); for (const e of folds) { half(e.x, e.y, e.nx, e.ny, e.d, 1); g.clip(); } g.save(); g.shadowColor = 'rgba(96,48,36,.5)'; g.shadowBlur = 5 * S * DPR; g.shadowOffsetX = 1.5 * S * DPR; g.shadowOffsetY = 3.5 * S * DPR; g.drawImage(f.front, -f.w, -f.h, f.w * 2, f.h * 2); g.restore();
  for (const c of f.cells) if (c.wet > .15 && c.hp > 0) { g.beginPath(); g.arc(c.x, c.y, T.step * .78, 0, TAU); g.fillStyle = `rgba(196,112,24,${c.wet * .3})`; g.fill(); }
  if (p && tense > T.warn) { const k = clamp((tense - T.warn) / (1 - T.warn), 0, 1), l = g.createLinearGradient(p.x + p.nx * p.d, p.y + p.ny * p.d, p.x + p.nx * (p.d + 26), p.y + p.ny * (p.d + 26)); l.addColorStop(0, `rgba(255,255,244,${.35 + k * .6})`); l.addColorStop(1, 'rgba(255,255,244,0)'); g.globalCompositeOperation = 'source-over'; for (const c of f.cells) { const s = (c.x - p.x) * p.nx + (c.y - p.y) * p.ny - p.d; if (s > -3 && s < 24) { g.beginPath(); g.arc(c.x, c.y, T.step * .72, 0, TAU); g.fillStyle = `rgba(255,253,238,${k * .85 * (1 - s / 24)})`; g.fill(); } } }
  g.restore(); for (const e of folds) flap(f, e); g.restore();
};
const drawTool = () => { if (phase === 'end') return; const x = tip.x, y = tip.y, ex = x + 150, ey = y + 520; g.lineCap = 'round'; g.lineJoin = 'round';
  if (tool === 1) { const gap = pin ? 1.5 : 9, j = pin && tense > T.warn && !calm ? (Math.random() - .5) * tense * 3 : 0; g.save(); g.translate(j, j * .6); for (const [d, c0, c1] of [[1, '#3a6f78', '#8fc7c9'], [-1, '#3a6f78', '#cdeeea']]) for (const [w, c] of [[13, c0], [8.5, c1]]) { g.beginPath(); g.moveTo(x + d * gap * .5, y); g.quadraticCurveTo(x + 24 + d * (gap + 9), y + 90, x + 84 + d * 8, y + 270); g.lineTo(ex, ey); g.lineWidth = w; g.strokeStyle = c; g.stroke(); } g.restore(); }
  else { for (const [w, c] of [[23, 'rgba(8,50,64,.5)'], [18, 'rgba(215,244,250,.8)'], ...(tank > 0 ? [[11, 'rgba(76,190,224,.9)']] : [])]) { g.beginPath(); g.moveTo(x + 9, y + 26); g.quadraticCurveTo(x + 40, y + 130, ex, ey); g.lineWidth = w; g.strokeStyle = c; g.stroke(); } g.beginPath(); g.moveTo(x, y); g.lineTo(x + 10, y + 26); g.lineWidth = 7; g.strokeStyle = '#d6f3f8'; g.stroke(); }
};
const tissue = (x, y, w, h) => { g.save(); g.fillStyle = 'rgba(40,20,24,.2)'; round(x + 2, y + 4, w, h, 5); g.fill(); g.fillStyle = '#fffdf6'; round(x, y, w, h, 5); g.fill(); g.strokeStyle = '#ece4d6'; g.lineWidth = 1.4; g.beginPath(); g.moveTo(x + w / 2, y + 3); g.lineTo(x + w / 2, y + h - 3); g.stroke(); g.restore(); };
const slot = n => ({ x: 14 + 18 + n % 3 * 26, y: 58 + 18 + (n / 3 | 0) % 3 * 24 });
const icon = (k, x, y, u) => { g.save(); g.translate(x, y); g.scale(u, u); g.lineCap = 'round'; g.lineJoin = 'round'; if (k === 0) { g.rotate(.5); g.fillStyle = '#ff8a5c'; round(-7, -21, 14, 13, 6); g.fill(); g.fillStyle = '#d6f3f8'; round(-5, -9, 10, 21, 3); g.fill(); g.fillStyle = '#3cb6da'; g.fillRect(-5, 0, 10, 11); g.beginPath(); g.moveTo(-4, 12); g.lineTo(0, 20); g.lineTo(4, 12); g.fillStyle = '#d6f3f8'; g.fill(); } else { g.rotate(.5); for (const d of [-1, 1]) { g.beginPath(); g.moveTo(d * 2.5, -19); g.quadraticCurveTo(d * 10, -2, d * 2, 19); g.lineWidth = 5; g.strokeStyle = d < 0 ? '#cdeeea' : '#8fc7c9'; g.stroke(); } } g.restore(); };
const drawUI = () => {
  ui = []; const hh = 104 * U, y0 = H - hh, bw = Math.min(W, 420 * U), x0 = (W - bw) / 2, e = phase === 'end' ? smooth(.2, .8, endT) : 0, total = taken.reduce((a, i) => a + i.p, 0);
  g.lineJoin = 'round'; g.lineWidth = 6; g.strokeStyle = 'rgba(34,20,30,.72)'; g.font = `400 17px ${BIG}`; g.textAlign = 'left'; g.textBaseline = 'middle'; g.strokeText('めくる試し', 16, 31); text('めくる試し', 16, 31, 17, '#fff3df', 'left', BIG, 400);
  const btn = (x, id, draw) => { g.beginPath(); g.arc(x, 31, 21, 0, TAU); g.fillStyle = 'rgba(6,40,50,.72)'; g.fill(); g.strokeStyle = '#fff3df'; g.lineWidth = 2.4; g.lineCap = 'round'; draw(x, 31); ui.push({ id, x: x - 24, y: 7, w: 48, h: 48 }); };
  btn(W - 34, 'sound', (x, y) => { g.beginPath(); g.moveTo(x - 9, y - 3); g.lineTo(x - 5, y - 3); g.lineTo(x, y - 8); g.lineTo(x, y + 8); g.lineTo(x - 5, y + 3); g.lineTo(x - 9, y + 3); g.closePath(); g.stroke(); g.beginPath(); if (snd.on) { g.arc(x + 2, y, 5, -.9, .9); g.moveTo(x + 7.5, y - 7); g.arc(x + 2, y, 9.5, -.9, .9); } else { g.moveTo(x + 4, y - 4); g.lineTo(x + 11, y + 4); g.moveTo(x + 11, y - 4); g.lineTo(x + 4, y + 4); } g.stroke(); });
  btn(W - 84, 'again', (x, y) => { g.beginPath(); g.arc(x, y, 8, -1, 3.9); g.stroke(); g.beginPath(); g.moveTo(x + 4.5, y - 13); g.lineTo(x + 5, y - 6.5); g.lineTo(x - 2, y - 6); g.stroke(); });
  if (e < 1) { tissue(14, 56, 90, 84); taken.slice(-9).forEach((i, n) => { const q = slot(n), k = 24 / Math.max(i.w, i.h); g.drawImage(i.img, q.x - i.w * k / 2, q.y - i.h * k / 2, i.w * k, i.h * k); }); round(14, 147, 90, 24, 12); g.fillStyle = 'rgba(6,40,50,.78)'; g.fill(); text(`${total}点`, 59, 160, 14, '#ffd27a', 'center'); round(W - 80, 60, 64, 24, 12); g.fillStyle = 'rgba(6,40,50,.78)'; g.fill(); text(`${scene + 1} / ${SCENES.length}`, W - 48, 73, 14, '#fff3df', 'center'); }
  for (const f of fly) { const k = smooth(0, 1, f.t), q = slot(Math.min(8, taken.length)), s = lerp(S, 24 / Math.max(f.i.w, f.i.h), k); g.save(); g.translate(lerp(OX + f.x * S, q.x, k), lerp(OY + f.y * S, q.y, k) - Math.sin(k * Math.PI) * 50); g.rotate(Math.sin(k * 3) * .5); g.drawImage(f.i.img, -f.i.w * s / 2, -f.i.h * s / 2, f.i.w * s, f.i.h * s); g.restore(); }
  for (const p of pops) { const k = p.t, x = clamp(OX + p.x * S, 110, W - 110), y = Math.max(120, OY + p.y * S - k * 40); g.globalAlpha = 1 - smooth(1, 1.5, k); g.font = `400 ${p.big ? 24 : 19}px ${BIG}`; g.textAlign = 'center'; g.lineWidth = 7; g.strokeStyle = '#5b2a16'; g.strokeText(p.s, x, y); g.fillStyle = p.big ? '#ffe08a' : '#fff3df'; g.fillText(p.s, x, y); g.globalAlpha = 1; }
  g.save(); g.translate(0, e * (hh + 60)); g.fillStyle = '#0a333d'; g.fillRect(0, y0, W, hh + 80); g.fillStyle = '#1b6a70'; g.fillRect(0, y0, W, 3); const m = 8 * U, pw = (bw - m * 3) / 2, py = y0 + 34 * U, ph = 62 * U;
  text(hintT > 0 ? hint : ['粒や端に垂らすと、ゆるんで伸びる', '浮いた端をつまんで、折り返す。急ぐと破れる'][tool], W / 2, y0 + 19 * U, 13.5 * U, hintT > 0 ? '#ffd27a' : '#d3efec', 'center');
  ['液', 'ピンセット'].forEach((name, i) => { const x = x0 + m + i * (pw + m), on = tool === i; round(x, py + (on ? 0 : 3), pw, ph - (on ? 0 : 3), 16 * U); g.fillStyle = on ? '#fff0d4' : '#15525b'; g.fill(); if (on) { g.lineWidth = 3; g.strokeStyle = '#ffb23e'; g.stroke(); g.beginPath(); g.arc(x + 31 * U, py + ph / 2, 23 * U, 0, TAU); g.fillStyle = '#0f454e'; g.fill(); } icon(i, x + 31 * U, py + ph / 2, .82 * U); text(name, x + (pw + 56 * U) / 2, py + ph / 2 + (i ? 1 : -8 * U), 15.5 * U, on ? '#3a1d12' : '#e2f5f2', 'center', FONT, 900); if (!i) for (let k = 0; k < T.tank; k++) { round(x + (pw + 56 * U) / 2 - T.tank * 6 * U + k * 12 * U, py + ph - 21 * U, 10 * U, 9 * U, 2); g.fillStyle = k < tank ? '#35b4da' : on ? '#d8c3a0' : '#0a333d'; g.fill(); } if (phase === 'play') ui.push({ id: i, x, y: py - 4, w: pw, h: ph + 12 }); });
  g.restore(); if (e > 0) result(e, total);
};
const result = (e, total) => { const h = Math.min(H * .66, 440 * U), y = H - h * e, cw = Math.min(W - 40, 480), X = (W - cw) / 2, by = y + 64 * U, bh = h - 64 * U - 146 * U; g.fillStyle = '#fff0d4'; round(0, y, W, h + 60, 28 * U); g.fill(); const whole = taken.filter(i => i.whole).length, n = SCENES.reduce((a, s) => a + s.films.length, 0);
  text(whole === n ? 'ぜんぶ、1枚のまま' : `${n}枚のうち ${whole}枚を、1枚のまま`, W / 2, y + 38 * U, 22 * U, '#3a1d12', 'center', BIG, 400); tissue(X, by, cw, bh); const all = [...taken].sort((a, b) => b.mm2 - a.mm2).slice(0, 12), cols = Array.from({ length: all.length }, (_, k) => k + 1).sort((a, b) => Math.min((cw - 20) / b, (bh - 10) / Math.ceil(all.length / b)) - Math.min((cw - 20) / a, (bh - 10) / Math.ceil(all.length / a)))[0], rows = Math.ceil(all.length / cols), cell = Math.min((cw - 20) / cols, (bh - 10) / rows);
  all.forEach((i, k) => { const p = smooth(.8 + k * .07, 1.1 + k * .07, endT), x = W / 2 + (k % cols - (Math.min(cols, all.length - (k / cols | 0) * cols) - 1) / 2) * cell, yy = by + bh / 2 + ((k / cols | 0) - (rows - 1) / 2) * cell, s = cell * .98 / Math.max(i.w, i.h) * p; g.drawImage(i.img, x - i.w * s / 2, yy - 6 - i.h * s / 2, i.w * s, i.h * s); if (p > .9) text(`${i.p}`, x, yy + cell * .42, 12.5, i.whole ? '#c2561c' : '#8a6a52', 'center', FONT, 900); });
  text(`${Math.round(total * smooth(1, 2, endT))}点`, W / 2, by + bh + 30 * U, 30 * U, '#c2561c', 'center', BIG, 400); text(tears ? `破れた回数 ${tears}。大きいまま取るほど、点が高い` : '1度も破らなかった', W / 2, by + bh + 60 * U, 13 * U, '#6a4433', 'center');
  const bw = Math.min(230 * U, W - 44), yy = by + bh + 80 * U; round(W / 2 - bw / 2, yy, bw, 48 * U, 24 * U); g.fillStyle = '#0f454e'; g.fill(); text('もう一回', W / 2, yy + 25 * U, 16.5 * U, '#fff3df', 'center', FONT, 900); if (e > .9) ui.push({ id: 'again', x: W / 2 - bw / 2 - 4, y: yy - 8, w: bw + 8, h: 64 * U });
};
const draw = () => { g = screen; g.setTransform(DPR, 0, 0, DPR, 0, 0); drawWall(); g.save(); const j = calm ? 0 : shake; g.translate(OX + (Math.random() - .5) * j, OY + (Math.random() - .5) * j); const z = S * (1 + zoomT * .16); g.scale(z, z); g.globalAlpha = 1 - zoomT * 1.6; for (const f of films) drawFilm(f); g.globalAlpha = 1;
  for (const r of rings) { g.beginPath(); g.arc(r.x, r.y, r.r * (1 - (1 - r.t) ** 3), 0, TAU); g.lineWidth = (r.wet ? 3 : 9) * (1 - r.t); g.strokeStyle = r.wet ? `rgba(150,232,255,${1 - r.t})` : `rgba(255,243,207,${(1 - r.t) * .8})`; g.stroke(); } for (const b of bits) { g.globalAlpha = 1 - smooth(.9, 1.4, b.t); g.beginPath(); g.arc(b.x, b.y, b.r, 0, TAU); g.fillStyle = b.k > .5 ? '#f3d592' : '#d59b45'; g.fill(); } g.globalAlpha = 1; for (const d of drops) { g.beginPath(); g.arc(d.x, d.y + d.t * 80, 5, 0, TAU); g.fillStyle = '#8ee3fa'; g.fill(); }
  if (pin && tense > T.warn) { const k = clamp((tense - T.warn) / (1 - T.warn), 0, 1), q = calm ? 0 : k * 3; g.save(); g.translate(tip.x + (tip.x > 60 ? -74 : 74) + (Math.random() - .5) * q, tip.y - 34 + (Math.random() - .5) * q); g.rotate(-.1); g.font = `400 ${17 + k * 7}px ${BIG}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round'; g.lineWidth = 7; g.strokeStyle = '#7d3a12'; g.strokeText('ピリピリ', 0, 0); g.fillStyle = '#fff3df'; g.fillText('ピリピリ', 0, 0); g.restore(); }
  drawTool(); g.restore(); drawUI();
};

// ── 進める、入力 ─────────────────────────────────────────
const fit = () => { W = cv.clientWidth || innerWidth; H = cv.clientHeight || innerHeight; DPR = Math.min(2, devicePixelRatio || 1); cv.width = W * DPR; cv.height = H * DPR; U = clamp(Math.min(W / 390, H / 760), .82, 1.25); S = Math.min(W / 350, (H - 150 * U) / 470, 1.7); OX = W / 2; OY = (H - 104 * U) / 2 + 26 * U; wall = null; };
let last = 0; const frame = t => { let dt = Math.min(.05, (t - last) / 1000 || 0); last = t; clock += dt; if (finger && !finger.dead) aim(); for (let n = Math.max(1, Math.round(dt * 120)), i = 0; i < n; i++) step(dt / n);
  draw(); requestAnimationFrame(frame);
};
const aim = () => { tip.tx = (finger.x - OX) / S; tip.ty = (finger.y - finger.up - OY) / S; };
const pick = id => { if (id === 'sound') snd.toggle(); else if (id === 'again') reset(); else if (phase === 'play') { drop(); tool = id; tip.on = false; } snd.pick(); };
const at = e => { const r = cv.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
cv.addEventListener('pointerdown', e => { snd.start(); if (finger) return; const [x, y] = at(e), b = ui.find(b => x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h); if (b) { pick(b.id); return; } if (phase !== 'play' || y > H - 104 * U) return; try { cv.setPointerCapture(e.pointerId); } catch {} finger = { id: e.pointerId, x, y, up: e.pointerType === 'mouse' ? 0 : 54 }; aim(); tip.x = tip.tx; tip.y = tip.ty; tip.on = true; tip.dt = .1; if (tool === 1) grab(); });
cv.addEventListener('pointermove', e => { if (finger?.id === e.pointerId) [finger.x, finger.y] = at(e); else if (!finger && e.pointerType === 'mouse') { const [x, y] = at(e); tip.tx = (x - OX) / S; tip.ty = (y - OY) / S; } });
const up = e => { snd.start(); if (finger?.id !== e.pointerId) return; finger = null; tip.on = false; drop(); }; cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
cv.addEventListener('touchstart', e => e.preventDefault(), { passive: false }); cv.addEventListener('contextmenu', e => e.preventDefault());
addEventListener('keydown', e => { const k = { 1: 0, 2: 1, r: 'again', m: 'sound' }[e.key.toLowerCase()]; if (k !== undefined && !e.metaKey && !e.ctrlKey) { snd.start(); pick(k); } });
addEventListener('resize', fit); document.addEventListener('visibilitychange', () => { last = performance.now(); });
document.fonts?.load?.('400 20px "Mochiy Pop One"', 'めくる試しピリ枚のままぜんぶ点0123456789').catch(() => {}); document.fonts?.load?.('900 16px "Zen Maru Gothic"', '液ピンセットもう一回').catch(() => {}); document.fonts?.load?.('700 14px "Zen Maru Gothic"', '浮いた端をつまんでゆっくり折り返す急ぐと破れる').catch(() => {});
fit(); if (globalThis.__seed) seed = globalThis.__seed; reset();
globalThis.__earTest?.({ T, get films() { return films; }, get pin() { return pin; }, get tense() { return tense; }, get taken() { return taken; }, get fly() { return fly; }, get tears() { return tears; }, get phase() { return phase; }, get scene() { return scene; }, get tank() { return tank; }, get tool() { return tool; }, get ui() { return ui; }, get S() { return S; }, get OX() { return OX; }, get OY() { return OY; }, get hint() { return hint; } });
requestAnimationFrame(t => { last = t; frame(t); });
}
