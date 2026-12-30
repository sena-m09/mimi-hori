{
// ミミホリ 寝ころぶ試し — 頭を傾けると、液もかけらも低いほうへ流れる。手触りを決めるための、これだけの版
// 座標は耳の穴に固定（x は横、y は奥へ、口が y=0）。頭を傾けると、絵を回し、穴から見た重力の向きを変える
// ── 調整用の数字 ─────────────────────────────────────────
const T = {
  max: 125, drag: .5, follow: 9, key: 95,           // 傾く限り（度）、指1pxあたりの角度、頭がついてくる速さ、キーで傾く速さ（度/秒）
  g: 1050, slosh: .55,                              // 重力、急に傾けたときに液が置いていかれる強さ
  tank: 12, more: 6, per: 10, every: .26,           // 液の量（滴）、足す量、1滴の粒の数、垂れる間隔（秒）
  h: 16, rho: 2.1, k: 7500, near: 11000, visc: .09, // 液の粒: 届く距離、詰まり具合、押し合う強さ、近すぎるときの強さ、ねばり
  wall: .035,                                       // 壁に張りつく強さ
  soak: .034, drink: 22,                            // 粒1つがふれて1秒にふやける量、大きさのわりに吸う量（小さいほど吸う）
  dry: .3,                                          // 液が入らなくなる傾き（cos）
};
const clamp = (v, a, b) => v < a ? a : v > b ? b : v, lerp = (a, b, t) => a + (b - a) * t, smooth = (a, b, v) => { v = clamp((v - a) / (b - a), 0, 1); return v * v * (3 - 2 * v); };
const TAU = Math.PI * 2, RAD = Math.PI / 180, calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const rnd = seed => { let s = seed % 2147483646 + 1; return () => (s = s * 16807 % 2147483647) / 2147483647; };
const hex = c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16)), mix = (a, b, t) => { const p = hex(a), q = hex(b); return `rgb(${p.map((v, i) => Math.round(lerp(v, q[i], t))).join()})`; };
const cv = document.getElementById('c'), g = cv.getContext('2d'), live = document.getElementById('live');
const FONT = '"Zen Maru Gothic","Hiragino Maru Gothic ProN","Hiragino Sans",sans-serif', BIG = '"Mochiy Pop One","Hiragino Maru Gothic ProN","Hiragino Sans",sans-serif';
let W = 390, H = 844, S = 1, PX = 195, PY = 330, DPR = 1; const PANEL = 172, MID = 165; // 下の台の高さ、回す中心の深さ

// ── 音 ──────────────────────────────────────────────
const snd = (() => {
  let ac, out, noise, flow, flowF, on = true;
  const start = () => {
    if (!ac) {
      const AC = globalThis.AudioContext || globalThis.webkitAudioContext; if (!AC) return; ac = new AC(); out = ac.createGain(); out.gain.value = on ? .9 : 0; out.connect(ac.destination);
      noise = ac.createBuffer(1, ac.sampleRate, ac.sampleRate); const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      const s = ac.createBufferSource(); s.buffer = noise; s.loop = true; flowF = ac.createBiquadFilter(); flowF.type = 'bandpass'; flowF.Q.value = 2.2; flow = ac.createGain(); flow.gain.value = 0; s.connect(flowF); flowF.connect(flow); flow.connect(out); s.start();
    } if (ac.state !== 'running') ac.resume?.()?.catch?.(() => {});
  };
  const env = (p, t, a, v, d) => { p.gain.setValueAtTime(.0001, t); p.gain.exponentialRampToValueAtTime(v, t + a); p.gain.exponentialRampToValueAtTime(.0001, t + a + d); };
  const hit = (f, q, v, d, f2) => { if (!ac || !on) return; const t = ac.currentTime, s = ac.createBufferSource(), b = ac.createBiquadFilter(), p = ac.createGain(); s.buffer = noise; b.type = 'bandpass'; b.frequency.setValueAtTime(f, t); if (f2) b.frequency.exponentialRampToValueAtTime(f2, t + d); b.Q.value = q; env(p, t, .002, v, d); s.connect(b); b.connect(p); p.connect(out); s.start(t, Math.random() * .5); s.stop(t + d + .05); };
  const tone = (f, f2, v, d, at = 0) => { if (!ac || !on) return; const t = ac.currentTime + at, o = ac.createOscillator(), p = ac.createGain(); o.frequency.setValueAtTime(f, t); if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + d * .7); env(p, t, .004, v, d); o.connect(p); p.connect(out); o.start(t); o.stop(t + d + .05); };
  return { start, get on() { return on; }, toggle() { on = !on; if (out) out.gain.value = on ? .9 : 0; },
    flow(v) { if (!flow) return; const t = ac.currentTime; flow.gain.setTargetAtTime(v * .16, t, .06); flowF.frequency.setTargetAtTime(420 + v * 900 + Math.random() * 260, t, .05); }, // さらさら流れる音
    drop() { tone(620 + Math.random() * 160, 1500, .16, .07); }, bubble() { tone(420 + Math.random() * 500, 1100 + Math.random() * 600, .05, .04); },
    off(r) { hit(1100, 1.2, .6, .12, 3200); tone(lerp(420, 210, (r - 12) / 14), 700, .3, .13); }, knock(v, r) { tone(lerp(300, 130, (r - 12) / 14), 80, v, .07); hit(500, 2, v * .5, .03); },
    pat(r) { hit(320, .9, .6, .11); tone(150 - r * 2, 70, .3, .1); }, wet() { hit(900, 1, .12, .05); }, no: () => hit(500, 2, .25, .04),
    shine() { [523, 659, 784, 1047].forEach((f, i) => tone(f, 0, .13, .9, i * .08)); } };
})();
const buzz = p => { try { navigator.vibrate?.(p); } catch {} };

// ── 耳の穴の形 ─────────────────────────────────────────
// 左右の壁に浅いくぼみが1つずつある。横に近くまで傾けると、低いほうのくぼみに液がたまる
const END = 340, CELL = 4, GX = 30, GY = 112, X0 = -GX * CELL, Y0 = -88;
let flip = 1, rim, grid, pockets;
const hollow = (y, [c, len, d]) => Math.abs(y - c) < len / 2 ? d * Math.cos((y - c) / len * Math.PI) ** 2 : 0;
const cx = y => 9 * flip * Math.sin(Math.max(0, y) / 62), wide = (y, side) => (43 + 16 * smooth(34, -12, y) + hollow(y, side < 0 ? pockets[0] : pockets[1])) * (y < 285 ? 1 : Math.sqrt(Math.max(0, 1 - ((y - 285) / (END - 285)) ** 2)));
const shape = f => {
  flip = f; pockets = [[128, 124, 21], [212, 124, 21]]; if (f < 0) pockets.reverse(); rim = [];
  for (let y = -84; y <= END; y += y < 285 ? 6 : 2.5) rim.push({ x: cx(y) - wide(y, -1), y }); for (let y = END; y >= -84; y -= y > 285 ? 2.5 : 6) rim.push({ x: cx(y) + wide(y, 1), y });
  grid = new Float32Array(GX * 2 * GY); // 壁までの距離。穴の中が正
  for (let j = 0; j < GY; j++) for (let i = 0; i < GX * 2; i++) {
    const x = X0 + i * CELL, y = Y0 + j * CELL; let d = 1e9;
    for (let k = 0; k < rim.length - 1; k++) { const a = rim[k], b = rim[k + 1], ux = b.x - a.x, uy = b.y - a.y, t = clamp(((x - a.x) * ux + (y - a.y) * uy) / (ux * ux + uy * uy || 1), 0, 1); d = Math.min(d, Math.hypot(a.x + ux * t - x, a.y + uy * t - y)); }
    grid[j * GX * 2 + i] = y < END && x > cx(y) - wide(y, -1) && x < cx(y) + wide(y, 1) ? d : -d;
  }
};
const dist = (x, y) => { const u = clamp((x - X0) / CELL, 0, GX * 2 - 1.01), v = clamp((y - Y0) / CELL, 0, GY - 1.01), i = u | 0, j = v | 0, a = u - i, b = v - j, o = j * GX * 2 + i; return (grid[o] * (1 - a) + grid[o + 1] * a) * (1 - b) + (grid[o + GX * 2] * (1 - a) + grid[o + GX * 2 + 1] * a) * b; };
const normal = (x, y) => { const nx = dist(x + 2, y) - dist(x - 2, y), ny = dist(x, y + 2) - dist(x, y - 2), m = Math.hypot(nx, ny) || 1; return [nx / m, ny / m]; };

// ── 状態 ─────────────────────────────────────────────
let seed = Date.now() % 100000, water, lumps, dust, out, laid, stains, bubs, rings, tank, used, ang, want, av, aa, drip, dripT, phase, endT, clock = 0, hint = '', hintT = 0, told, keyDir = 0, speed = 0, wall = 0;
const say = (s, t = 3) => { hint = s; hintT = t; live.textContent = s; };
const lump = (r, x, y, nx, ny, size, loose) => ({ x, y, vx: 0, vy: 0, r: size, a: r() * TAU, va: 0, nx, ny, wet: 0, drunk: 0, need: size * size / T.drink, loose, jig: 0, tone: r(), pts: Array.from({ length: 11 }, () => .88 + r() * .2), hitT: 0 });
const reset = () => {
  const r = rnd(++seed * 13); shape(r() < .5 ? 1 : -1); water = []; lumps = []; dust = []; out = []; laid = []; stains = []; bubs = []; rings = []; tank = T.tank; used = 0; ang = want = av = aa = 0; drip = false; dripT = 0; phase = 'play'; endT = 0; told = {}; keyDir = 0;
  const stick = (y, side, size) => { const x = cx(y) + side * (wide(y, side) - size * .5), [nx, ny] = normal(x, y); lumps.push(lump(r, x, y, nx, ny, size, false)); };
  const j = () => (r() - .5) * 14;
  stick(pockets[0][0] + j(), -1, 18 + r() * 4); stick(pockets[1][0] + j(), 1, 18 + r() * 4); stick(62 + j(), flip, 11 + r() * 3); stick(266 + j(), -flip, 12 + r() * 3);
  { const q = 21 + r() * 4; lumps.push(lump(r, cx(END) + flip * 6, END - q * .62, 0, -1, q, false)); }
  for (let i = 0; i < 12; i++) dust.push({ x: cx(250) + (r() - .5) * 50, y: 180 + r() * 100, vx: 0, vy: 0, r: 2 + r() * 2.4, a: r() * TAU, k: r() });
  say('横にドラッグして、頭を傾ける', 6);
};
const down = () => [Math.sin(ang), Math.cos(ang)]; // 穴から見た「下」
const toScreen = (x, y) => { const c = Math.cos(ang), s = Math.sin(ang), v = y - MID; return [PX + (x * c - v * s) * S, PY + (x * s + v * c) * S]; };
const turn = (vx, vy) => { const c = Math.cos(ang), s = Math.sin(ang); return [(vx * c - vy * s) * S, (vx * s + vy * c) * S]; };
const refill = () => { tank = T.more; say('液を足した', 2); snd.drop(); };
const press = () => { snd.start(); if (phase !== 'play') return; if (tank <= 0) { refill(); return; } drip = true; };
const pour = dt => {
  dripT -= dt; if (!drip || dripT > 0 || phase !== 'play') return; if (tank <= 0) { drip = false; return; }
  if (Math.cos(ang) < T.dry) { drip = false; snd.no(); say('耳が横を向いていて、液が入らない', 2.6); return; }
  dripT = T.every; tank--; used++; snd.drop(); const [gx, gy] = down();
  for (let i = 0; i < T.per; i++) { const a = i < 3 ? i / 3 * TAU : i / (T.per - 3) * TAU, q = i < 3 ? 4 : 11; water.push({ x: cx(0) + Math.cos(a) * q, y: 6 + Math.sin(a) * q, vx: gx * 90, vy: gy * 90, px: 0, py: 0 }); }
  if (!told.flow && used >= 3) { told.flow = 1; say('液は低いほうへ流れる。ぬらしたい所へ送る', 4); } if (tank === 0) say('液を使い切った。もう一度押すと足せる', 4);
};

// ── 動き ─────────────────────────────────────────────
const leave = (b, kind) => { const [x, y] = toScreen(b.x, b.y), [vx, vy] = turn(b.vx, b.vy); out.push({ kind, x, y, vx: clamp(vx, -260, 260), vy, r: b.r ?? 4, a: b.a ?? 0, va: b.va ?? 0, b }); };
const fluid = (dt, gx, gy) => { // 液。粒どうしが近すぎれば押し合い、離れかければ引き合う
  const n = water.length, h = T.h, rho = fluid.rho, near = fluid.near; let sum = 0;
  for (const p of water) { const ex = aa * (p.y - MID) * T.slosh, ey = -aa * p.x * T.slosh; p.vx += (gx * T.g + ex) * dt; p.vy += (gy * T.g + ey) * dt; }
  for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) { const p = water[i], q = water[j], dx = q.x - p.x; if (dx > h || dx < -h) continue; const dy = q.y - p.y, d = Math.hypot(dx, dy); if (d >= h || d < .001) continue; const w = (1 - d / h) * T.visc, ax = (q.vx - p.vx) * w * .5, ay = (q.vy - p.vy) * w * .5; p.vx += ax; p.vy += ay; q.vx -= ax; q.vy -= ay; }
  for (let i = 0; i < n; i++) { const p = water[i], v = Math.hypot(p.vx, p.vy); if (v > 760) { p.vx *= 760 / v; p.vy *= 760 / v; } p.px = p.x; p.py = p.y; p.x += p.vx * dt; p.y += p.vy * dt; rho[i] = near[i] = 0; }
  const pairs = []; for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) { const p = water[i], q = water[j], dx = q.x - p.x; if (dx > h || dx < -h) continue; const dy = q.y - p.y; if (dy > h || dy < -h) continue; const d = Math.hypot(dx, dy); if (d >= h) continue; const w = 1 - d / h; rho[i] += w * w; rho[j] += w * w; near[i] += w * w * w; near[j] += w * w * w; pairs.push(i, j, w, d < .01 ? .7 : dx / d, d < .01 ? .7 : dy / d); }
  for (let k = 0; k < pairs.length; k += 5) { const i = pairs[k], j = pairs[k + 1], w = pairs[k + 2], P = T.k * (rho[i] + rho[j] - 2 * T.rho), N = T.near * (near[i] + near[j]), D = clamp(dt * dt * (P * w + N * w * w) * .5, -.35, 2.2), x = pairs[k + 3] * D, y = pairs[k + 4] * D; water[i].x -= x; water[i].y -= y; water[j].x += x; water[j].y += y; }
  for (const p of water) {
    for (const b of lumps) { const dx = p.x - b.x, dy = p.y - b.y, R = b.r + 3; if (dx > R + 5 || dx < -R - 5) continue; const d = Math.hypot(dx, dy) || 1; if (d < R + 4) { b.touch = (b.touch ?? 0) + 1; b.last = p; b.fx = (b.fx ?? 0) + p.vx; b.fy = (b.fy ?? 0) + p.vy; } if (d < R) { const m = R - d; p.x += dx / d * m; p.y += dy / d * m; } }
    let d = dist(p.x, p.y); if (d < 3) { const [nx, ny] = normal(p.x, p.y); p.x += nx * (3 - d); p.y += ny * (3 - d); }
    p.vx = (p.x - p.px) / dt; p.vy = (p.y - p.py) / dt; if (d < 6) { const f = 1 - T.wall; p.vx *= f; p.vy *= f; } sum += Math.hypot(p.vx, p.vy);
  }
  speed = n ? sum / n * Math.min(1, n / 40) : 0; const gone = water.filter(p => p.y < -18); if (gone.length) { gone.forEach(p => leave(p, 'water')); water = water.filter(p => p.y >= -18); }
};
fluid.rho = new Float32Array(4096); fluid.near = new Float32Array(4096);
const roll = (b, dt, gx, gy) => { // 外れたかたまりと粉。壁を転がり、液に流される
  b.vx += (gx * T.g * .9 + aa * (b.y - MID) * T.slosh) * dt; b.vy += (gy * T.g * .9 - aa * b.x * T.slosh) * dt;
  if (b.touch) { const k = Math.min(.5, b.touch * dt * (b.pts ? .55 : 3)); b.vx += (b.fx / b.touch - b.vx) * k; b.vy += (b.fy / b.touch - b.vy) * k; } const v = Math.hypot(b.vx, b.vy); if (v > 620) { b.vx *= 620 / v; b.vy *= 620 / v; }
  b.x += b.vx * dt; b.y += b.vy * dt; b.hitT -= dt; const d = dist(b.x, b.y);
  if (d < b.r) { const [nx, ny] = normal(b.x, b.y), push = Math.min(b.r - d, .8), vn = b.vx * nx + b.vy * ny; b.x += nx * push; b.y += ny * push; if (vn < 0) { b.vx -= nx * vn * 1.22; b.vy -= ny * vn * 1.22; if (b.pts && vn < -70 && b.hitT <= 0) { b.hitT = .1; snd.knock(clamp(-vn / 900, .04, .35), b.r); if (vn < -200) buzz(6); } } const f = Math.exp(-dt * .7), t = -b.vx * ny + b.vy * nx; b.vx *= f; b.vy *= f; b.va = lerp(b.va, t / b.r, .2); }
  b.a += b.va * dt;
};
const step = dt => {
  want = clamp(want + keyDir * T.key * RAD * dt, -T.max * RAD, T.max * RAD); const was = av; ang += (want - ang) * Math.min(1, dt * T.follow); av = (ang - (step.a ?? ang)) / dt; step.a = ang; aa = clamp(lerp(aa, (av - was) / dt, .25), -22, 22);
  const [gx, gy] = down(); pour(dt); for (const b of [...lumps, ...dust]) { b.touch = 0; b.fx = b.fy = 0; b.last = null; }
  fluid(dt, gx, gy);
  for (const b of dust) for (const p of water) if (Math.abs(p.x - b.x) < 9 && Math.abs(p.y - b.y) < 9) { b.touch++; b.fx += p.vx; b.fy += p.vy; }
  for (const b of lumps) if (!b.loose) {
    b.jig = Math.max(0, b.jig - dt * 3); if (!b.touch) continue; const d = b.touch * T.soak * 18 / b.r * dt; b.wet += d; b.drunk += d * b.need; b.jig = Math.max(b.jig, smooth(.6, 1, b.wet) * .6);
    if (b.drunk >= 1 && b.last) { b.drunk--; water = water.filter(p => p !== b.last); } if (Math.random() < dt * 5) { const a = Math.random() * TAU; bubs.push({ x: b.x + Math.cos(a) * b.r, y: b.y + Math.sin(a) * b.r, r: 1.5 + Math.random() * 2.5, t: 0 }); if (Math.random() < .5) snd.bubble(); }
    if (b.wet > .15 && !told.soak) { told.soak = 1; say('しみてきた。ふやけきると、壁から外れる', 3.4); }
    if (b.wet >= 1) { b.loose = true; b.wet = 1; b.vx = b.nx * 90; b.vy = b.ny * 90; rings.push({ x: b.x, y: b.y, r: b.r + 26, t: 0 }); snd.off(b.r); buzz([10, 20, 24]); for (let i = 0; i < 3; i++) dust.push({ x: b.x + b.nx * b.r, y: b.y + b.ny * b.r, vx: b.nx * 60 + (Math.random() - .5) * 120, vy: b.ny * 60 + (Math.random() - .5) * 120, r: 2 + Math.random() * 2, a: 0, k: Math.random() }); if (!told.out) { told.out = 1; say('外れた。耳が下を向くまで傾けると、転がり出る', 4.5); } }
  }
  const free = lumps.filter(b => b.loose); for (const b of free) roll(b, dt, gx, gy); for (const b of dust) { b.hitT ??= 0; b.va ??= 0; roll(b, dt, gx, gy); }
  for (const b of free) for (const o of lumps) { if (b === o) continue; const dx = b.x - o.x, dy = b.y - o.y, d = Math.hypot(dx, dy) || 1, m = b.r + o.r - d; if (m <= 0) continue; const nx = dx / d, ny = dy / d, p = Math.min(m, .8) * (o.loose ? .5 : 1), v = (b.vx - o.vx) * nx + (b.vy - o.vy) * ny; b.x += nx * p; b.y += ny * p; if (o.loose) { o.x -= nx * p; o.y -= ny * p; } if (v < 0) { const q = v * (o.loose ? .55 : 1.1); b.vx -= nx * q; b.vy -= ny * q; if (o.loose) { o.vx += nx * q; o.vy += ny * q; } } }
  for (const b of free) if (b.y < -30) leave(b, 'lump'); for (const b of dust) if (b.y < -16) leave(b, 'dust'); lumps = lumps.filter(b => !b.loose || b.y >= -30); dust = dust.filter(b => b.y >= -16);
  fall(dt);
};
const table = () => { const w = Math.min(W - 24, 430 * S), y = H - PANEL + 14; return { x: (W - w) / 2, y, w, h: 74 }; };
const fall = dt => { // 口から出たもの。画面の下のティッシュへ落ちる
  const t = table(); for (const o of out) {
    o.vy += 1300 * dt; o.x += o.vx * dt; o.y += o.vy * dt; o.a += o.va * dt; const r = o.r * S; if (o.x < t.x + r + 8) { o.x = t.x + r + 8; o.vx = Math.abs(o.vx) * .3; } if (o.x > t.x + t.w - r - 8) { o.x = t.x + t.w - r - 8; o.vx = -Math.abs(o.vx) * .3; }
    if (o.y < t.y + t.h * .5 - r * .3 + (o.r * 7 % 14)) continue; o.dead = 1;
    if (o.kind === 'water') { if (stains.length < 160) stains.push({ x: o.x - t.x, y: o.y - t.y, r: 7 + Math.random() * 7 }); if (Math.random() < .3) snd.wet(); }
    else { if (o.kind === 'lump') { for (const l of laid) if (l.lump) { const m = (o.r + l.r) * S * .9 - Math.abs(o.x - l.x - t.x); if (m > 0) o.x = clamp(o.x + (o.x < l.x + t.x ? -m : m), t.x + r + 8, t.x + t.w - r - 8); } snd.pat(o.r); buzz(18); } laid.push({ x: o.x - t.x, y: o.y - t.y, r: o.r, a: o.a, b: o.b, lump: o.kind === 'lump', t: 0 }); if (o.kind === 'lump' && !lumps.length && !out.some(q => q.kind === 'lump' && !q.dead)) { phase = 'end'; endT = 0; drip = false; snd.shine(); } }
  } out = out.filter(o => !o.dead);
};

// ── 絵 ──────────────────────────────────────────────
const text = (t, x, y, px, c, align = 'left', f = FONT, w = 700) => { g.font = `${w} ${px}px ${f}`; g.textAlign = align; g.textBaseline = 'middle'; g.fillStyle = c; g.fillText(t, x, y); };
const round = (x, y, w, h, r) => { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); };
const stroke = (w, c) => { g.lineWidth = w; g.strokeStyle = c; g.stroke(); };
const cave = () => { g.beginPath(); rim.forEach((p, i) => g[i ? 'lineTo' : 'moveTo'](p.x, p.y)); };
const FX = 90, FY = 190, FC = 2, FX0 = -90, FY0 = -24, field = new Float32Array(FX * FY), wet = document.createElement('canvas'); wet.width = FX; wet.height = FY; const wg = wet.getContext('2d'), img = wg.createImageData(FX, FY);
const drawWater = () => { // 粒をならして、ひとつながりの液に見せる。上の面だけ明るい
  if (!water.length) return; field.fill(0); const R = 12, q = Math.ceil(R / FC);
  for (const p of water) { const u = (p.x - FX0) / FC, v = (p.y - FY0) / FC, i0 = Math.round(u), j0 = Math.round(v); for (let j = Math.max(0, j0 - q); j <= Math.min(FY - 1, j0 + q); j++) for (let i = Math.max(0, i0 - q); i <= Math.min(FX - 1, i0 + q); i++) { const d = 1 - ((i - u) ** 2 + (j - v) ** 2) * FC * FC / (R * R); if (d > 0) field[j * FX + i] += d * d; } }
  const [gx, gy] = down(), ox = Math.round(-gx * 3), oy = Math.round(-gy * 3), D = img.data;
  for (let j = 0; j < FY; j++) for (let i = 0; i < FX; i++) { const f = field[j * FX + i], o = (j * FX + i) * 4; if (f < .2) { D[o + 3] = 0; continue; } const u = i + ox, v = j + oy, up = u < 0 || v < 0 || u >= FX || v >= FY ? 0 : field[v * FX + u], top = 1 - smooth(.2, .8, up), deep = smooth(.6, 2.4, f); D[o] = lerp(lerp(112, 66, deep), 196, top); D[o + 1] = lerp(lerp(214, 180, deep), 243, top); D[o + 2] = lerp(lerp(240, 214, deep), 255, top); D[o + 3] = smooth(.22, .62, f) * lerp(205, 245, top); }
  wg.putImageData(img, 0, 0); g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high'; g.drawImage(wet, FX0 - FC / 2, FY0 - FC / 2, FX * FC, FY * FC);
};
const drawLump = (b, light = 0) => { // 乾いているときは白っぽく、ふやけると飴色
  const j = b.jig && !calm ? Math.sin(clock * 34) * b.jig * 1.6 : 0, w = b.wet; g.save(); g.translate(b.x + j, b.y); g.rotate(b.a); const path = k => { const P = b.pts.map((q, i) => { const a = i / b.pts.length * TAU, r = b.r * lerp(q, 1, w * .5) * k; return [Math.cos(a) * r, Math.sin(a) * r]; }), n = P.length, m = i => [(P[i % n][0] + P[(i + 1) % n][0]) / 2, (P[i % n][1] + P[(i + 1) % n][1]) / 2]; g.beginPath(); g.moveTo(...m(n - 1)); for (let i = 0; i < n; i++) g.quadraticCurveTo(...P[i], ...m(i)); g.closePath(); };
  path(1); g.lineJoin = 'round'; stroke(5, mix('#a9772f', '#8f561f', w)); g.fillStyle = mix('#ecca7c', '#d58a2c', w); g.fill(); g.save(); g.clip(); g.rotate(-b.a - light); g.beginPath(); g.arc(-b.r * .1, b.r * 1.05, b.r * .95, 0, TAU); g.fillStyle = mix('#cda052', '#b06a1e', w); g.globalAlpha = .55; g.fill(); g.globalAlpha = 1; g.beginPath(); g.ellipse(-b.r * .3, -b.r * .42, b.r * .36, b.r * .2, -.4, 0, TAU); g.fillStyle = mix('#fff0c4', '#ffd98c', w); g.fill(); g.restore(); g.restore();
};
const roots = b => { // 壁とのつながり。ふやけるほど細くなる
  const tx = -b.ny, ty = b.nx; g.lineCap = 'round'; for (const k of [-.9, -.3, .3, .9]) { g.beginPath(); g.moveTo(b.x + tx * b.r * k * .7, b.y + ty * b.r * k * .7); g.lineTo(b.x + tx * b.r * k * 1.35 - b.nx * b.r * .8, b.y + ty * b.r * k * 1.35 - b.ny * b.r * .8); stroke(lerp(b.r * .42, 2, clamp(b.wet, 0, 1)), mix('#b98a40', '#a8641f', b.wet)); }
};
const speck = (x, y, r, a, k) => { g.save(); g.translate(x, y); g.rotate(a); g.beginPath(); g.moveTo(-r, -r * .5); g.lineTo(r * .3, -r); g.lineTo(r, r * .3); g.lineTo(-r * .2, r); g.closePath(); g.fillStyle = k > .5 ? '#f3cf86' : '#d29a4a'; g.fill(); g.restore(); };
const drawHead = () => { // 横になった頭。口（y=0）の上が部屋、下が頭の中
  g.lineJoin = g.lineCap = 'round'; const ear = (d, c) => { g.beginPath(); g.moveTo(-112 + d, 40); g.bezierCurveTo(-132 + d, -34 + d * .4, -88, -58 + d, -58, -20 + d * .5); g.lineTo(-52, 40); g.closePath(); g.moveTo(52, 40); g.bezierCurveTo(56, -50 + d * .6, 104, -98 + d, 146 - d, -62 + d); g.bezierCurveTo(176 - d, -34, 164 - d, 10, 158 - d, 40); g.closePath(); g.fillStyle = c; g.fill(); };
  g.save(); g.scale(flip, 1); ear(-6, '#e0a084'); ear(0, '#ffe0cc'); ear(15, '#fbbfa3'); g.restore();
  g.beginPath(); g.arc(0, 1794, 1800, 0, TAU); g.save(); const f = g.createLinearGradient(0, 0, 0, 640); f.addColorStop(0, '#fcc3a7'); f.addColorStop(1, '#e79f87'); g.fillStyle = f; g.fill(); stroke(16, '#ffe0cc'); g.clip();
  for (const [w, c] of [[170, 'rgba(255,224,204,.24)'], [92, 'rgba(255,226,206,.36)']]) { cave(); stroke(w, c); } g.restore();
  g.save(); g.beginPath(); g.arc(0, 1794, 1808, 0, TAU); g.clip(); cave(); stroke(22, '#fff0e2'); g.restore();
  g.save(); g.beginPath(); g.arc(0, 1794, 1808, 0, TAU); g.clip(); cave(); const q = g.createLinearGradient(0, -10, 0, END); q.addColorStop(0, '#b98a7a'); q.addColorStop(.35, '#8d645e'); q.addColorStop(1, '#5d444a'); g.fillStyle = q; g.fill(); cave(); g.clip(); cave(); stroke(26, 'rgba(46,28,34,.16)'); cave(); stroke(9, 'rgba(255,220,196,.2)'); g.restore();
};
const drawDropper = () => { if (phase === 'end') return; const k = clamp((Math.cos(ang) - .1) / .3, 0, 1); if (k <= 0) return; const [x, y] = toScreen(cx(0), -8), up = (1 - k) * 60 + (drip ? 0 : 6), v = y - up; g.save(); g.globalAlpha = k; g.lineJoin = 'round';
  g.beginPath(); g.moveTo(x - 3, v); g.lineTo(x - 9, v - 26); g.lineTo(x - 9, v - 92); g.lineTo(x + 9, v - 92); g.lineTo(x + 9, v - 26); g.lineTo(x + 3, v); g.closePath(); stroke(4, '#2b7f95'); g.fillStyle = 'rgba(222,246,250,.92)'; g.fill(); const h = 62 * clamp(tank / T.tank, 0, 1); g.fillStyle = '#4cbee0'; g.fillRect(x - 6.5, v - 26 - h, 13, h); g.fillStyle = 'rgba(255,255,255,.8)'; g.fillRect(x - 5, v - 86, 2.6, 54);
  const s = drip ? 3 : 0; round(x - 13 + s, v - 128, 26 - s * 2, 38, 12); stroke(4, '#a34d2c'); g.fillStyle = '#ff9468'; g.fill(); g.restore(); };
let ui = []; const drawUI = () => {
  ui = []; const t = table(); g.fillStyle = '#0b3841'; g.fillRect(0, H - PANEL, W, PANEL); g.fillStyle = '#15505a'; g.fillRect(0, H - PANEL, W, 5);
  round(t.x + 2, t.y + 4, t.w, t.h, 7); g.fillStyle = 'rgba(0,0,0,.25)'; g.fill(); round(t.x, t.y, t.w, t.h, 7); g.fillStyle = '#fffdf6'; g.fill(); g.save(); g.clip(); for (const s of stains) { g.beginPath(); g.arc(t.x + s.x, t.y + s.y, s.r, 0, TAU); g.fillStyle = 'rgba(150,214,230,.22)'; g.fill(); } g.beginPath(); g.moveTo(t.x + t.w / 2, t.y); g.lineTo(t.x + t.w / 2, t.y + t.h); stroke(1.4, '#e7dfd0'); g.restore();
  for (const l of laid) if (!l.lump) speck(t.x + l.x, t.y + l.y, l.r * S, l.a, l.b.k); for (const l of laid) if (l.lump) { l.t += 1 / 60; const k = 1 - .16 * Math.max(0, 1 - l.t * 5); g.save(); g.translate(t.x + l.x, t.y + l.y); g.scale(S / k, S * k); g.beginPath(); g.ellipse(2, l.r * .8, l.r, l.r * .35, 0, 0, TAU); g.fillStyle = 'rgba(90,60,40,.16)'; g.fill(); drawLump({ ...l.b, x: 0, y: 0, a: l.a, jig: 0 }); g.restore(); }
  for (const o of out) if (o.kind === 'water') { g.beginPath(); g.arc(o.x, o.y, 5 * S, 0, TAU); g.fillStyle = '#7fd6ee'; g.fill(); } else if (o.kind === 'dust') speck(o.x, o.y, o.r * S, o.a, o.b.k); else { g.save(); g.translate(o.x, o.y); g.scale(S, S); drawLump({ ...o.b, x: 0, y: 0, a: o.a, jig: 0 }); g.restore(); }
  const by = t.y + t.h + 12, bh = 58, bw = Math.min(250, W * .6), bx = (W - bw) / 2, end = phase === 'end', add = !end && tank <= 0; round(bx, by + 4, bw, bh, 29); g.fillStyle = '#06262d'; g.fill(); const p = drip ? 3 : 0; round(bx, by + p, bw, bh, 29); g.fillStyle = end || add ? '#ffd27a' : '#7fdcf0'; g.fill(); text(end ? 'もう一回' : add ? '液を足す' : '液をたらす', W / 2, by + p + (end || add ? 29 : 22), 19, '#12363f', 'center', FONT, 900);
  if (!end && !add) { for (let i = 0; i < T.tank; i++) { g.beginPath(); g.arc(W / 2 + (i - (T.tank - 1) / 2) * 13, by + p + 43, 4, 0, TAU); if (i < tank) { g.fillStyle = '#12758f'; g.fill(); } else stroke(1.4, 'rgba(18,117,143,.5)'); } } ui.push({ id: end ? 'again' : 'drip', x: bx, y: by, w: bw, h: bh + 6 });
  g.lineJoin = 'round'; g.font = `400 17px ${BIG}`; g.textAlign = 'left'; g.textBaseline = 'middle'; g.lineWidth = 6; g.strokeStyle = 'rgba(20,34,40,.8)'; g.strokeText('寝ころぶ試し', 16, 31); text('寝ころぶ試し', 16, 31, 17, '#fff3df', 'left', BIG, 400);
  const btn = (x, id, draw) => { g.beginPath(); g.arc(x, 31, 21, 0, TAU); g.fillStyle = 'rgba(6,40,50,.78)'; g.fill(); g.lineWidth = 2.4; g.strokeStyle = '#fff3df'; g.lineCap = 'round'; draw(x, 31); ui.push({ id, x: x - 24, y: 7, w: 48, h: 48 }); };
  btn(W - 34, 'sound', (x, y) => { g.beginPath(); g.moveTo(x - 9, y - 3); g.lineTo(x - 5, y - 3); g.lineTo(x, y - 8); g.lineTo(x, y + 8); g.lineTo(x - 5, y + 3); g.lineTo(x - 9, y + 3); g.closePath(); g.stroke(); g.beginPath(); if (snd.on) g.arc(x + 2, y, 6, -.9, .9); else { g.moveTo(x + 4, y - 4); g.lineTo(x + 10, y + 4); g.moveTo(x + 10, y - 4); g.lineTo(x + 4, y + 4); } g.stroke(); });
  btn(W - 84, 'reset', (x, y) => { g.beginPath(); g.arc(x, y, 8, -.6, 4.4); g.stroke(); g.beginPath(); g.moveTo(x + 7.5, y - 10); g.lineTo(x + 7, y - 4); g.lineTo(x + 1, y - 5); g.stroke(); });
  if (end) { const k = smooth(.3, .9, endT); if (k > 0) { const w = Math.min(W - 48, 300), y = 78 - (1 - k) * 16; g.globalAlpha = k; round((W - w) / 2, y, w, 92, 18); g.fillStyle = '#fff6e6'; g.fill(); text('ぜんぶ出た', W / 2, y + 32, 23, '#6a4433', 'center', BIG, 400); text(`使った液 ${used}滴`, W / 2, y + 66, 16, '#6a4433', 'center'); g.globalAlpha = 1; } }
  else if (hintT > 0) { const a = Math.min(1, hintT * 2); g.globalAlpha = a; g.font = `700 14px ${FONT}`; const w = g.measureText(hint).width + 32; const side = W > 800, hx = side ? 170 + w / 2 : W / 2, hy = side ? 31 : H - PANEL - 31; round(hx - w / 2, hy - 17, w, 34, 17); g.fillStyle = 'rgba(6,40,50,.86)'; g.fill(); text(hint, hx, hy, 14, '#fff3df', 'center'); g.globalAlpha = 1; }
};
const draw = () => {
  g.setTransform(DPR, 0, 0, DPR, 0, 0); const b = g.createLinearGradient(0, 0, 0, H); b.addColorStop(0, '#0f454e'); b.addColorStop(1, '#1d6670'); g.fillStyle = b; g.fillRect(0, 0, W, H);
  g.save(); g.translate(PX, PY); g.scale(S, S); g.rotate(ang); g.translate(0, -MID); drawHead();
  g.save(); cave(); g.clip(); for (const l of lumps) if (!l.loose) roots(l); for (const l of lumps) drawLump(l, ang); for (const d of dust) speck(d.x, d.y, d.r, d.a, d.k); drawWater();
  for (const q of bubs) { g.beginPath(); g.arc(q.x, q.y, q.r, 0, TAU); stroke(1.3, `rgba(236,252,255,${1 - q.t / .7})`); } g.restore();
  for (const r of rings) { g.beginPath(); g.arc(r.x, r.y, r.r * (1 - (1 - r.t) ** 3), 0, TAU); stroke(9 * (1 - r.t), `rgba(255,243,207,${(1 - r.t) * .8})`); } g.restore(); drawDropper(); drawUI();
};

// ── 操作 ─────────────────────────────────────────────
const at = (x, y) => ui.find(u => x >= u.x && x <= u.x + u.w && y >= u.y && y <= u.y + u.h)?.id, touch = new Map(); // 指は何本でも。片手で傾けながら、もう片方で垂らせる
cv.addEventListener('pointerdown', e => { e.preventDefault(); cv.focus({ preventScroll: true }); snd.start(); const id = at(e.clientX, e.clientY); if (id === 'sound') return snd.toggle(); if (id === 'reset' || id === 'again') return reset(); try { cv.setPointerCapture(e.pointerId); } catch {} touch.set(e.pointerId, { id: id ?? 'tilt', x: e.clientX }); if (id === 'drip') press(); });
cv.addEventListener('pointermove', e => { const t = touch.get(e.pointerId); if (t?.id !== 'tilt') return; want = clamp(want + (e.clientX - t.x) * T.drag * RAD, -T.max * RAD, T.max * RAD); t.x = e.clientX; });
const lift = e => { const t = touch.get(e.pointerId); touch.delete(e.pointerId); if (t?.id === 'drip') drip = false; }; for (const k of ['pointerup', 'pointercancel', 'lostpointercapture']) cv.addEventListener(k, lift);
addEventListener('keydown', e => { if (e.metaKey || e.ctrlKey || e.altKey) return; const k = e.key; if (k === 'ArrowLeft' || k === 'ArrowRight') keyDir = k === 'ArrowLeft' ? -1 : 1; else if (k === ' ' || k === 'Enter') { if (!e.repeat) phase === 'end' ? reset() : press(); } else if (k === 'r' || k === 'R') reset(); else if (k === 'm' || k === 'M') snd.toggle(); else return; e.preventDefault(); snd.start(); });
addEventListener('keyup', e => { if (e.key === 'ArrowLeft' && keyDir < 0 || e.key === 'ArrowRight' && keyDir > 0) keyDir = 0; if (e.key === ' ' || e.key === 'Enter') drip = false; }); addEventListener('blur', () => { keyDir = 0; drip = false; });
const fit = () => { W = innerWidth; H = innerHeight; DPR = Math.min(3, devicePixelRatio || 1); cv.width = W * DPR; cv.height = H * DPR; const top = 104, room = H - PANEL - top; S = clamp(Math.min(W / 372, room / 390), .5, 1.6); PX = W / 2; PY = top + room / 2 + 10 * S; };
addEventListener('resize', fit);
let last = 0, acc = 0; const frame = now => {
  const dt = Math.min(.05, (now - last) / 1000 || 0); last = now; clock += dt; hintT -= dt; if (phase === 'end') endT += dt; acc += dt; while (acc >= 1 / 120) { acc -= 1 / 120; step(1 / 120); }
  for (const b of bubs) { b.t += dt; const [gx, gy] = down(); b.x -= gx * 22 * dt; b.y -= gy * 22 * dt; } bubs = bubs.filter(b => b.t < .7); for (const r of rings) r.t += dt * 2; rings = rings.filter(r => r.t < 1); snd.flow(clamp((speed - 25) / 260, 0, 1)); draw(); requestAnimationFrame(frame);
};
document.addEventListener('visibilitychange', () => { if (document.hidden) snd.flow(0); });
fit(); reset(); requestAnimationFrame(frame);
}
