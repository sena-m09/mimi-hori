{
// ミミホリ — 暗い耳の穴を奥へ進み、見つけた大物は断面で抜く試作。レベル3まで
// 上から: 調整用の数字 / 中身の並び / 共通 / 音 / 断面（side） / 上から（above） / 切り替わり / 画面の部品 / 入力
// 断面と上からは、それぞれ自分の座標と動きを持つ。どちらを動かすかは mode と turn が決める
// ── 調整用の数字（手触りはここで変える） ─────────────────────────
const SIDE = { // 断面。大物を抜く手応え
  free: 1.4, cork: .75, burst: 620,                                   // くっつきゼロのときのちぎれにくさ、くびれで踏ん張る秒数、抜けた勢い
  // 乾いた所と粘る所があるもの: 乾いた所は液に弱く、粘る所は液がないと取れない。ぬれ具合は左右べつべつ
  crumbleAt: .32, crumble: .75, dryOff: .02,               // 崩れ始めるぬれ具合、崩れる速さ、乾く速さ
  gooRub: .035, gooTorn: .22, gooB: 1260, gooMelt: .95, soak: 1.2, splash: .3,      // 乾いた粘りをこする効き、粘りの切れにくさ、溶ける速さ、乾いた所への直撃と飛び散り
  pass: .08, cross: .55, flat: .95,                                   // 液が通り道の乾いた所をぬらす量、粘り同士で左右にしみる速さ、塊の割れやすさ
  // 曲がり角。皮は塊についたまま滑る。こぶが出っぱりを越えるあいだに、逃がす隙間と、引く向きと、やわらかさを見る
  drag: 95, stiffK: 700, stiffB: 1.35, softB: 700, slow: 6,                     // 皮1か所の重さ、塊の硬さ、引く力でのちぎれにくさ、ふやけた所のちぎれる力、滑る速さの抑え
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
const ABOVE = { // 上から。奥へ進みながら、小さいものを取る
  light: 170, pace: 190, stop: 84, ahead: 74, here: 145,            // 明かりが届く先、進む速さ（1秒に、平均）、大物のどれだけ手前で止まるか、次のもののどれだけ手前で止まるか、もう目の前にあるとみなす深さ
  peek: 90,                                                        // 大物を抜いたあとに、自動で進む量
  gentle: [25, 90], rough: [520, 950], roughEff: .3,               // 指の速さ（px/秒）。ここまでは弱い／ここから雑、雑なときの効き
  painFrom: 620, pain: 1.7, bare: .1, calmDown: .8, shut: .7,      // 痛がり始める速さ、たまる早さ、何もない壁をこすったとき、引く早さ、ビクッとしてから入れるまでの秒数
  scoop: 6.5, scoopWet: .45, chip: 4.2, fall: 85,                  // かけらがはがれる速さ、ぬれて張りついたときの効き、雑にこすって落ちる早さ、落ちる深さ
  spill: 1250, room: 3, suck: .75, suckWet: 4, suckLoose: 9,       // 運んでいてこぼす速さ、耳かきに乗る数、吸引の効き（乾いたもの、ぬれたもの、はがれたもの）
  drop: .3, dwell: .3,                                             // 1滴のぬれ具合、指を置いたまま大物にふれて断面へ移るまでの秒数
};
const TURN = { into: .55, back: .5 };                              // 上からと断面が切り替わる秒数

// ── 中身の並び ─────────────────────────────────────────
// 大物の場所。z: 上から進んだときの深さ、a: 上から見て寄っている向き。形は遊ぶたびに変わり、plugs.js の makePlug が種（数）から作る
const SEATS = [{ z: 396, a: -2.3 }, { z: 892, a: -.62 }, { z: 1484, a: 2.5 }], SEATS3 = [{ z: 560, a: -2.3 }, { z: 1330, a: -.62 }]; let PLUGS: PlacedPlug[] = [];
// レベル2の大物。しかけをその場で作ると解けないものが混ざるので、test/level2.mjs で流して合格した種だけを並べる
const KNOTS = [[1, 2, 7, 8, 11, 13, 14, 17, 18, 19, 21, 22], [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14], [303, 304, 307, 310, 316, 502, 504, 505, 507, 512, 513, 710, 711, 713, 715]], knot = (seed: number, i: number) => makePlug(seed, i, { weave: i, size: i ? 1 : 0 });
// レベル3の大物。同じように、test/level3.mjs で流して合格した種だけを並べる
const HOOKS = [Array.from({ length: 20 }, (_, i) => i + 1), [7, 11, 12, 52, 53, 56, 106, 112, 118, 153, 155, 161, 164, 167]], hook = (seed: number, i: number) => makePlug(seed, i, { bend: i, size: i });
const deal = (seed: number): PlacedPlug[] => { const r = rnd(seed % 2147483646 + 1); r(); const one = (a: number[]) => a[r() * a.length | 0]; return rule().seats.map((seat, i) => ({ ...(level === 2 ? knot(one(KNOTS[i]), i) : level === 3 ? hook(one(HOOKS[i]), i) : makePlug(seed, i)), ...seat })); };
const MM = .068, SIZES = ['', '大きい！', 'とんでもなく大きい！']; // 断面の長さを、見せる長さ（mm）に直す
// 小さいもの [向き, 深さ, 大きさ]。向きは右が0で時計回り。輪に並ぶと歯のように見えるので、片寄せて、大きさも散らす。16より大きいものは、雑にこすると割れる
const FLAKES = [[1.9, 36, 13], [.5, 98, 11], [2.85, 196, 21], [1.2, 262, 10], // 1つ目の大物まで
  [2.2, 652, 12], [.2, 706, 24], [2.75, 762, 10], [1.4, 806, 14], // 2つ目まで
  [-.35, 1196, 11], [2.6, 1246, 26], [1.1, 1316, 13], [-2.8, 1360, 20], [.4, 1374, 10]]; // 3つ目まで
const FLAKES2 = [[.8, 60, 14], [2.6, 150, 22], [1.5, 250, 11], [2.9, 660, 12], [.4, 720, 20], [1.8, 800, 13], [2.3, 1220, 25], [.6, 1350, 12]];
const FLAKES3 = [[2.4, 70, 12], [.7, 160, 23], [1.7, 290, 11], [2.7, 420, 14], [.3, 830, 12], [2.1, 930, 25], [1.2, 1080, 10], [2.8, 1190, 15]];
// レベル。seats: 大物の場所、tank: 液の量（滴）。大物を1つ取るたびに満タンに戻る。tune: SIDE から変える数字。レベル2は、断面だけだったころのレベル2の数字
const LEVELS: { name: string; seats: { z: number; a: number }[]; tank: number; flakes: number[][]; tune?: Partial<typeof SIDE> }[] = [{ name: 'はじめての耳', seats: SEATS, tank: 20, flakes: FLAKES }, { name: '乾きとねばり', seats: SEATS, tank: 13, flakes: FLAKES2, tune: { gooMelt: .75, pass: .22, flat: .9 } }, { name: '曲がり角', seats: SEATS3, tank: 6, flakes: FLAKES3, tune: { flat: .9 } }];
let level = 1, tank = 0; const rule = () => LEVELS[level - 1];

// ── 共通 ─────────────────────────────────────────────
const clamp = (v: number, a: number, b: number) => v < a ? a : v > b ? b : v, lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const smooth = (a: number, b: number, v: number) => { v = clamp((v - a) / (b - a), 0, 1); return v * v * (3 - 2 * v); };
const TAU = Math.PI * 2, wrap = (a: number) => a - TAU * Math.round(a / TAU);
const rnd = (seed: number): Rand => { let s = seed; return () => (s = (s * 16807) % 2147483647) / 2147483647; };
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
let mode: 'above' | 'side' = 'above', turn: Turn | null = null, tool = 1, phase: 'play' | 'end' = 'play', clock = 0, endT = 0, lag = 16; // mode: いま動かしている見え方、turn: 切り替わりの途中、lag: 1コマにかかった時間（ミリ秒）
let tray: Got[], fly: Flying[], tornAll: number, winces: number, broke: Why = '', slow = 0, hold = 0, hint = '', hintT = 0, nudge = -1, nudgeT = 0, finger: Finger | null = null;
const live = document.getElementById('live')!;
const say = (s: string, t = 3.2) => { hint = s; hintT = s ? t : 0; if (s) live.textContent = s; };
const dry = () => { if (hintT <= 0) say('液を使い切った。次の大物までは、こすって、引いて取る', 3); };
// 点。大きさ（mm²）に、大物は長さ（mm）を、小さいものは40をかける。割ると減るので、割って個数を増やしても得にならない
const points = (i: Got) => Math.round((i.kind === 'big' ? i.area * MM * MM * i.mm : Math.PI * (i.r * MM) ** 2 * 40) / 10) * 10, yen = (n: number) => String(n).replace(/\B(?=(\d{3})+$)/g, ',');
const HIGH = 'mimihori.high'; let gains: { x: number; y: number; t: number; s: string }[] = [], beat = false; // gains: 取った所に出す点、beat: 今回、そのレベルの最高点をこえた
const highs: Record<string, number> = (() => { try { const o = JSON.parse(localStorage.getItem(HIGH)!) ?? {}; return Object.fromEntries(Object.entries(o).filter(([, v]) => Number.isFinite(v))) as Record<string, number>; } catch { return {}; } })();
const total = () => tray.reduce((a, i) => a + points(i), 0), settle = () => { const n = total(), was = highs[level] ?? 0; beat = n > was && was > 0; if (n > was) { highs[level] = n; try { localStorage.setItem(HIGH, JSON.stringify(highs)); } catch {} } };
const toTray = (i: Got, x: number, y: number) => { if (!(i as Piece).whole) gains.push({ x: clamp(x, 40, W - 40), y: Math.max(y, 90), t: 0, s: `+${yen(points(i))}` }); i.slot = [...tray, ...fly.map(f => f.i)].filter(o => (o.kind === 'big') === (i.kind === 'big')).length; fly.push({ i, t: 0, x, y, wait: (i as Piece).whole ? present(i as Piece) : 0 }); }; // 取れたものが、ティッシュへ飛んでいく

// 大物がまるごと取れたら、ティッシュに置いて長さを見せる。これまでで一番長いものは、この端末にだけ残す
const KEY = 'mimihori.longest'; let show: { i: Piece; t: number; d: number; record: boolean } | null = null, fresh = false, best = (() => { try { return Math.max(0, Math.min(999, +localStorage.getItem(KEY)! || 0)); } catch { return 0; } })(), mark = best; // mark: この回を始めたときの記録、fresh: 今回、それをこえた
const present = (i: Piece) => { const d = calm ? 1.5 : [1.35, 1.65, 2.1][i.grade], top = i.mm > best, record = top && mark > 0; if (top) { best = i.mm; try { localStorage.setItem(KEY, best as unknown as string); } catch {} } if (record) fresh = true; show = { i, t: 0, d, record }; snd.big(i.grade, show.record); live.textContent = `${SIZES[i.grade]}${i.mm}mm${show.record ? '。これまでで一番長い' : ''}`; return d; };

const cv = document.getElementById('c') as HTMLCanvasElement, screen = cv.getContext('2d')!; let g = screen;
let W = 390, H = 844, U = 1, DPR = 1;
const hex = (h: string) => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)), toHex = (p: number[]) => '#' + p.map(v => Math.round(clamp(v, 0, 255)).toString(16).padStart(2, '0')).join('');
const mix = (a: string, b: string, t: number) => { const p = hex(a), q = hex(b); return toHex(p.map((v, i) => lerp(v, q[i], t))); };
const FONT = '"Zen Maru Gothic","Hiragino Maru Gothic ProN","Hiragino Sans",sans-serif', BIG = '"Mochiy Pop One","Hiragino Maru Gothic ProN","Hiragino Sans",sans-serif';
const text = (t: string, x: number, y: number, px: number, c: string, align: CanvasTextAlign = 'left', f = FONT, w = 700) => { g.font = `${w} ${px}px ${f}`; g.textAlign = align; g.textBaseline = 'middle'; g.fillStyle = c; g.fillText(t, x, y); };
const round = (x: number, y: number, w: number, h: number, r: number) => { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); };
const curve = (pts: Pt[], move = true) => { if (move) g.moveTo(pts[0].x, pts[0].y); for (let i = 1; i < pts.length - 1; i++) { const p = pts[i], q = pts[i + 1]; g.quadraticCurveTo(p.x, p.y, (p.x + q.x) / 2, (p.y + q.y) / 2); } const e = pts.at(-1)!; g.lineTo(e.x, e.y); };
const loopPath = (pts: Pt[]) => { const n = pts.length, m = (i: number) => ({ x: (pts[i % n].x + pts[(i + 1) % n].x) / 2, y: (pts[i % n].y + pts[(i + 1) % n].y) / 2 }); g.beginPath(); const a = m(0); g.moveTo(a.x, a.y); for (let i = 1; i <= n; i++) { const p = pts[i % n], q = m(i); g.quadraticCurveTo(p.x, p.y, q.x, q.y); } g.closePath(); };
const poly = (pts: Pt[]) => { g.beginPath(); pts.forEach((p, i) => i ? g.lineTo(p.x, p.y) : g.moveTo(p.x, p.y)); g.closePath(); };
const stroke = (w: number, c: string | CanvasGradient) => { g.lineWidth = w; g.strokeStyle = c; g.stroke(); };

// ── 音（最初に触れたときに始まる） ──────────────────────────
const snd = (() => {
  let ac: AudioContext | undefined, out: GainNode, noise: AudioBuffer, loops: Record<string, { b: BiquadFilterNode; g: GainNode }> = {}, on = true;
  const start = () => {
    if (!ac) {
      const AC = globalThis.AudioContext || globalThis.webkitAudioContext; if (!AC) return;
      ac = new AC(); out = ac.createGain(); out.gain.value = on ? .9 : 0;
      const lim = ac.createDynamicsCompressor(); lim.threshold.value = -10; out.connect(lim); lim.connect(ac.destination);
      noise = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate); const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      for (const [k, type, f, q] of [['scrape', 'bandpass', 2600, 1.1], ['slide', 'bandpass', 620, 2.2], ['suck', 'lowpass', 420, .8]] as [string, BiquadFilterType, number, number][]) {
        const s = ac.createBufferSource(), b = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = noise; s.loop = true; b.type = type; b.frequency.value = f; b.Q.value = q; g.gain.value = 0;
        s.connect(b); b.connect(g); g.connect(out); s.start(); loops[k] = { b, g };
      }
    }
    if (ac.state !== 'running') ac.resume?.()?.catch?.(() => {});
  };
  const env = (g: GainNode, t: number, a: number, v: number, d: number) => { g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(v, t + a); g.gain.exponentialRampToValueAtTime(.0001, t + a + d); };
  const hit = (f: number, q: number, v: number, d: number, type: BiquadFilterType = 'bandpass', f2?: number, at = 0) => {
    if (!ac || !on) return; const t = ac.currentTime + at, s = ac.createBufferSource(), b = ac.createBiquadFilter(), g = ac.createGain();
    s.buffer = noise; b.type = type; b.frequency.setValueAtTime(f, t); if (f2) b.frequency.exponentialRampToValueAtTime(f2, t + d); b.Q.value = q; env(g, t, .002, v, d); s.connect(b); b.connect(g); g.connect(out); s.start(t, Math.random()); s.stop(t + d + .05);
  };
  const tone = (f: number, f2: number, v: number, d: number, at = 0, type: OscillatorType = 'sine') => {
    if (!ac || !on) return; const t = ac.currentTime + at, o = ac.createOscillator(), g = ac.createGain();
    o.type = type; o.frequency.setValueAtTime(f, t); if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + d * .7); env(g, t, .004, v, d); o.connect(g); g.connect(out); o.start(t); o.stop(t + d + .05);
  };
  return {
    start, get on() { return on; }, toggle() { on = !on; if (out) out.gain.value = on ? .9 : 0; },
    loop(k: string, v: number, f?: number) { const l = loops[k]; if (!l) return; l.g.gain.setTargetAtTime(v, ac!.currentTime, .03); if (f) l.b.frequency.setTargetAtTime(f, ac!.currentTime, .04); },
    kari(p: number) { hit(2100 * p, 8, .75, .028); tone(1250 * p, 0, .075, .035); },
    necha() { hit(240, 3, .55, .13, 'bandpass', 760); tone(130, 84, .16, .1); }, horo: () => hit(1500 + Math.random() * 900, 1.2, .28, .07, 'bandpass', 500),
    zari: () => hit(500 + Math.random() * 500, .9, .5, .06), poro: () => hit(1000 + Math.random() * 500, 1.6, .5, .05, 'bandpass', 420),
    flinch() { tone(150, 62, .7, .2); tone(480, 860, .22, .09, .01, 'triangle'); hit(380, 1.2, .7, .12); },
    tick: (p = 1) => hit(1700 * p + Math.random() * 1600, 5, .35, .022),
    peel(big: boolean) { hit(1200, 1.4, big ? .9 : .6, big ? .16 : .08, 'bandpass', 3800); tone(big ? 190 : 300, big ? 90 : 170, big ? .35 : .16, .1); },
    snap(p: number) { hit(900 + p * 220, 2.4, .55, .05, 'bandpass', 2600); tone(240 + p * 45, 420 + p * 60, .2, .06); },
    crack() { hit(3200, .8, .8, .05); hit(1500, 1.6, .6, .12, 'bandpass', 500, .02); },
    tear(w: number) { hit(w > .5 ? 500 : 2400, 1, 1, .16, 'bandpass', w > .5 ? 1500 : 400); tone(160, 60, .5, .14); },
    drop() { const p = .9 + Math.random() * .3; tone(620 * p, 1500 * p, .17, .07); },
    fizz: () => hit(5200 + Math.random() * 3500, 7, .07, .015),
    grip() { tone(520, 210, .25, .07); hit(700, 2, .3, .05); }, slip() { tone(260, 760, .3, .08); hit(900, 1.4, .4, .06); },
    pop(size: number, wet: number) {
      tone(95, 42, .95, .34); tone(210, lerp(980, 640, wet), .8, .13); tone(420, lerp(1700, 900, wet), .3, .08, .012);
      hit(700, .8, .9, .09, 'lowpass', 180); if (wet > .35) { hit(420, 2.5, .8, .3, 'bandpass', 1500, .03); hit(900, 3, .5, .16, 'bandpass', 380, .12); }
      for (let i = 0; i < 6 * size; i++) hit(2400 + Math.random() * 2600, 6, .22, .02, 'bandpass', 0, .09 + Math.random() * .3);
    },
    out() { tone(330, 1250, .4, .1); hit(1400, 1, .4, .1, 'bandpass', 3600); },
    shine() { [523, 659, 784, 1047, 1319].forEach((f, i) => tone(f, 0, .13, 1.1, i * .09)); tone(2093, 0, .04, 1.6, .5); },
    turn(back: boolean) { hit(back ? 900 : 300, .9, .4, .32, 'bandpass', back ? 260 : 1100); tone(back ? 300 : 170, back ? 170 : 300, .1, .3); }, // 見る向きが変わる
    big(k: number, rec: boolean) { [[392, 523], [392, 523, 659], [262, 392, 523, 659, 1047]][k].forEach((f, i) => tone(f, 0, .12 + k * .03, .5 + k * .25, .1 + i * .09, 'triangle')); if (k > 1) { tone(70, 46, .7, .5, .05); hit(160, .8, .5, .3, 'lowpass', 70, .05); } if (rec) [1319, 1568, 2093].forEach((f, i) => tone(f, 0, .07, .7, .6 + i * .08)); }, // 大きいのを見せるとき。大きいほど、にぎやか
    step: () => hit(190, 1.1, .22, .1, 'lowpass'), found() { tone(196, 262, .16, .3); tone(294, 0, .07, .5, .12); }, // 1歩進む、大物が明かりに入る
    creak(p: number) { const f = lerp(210, 520, p) * (.85 + Math.random() * .3); hit(f * 3, 9, .35 + p * .35, .05, 'bandpass', f * 4.2); tone(f, f * 1.35, .1 + p * .16, .07, 0, 'triangle'); }, // こぶが引っかかって、しなる
    over() { hit(900, 3, .6, .05, 'bandpass', 380); tone(210, 120, .4, .09); }, // こぶが出っぱりを越えた
    set() { tone(170, 90, .5, .12); hit(500, 1, .4, .06, 'lowpass'); }, pick: () => tone(440, 560, .09, .05),
  };
})();
const buzz = (p: VibratePattern) => { try { navigator.vibrate?.(p); } catch {} };

// ── 断面: 大物を1つ、隙間を作って、踏ん張って、抜く ──────────────────
const side = (() => {
let T = SIDE; const GAP = 24, MOUTH = 250, NECK = 338; let END = 722; // END: 穴のつきあたり。大物の長さに合わせて変わる
let N = 0, BELLY = 0, REACH = 572, P: Plug = null!, mat = false, bent = false, deep = false, last = false; // いま開いている大物。mat: 材質が2つ、bent: 穴に曲がり角がある
let humps: Hump[] = [], lean = 0, caught: Hump | null = null; // 黒いこぶ、引く向き（-1 左〜1 右）、いま引っかかっているこぶ
const bow = (y: number) => { const c = P.bend!; if (y <= c[0][0]) return c[0][1]; for (let i = 1; i < c.length; i++) if (y <= c[i][0]) return lerp(c[i - 1][1], c[i][1], smooth(c[i - 1][0], c[i][0], y)); return c.at(-1)![1]; }; // 曲がり角のある穴の、まん中の線
const cx = (y: number) => bent ? bow(y) : 195 + 20 * Math.sin((y - 300) / 92) * smooth(262, 360, y);
let HW = canalOf({}); // 穴の太さ。大物の太さに合わせて変わる
let puff = 0; // 抜けた瞬間に壁がふくらむ量
let sore = 0, clench = 0; // 赤みとしての腫れ、ビクッと縮んだ量
const tight = (y: number) => (sore * 3.5 + clench * 9) * smooth(262, 300, y) * (1 - smooth(END - 50, END, y));
const half = (y: number) => {
  if (y <= HW[0][0]) return HW[0][1]; y = +y; const t = tight(y);
  for (let i = 1; i < HW.length; i++) if (y <= HW[i][0]) return lerp(HW[i - 1][1], HW[i][1], smooth(HW[i - 1][0], HW[i][0], y)) + puff * Math.exp(-(((y - NECK) / 70) ** 2)) - t;
  return HW.at(-1)![1];
};
const W2 = (n: WaxNode, side: number) => n.ws ? n.ws[side < 0 ? 0 : 1] : n.wet, K2 = (n: WaxNode, side: number): Stuff => n.sk ? n.sk[side < 0 ? 0 : 1] : ''; // その側のぬれ具合と材質

type Crumb = { x: number; y: number; vx: number; vy: number; r: number; a: number; s: number; t: number; wet: number; k: number };
type Drop = { x: number; y: number; vy: number; run: number; at?: number; dead?: number }; // run: 伝っていく側（0 はまだ落ちている）
type Spark = { x: number; y: number; vx: number; vy: number; t: number; d: number; r: number; c?: string; bub?: number };
let node: WaxNode[] = [], link: WaxLink[] = [], stick: WaxStick[] = [], bits: Crumb[] = [], drops: Drop[] = [], sparks: Spark[] = [], rings: { x: number; y: number; t: number; d: number; r: number }[] = [], goo: { x0: number; y0: number; t: number }[] = [], reds: { y: number; side: number; a: number }[] = [], told: Told = {};
let grab = -1, slipT = 0, tension = 0, cam = 0, shake = 0, lit = 340, outT = 0, popped = false, cork = 0, tornN = 0, flip = 1, glow = 0, touched = false, phase: 'play' | 'end' = 'play';
let puffV = 0, camOut: number | null = null, pops = 0, pain = 0, clenchT = 9, fv = 0, eff = 0, rubT = 0, tip: { x: number; y: number; tx: number; ty: number; on: boolean; dt?: number } = { x: 195, y: 190, tx: 195, ty: 190, on: false }, rod: { y: number; side: number; tr: number; ly: number; over?: boolean; near?: boolean } = { y: 200, side: -1, tr: 0, ly: 190 }, onDone = () => {};
const make = (p: Plug, id: number): Section => { // はじめて開いたときに、節とつなぎとくっつきを作る
  const r = rnd(71 + id * 13), side = p.mat;
  const node = p.w.map((w, i) => {
    const y = p.top + i * GAP, sk = side && [0, 1].map((k): Stuff => side[k][i] === 'd' ? 'dry' : 'goo'); return { sk, ws: side && [0, 0], kind: sk ? sk.includes('dry') ? 'dry' : 'goo' : '', tone: p.tone, hump: p.humps?.find(k => k[0] === i)?.[1] ?? 0, w0: w, body: p.body?.[i], knobs: p.knobs?.filter(k => k[0] === i).map(k => k.slice(1)), arc: p.arc?.[i], rim: p.body && [-1, 1].map(d => Math.max(...p.body![i].map(([, o, b]) => d * o + b), ...p.knobs!.filter(k => k[0] === i).map(([, , o, q]) => d * o + q))), roll: p.roll, rough: p.rough, gloss: p.gloss, x: cx(y), y, y0: y, vx: 0, vy: 0, w, wet: 0, off: 0, open: [0, 0], gone: false,
      bump: [r(), r(), r(), r()].map(v => v * 2 - 1), mark: Array.from({ length: 7 }, () => ({ u: r() * 1.7 - .85, v: r() - .5, r: 2 + r() * 5, a: r() * TAU, k: r() })) } as WaxNode;
  });
  const link = p.w.slice(1).map((_, i) => ({ rest: GAP, base: GAP, bend: 0, str: side || p.bend ? T.flat : i === 2 ? .86 : i === 10 ? .92 : 1, tired: 0, cut: false, crack: 0, z: r() * 2 - 1 }));
  const stick = p.stick.map(([i, side, strong]) => ({ i, side, strong: !!strong, goo: K2(node[i], side) === 'goo', hp: 1, seed: r(), load: 0, y0: node[i].y0, dug: false }));
  if (p.bend) link.forEach((l, i) => { l.base = l.rest = Math.hypot(node[i + 1].x - node[i].x, GAP); });
  return { node, link, stick, humps: (p.humps ?? []).map(([i, side]) => ({ i, side, y: p.ledge![side < 0 ? 0 : 1], bend: 0, done: false, why: '' as Why })), tornN: 0, lit: p.top + 40, told: {} };
};
const open = (i: Big, done: () => void) => { // 途中で上からに戻ったものは、戻ったときのまま開く
  T = { ...SIDE, ...rule().tune }; P = PLUGS[i.plug]; HW = canalOf(P); END = HW.at(-1)![0]; fit(); deep = i.plug > 0; last = i.plug === PLUGS.length - 1; N = P.w.length; BELLY = P.belly[0]; REACH = P.reach; mat = !!P.mat; bent = !!P.bend; lean = 0; caught = null; onDone = done; i.sec ??= make(P, i.plug); ({ node, link, stick, humps, tornN, lit, told } = i.sec);
  bits = []; drops = []; sparks = []; rings = []; goo = []; reds = []; grab = -1; tension = slipT = shake = outT = cork = glow = puff = puffV = pain = sore = clench = fv = eff = rubT = 0; clenchT = 9; camOut = null; popped = false; phase = 'play';
  const h = headOf(); cam = h < 0 ? 0 : Math.min(0, node[h].y - 180); tip = { x: 195, y: 190, tx: 195, ty: 190, on: false }; rod = { y: 200, side: -1, tr: 0, ly: 190 };
};
const keep = (i: Big) => Object.assign(i.sec!, { tornN, lit, told });
const state = (i: Big) => { // 上からの絵に映すための、いまの様子。左右それぞれ残っているくっつきの割合、頭の深さ、長さ
  const s = i.sec!, h = s.node.findIndex(n => !n.gone), left = (k: number) => { const a = s.stick.filter(q => q.side === (k ? 1 : -1)); return a.reduce((t, q) => t + (s.node[q.i].gone ? 0 : q.hp), 0) / a.length; }; return { hp: [left(0), left(1)], top: h < 0 ? END : s.node[h].y, len: h < 0 ? 0 : s.node.at(-1)!.y - s.node[h].y };
};
const thirsty = (s: string) => { if (tank <= 0) { dry(); return; } say(s, 3.4); nudge = 0; nudgeT = 3.4; };
const reach = () => { const h = headOf(); return bent ? P.reach : told.far ? END - 40 : tornN && h > 0 ? Math.max(REACH, Math.min(END - 40, node[h].y + 200)) : REACH; }; // 手前が取れると、奥まで届く。液がなくて引いても抜けないときは、つきあたりまで届くようにして、詰まらせない
const headOf = () => node.findIndex(n => !n.gone);
const tailOf = (i: number) => { while (i < N - 1 && !link[i].cut) i++; return i; };
const frontier = (side: number) => { // その側で、上から最初に残っているくっつき
  let best: WaxStick | null = null; for (const s of stick) if (s.side === side && s.hp > 0 && !node[s.i].gone && (!best || s.i < best.i)) best = s; return best;
};
const widthAt = (n: WaxNode) => n.w - (bent ? T.shave : 2.5) * (n.open[0] + n.open[1]);
const dugAt = (i: number, side: number) => { let s: WaxStick | null = null; for (const k of stick) if (k.side === side && (k.i >= i ? !s || s.i < i || k.i < s.i : !s || s.i < k.i)) s = k; return !!s?.dug; }; // 曲がり角: その節の、その側の皮を、耳かきで削ってあるか

const crumb = (x: number, y: number, n: number, pow: number, wet = 0) => { for (let i = 0; i < n && bits.length < 140; i++) { const a = Math.random() * TAU, v = pow * (.3 + Math.random()); bits.push({ x: x + Math.cos(a) * 4, y: y + Math.sin(a) * 4, vx: Math.cos(a) * v, vy: Math.sin(a) * v - pow * .4, r: 1.4 + Math.random() * 3.6, a: a, s: (Math.random() - .5) * 12, t: 0, wet, k: Math.random() }); } };
const spark = (x: number, y: number, n: number, pow: number, c = '#fff3cf') => { for (let i = 0; i < n; i++) { const a = Math.random() * TAU, v = pow * (.3 + Math.random()); sparks.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, t: 0, d: .5 + Math.random() * .7, r: 2 + Math.random() * 4, c }); } };
const edge = (i: number, side: number) => { const n = node[i]; return { x: n.x + side * widthAt(n) * (n.rim?.[side < 0 ? 0 : 1] ?? 1), y: n.y }; };

const freeStick = (s: WaxStick, pulled: boolean) => {
  s.hp = 0; const y = node[s.i].y, wy = bent ? y : node[s.i].y0, w = s.side * half(wy) + cx(wy);
  crumb(w, y, s.strong ? 12 : 5, s.strong ? 130 : 70, node[s.i].wet); node[s.i].vx -= s.side * (s.strong ? 90 : 45);
  if (pulled) snd.snap(12 - stick.filter(k => k.hp > 0).length); else snd.peel(s.strong);
  shake = Math.max(shake, s.strong ? 5 : 2); buzz(s.strong ? 18 : 8);
  if (s.strong) { rings.push({ x: w, y, t: 0, d: .35, r: 34 }); if (!pulled) say('頑固な所が外れた', 1.6); }
};
const flinch = (y: number, side: number) => { // 耳がビクッと縮む。塊にもひびが入る
  clenchT = 0; pain = 0; winces++; sore = Math.min(1, sore + .5); shake = Math.max(shake, 12); buzz([30, 20, 30]); snd.flinch(); reds.push({ y, side, a: 1 });
  const f = frontier(side); if (f) { f.hp -= T.shakeOff * (f.goo && !tornN ? .1 : 1); if (f.hp <= 0) { f.dug = true; freeStick(f, false); } }
  let b: { i: number } | null = null; for (let i = 0; i < N - 1; i++) if (!link[i].cut && !node[i].gone && (!b || Math.abs(node[i].y - y) < Math.abs(node[b.i].y - y))) b = { i }; if (b) hurt(b.i, T.flinchCrack * (1 - node[b.i].wet * .7));
  say('ビクッとした。やさしくこする', 2.4);
};
const hurt = (i: number, v: number) => { const l = link[i], c = l.crack; l.str = Math.max(mat || bent ? .2 : .42, l.str - v); l.crack = clamp((.95 - l.str) * 5, 0, 3); if (Math.floor(l.crack) > Math.floor(c)) snd.crack(); };
const cut = (i: number) => {
  const l = link[i], a = node[i], b = node[i + 1]; l.cut = true; tornN++; tornAll++;
  crumb((a.x + b.x) / 2, (a.y + b.y) / 2, 16, 170, a.wet); snd.tear(a.wet); shake = Math.max(shake, 9); buzz([12, 30, 12]);
  if (bent) say(a.wet > .5 ? 'ちぎれた。続きから抜ける' : '折れた。続きから抜ける', 3); else say(a.wet > .5 ? 'ちぎれた。残りも同じように抜ける' : '割れた。残りも同じように抜ける', 3);
};
const pop = (big: number) => {
  const p = clamp(big, .4, 1), h = node[BELLY]; popped = true; touched = true; pops++; hold = .06; slow = calm ? 0 : .22; for (let i = headOf(); i <= tailOf(headOf()); i++) node[i].vy -= T.burst * p * lerp(1, .6, h.wet); puffV = 330 * p; shake = 15 * p; glow = 1; buzz([28, 20, 45]);
  snd.pop(p, h.wet); crumb(cx(NECK), NECK - 14, 26 * p | 0, 330 * p, h.wet); spark(cx(NECK), NECK - 20, 16 * p | 0, 330 * p);
  const next = P.belly.find(b => b > BELLY && b <= tailOf(headOf())); if (next) { BELLY = next; popped = false; cork = 0; } // ふくらみが2つあるものは、もう一度引っかかる
  rings.push({ x: cx(NECK), y: NECK - 20, t: 0, d: .55, r: 150 * p }, { x: cx(NECK), y: NECK - 20, t: -.07, d: .55, r: 210 * p });
};

// 曲がり角。こぶが出っぱりを越えるとき、反対側へ逃がせないと塊が曲がり、続けると折れる
const pieceOf = (i: number) => { let a = i; while (a > 0 && !link[a - 1].cut) a--; return [a, tailOf(i)]; };
const loaded = (k: Hump) => { const [a, z] = pieceOf(k.i); return !node[k.i].gone && k.i > a && k.i < z; }; // 端にあるこぶは、塊ごと向きを変えて抜けられる
const corner = (dt: number) => {
  const want = grab >= 0 ? clamp((tip.tx - cx(node[grab].y)) / T.lean, -1, 1) : 0; lean += (want - lean) * Math.min(1, dt * 12); caught = null;
  for (const k of humps) {
    const n = node[k.i], d = n.y - k.y, at = k.i < Math.min(15, N - 3) ? k.i : k.i - 1, l = link[at]; if (k.done) continue;
    if (d < -14) { k.done = true; l.bend = 0; if (grab >= 0 && loaded(k)) { snd.over(); spark(n.x + k.side * n.w, n.y, 6, 120, '#ffe9a8'); buzz(14); } continue; }
    let over = 0;
    if (d < 14 && loaded(k)) {
      const [o0, o1] = n.open, room = k.side < 0 ? o1 : o0, both = o0 * o1, soft = smooth(...T.soften as [number, number], n.wet);
      const S = (1 - T.ease * smooth(.35, .75, -lean * k.side) * room) * (1 - T.ease * soft), C = lerp(T.hold, T.thin, both) * lerp(.55, 1, clamp(l.str / T.flat, 0, 1));
      over = S - C; if (over > 0) { n.stop = true; k.why = both > .5 ? 'thin' : room < .5 ? 'room' : 'lean'; if (grab >= 0 && (!caught || k.bend > (caught as Hump).bend)) caught = k; k.bend += dt * lerp(.6, 1, S) * smooth(.2, .9, tension) / T.snapT; }
    }
    if (over <= 0 || tension < .2) k.bend = Math.max(0, k.bend - dt * T.mend);
    l.bend = k.bend; if (k.bend >= 1) { broke ||= k.why; k.done = true; l.bend = 0; cut(at); }
  }
};

const step = (dt: number) => {
  const head = headOf(), stuck = grab >= 0 && stick.some(s => s.hp > 0 && s.i >= grab && s.i <= tailOf(grab));
  const hard = grab >= 0 && stick.some(s => s.strong && s.hp > 0 && s.i >= grab && s.i <= tailOf(grab)); // 頑固な所がなければ、途中で止まっても必ず抜ける
  const jam = !bent && grab >= 0 && !popped && (node[BELLY].y < NECK + 62 || !hard && Math.abs(node[grab].vy) < 40); if (jam && tension > .72) cork = Math.min(1, cork + dt / T.cork * lerp(1, 1.5, node[BELLY].wet));
  const grip = popped ? .3 : lerp(2.3, .35, smooth(.5, 1, cork));
  let F: { fx: number; fy: number } | null = null;
  tension = 0;
  if (grab >= 0) {
    const n = node[grab]; let fx = T.cupK * (tip.tx - n.x) - 1.7 * n.vx, fy = T.cupK * (tip.ty - n.y) - 1.7 * n.vy, m = Math.hypot(fx, fy), cap = lerp(T.cupCap, T.cupCapWet, n.wet);
    if (m > cap) { fx *= cap / m; fy *= cap / m; }
    F = { fx, fy }; tension = clamp(-fy / cap, 0, 1);
    const speed = Math.abs(n.vy);
    slipT = m >= cap && speed < 30 ? slipT + dt : Math.max(0, slipT - dt * 2);
    if (slipT > T.cupSlip) { grab = -1; slipT = 0; tip.on = false; F = null; snd.slip(); if (!bent && tank <= 0 && !told.far && [-1, 1].some(d => { const f = frontier(d); return f && node[f.i].y > reach(); })) { told.far = 1; say('滑った。奥のくっつきを、耳かきでこすってみる', 3.4); } else if (stick.some(s => s.goo && s.hp > 0 && s.i >= headOf())) thirsty('滑った。ねばる所を、液で溶かす'); else say('滑った。くっつきを減らしてから引く', 3); }
  }
  for (const n of node) { n.fx = 0; n.fy = 0; n.stop = false; } if (bent) corner(dt);
  if (F) { node[grab].fx += F.fx; node[grab].fy += F.fy; }
  for (let i = 0; i < N - 1; i++) {
    const l = link[i], a = node[i], b = node[i + 1]; if (l.cut || a.gone) continue;
    const dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy) || 1, w = mat && (a.kind === 'dry' || b.kind === 'dry') ? 0 : (a.wet + b.wet) / 2, k = bent ? T.stiffK : lerp(T.linkK, T.linkKWet, w);
    const f = k * (d < l.rest ? 1.8 : 1) * (d - l.rest) + 1.4 * ((b.vx - a.vx) * dx + (b.vy - a.vy) * dy) / d, thin = i > Math.max(13, N - 5) ? .75 : 1;
    a.fx += f * dx / d; a.fy += f * dy / d; b.fx -= f * dx / d; b.fy -= f * dy / d;
    const pull = k * (d - l.rest), B = lerp(T.linkB, b.kind === 'goo' ? T.gooB : bent ? T.softB : T.linkBWet, w) * lerp(l.str, 1, a.kind === 'dry' ? 0 : w) * thin * (stuck ? 1 : T.free) * (bent ? T.stiffB / thin : 1);
    l.pull = pull / B;
    if (w > .25 && !outT && pull > B * .4) l.rest = Math.min(l.base * lerp(1, bent ? 1.08 : 1.45, w), l.rest + dt * 55 * w * (pull / B - .4)); // ふやけると伸びる
    l.tired = pull > B ? l.tired + dt * (pull / B - 1) * (bent ? 3 : 14) : Math.max(0, l.tired - dt * .4);
    if (bent && l.tired > .3 && !told.soft) { told.soft = 1; say('ふやけた所が、のびてきた', 2.6); }
    if (l.tired > 1 && grab >= 0) { if (bent) broke ||= 'wet'; cut(i); }
  }
  if (grab >= 0) for (let i = grab + 1, z = tailOf(grab); i < z; i++) { // 外に出た部分のしなり
    const n = node[i], a = node[i - 1], b = node[i + 1]; if (n.y > 262) break;
    const k = lerp(90, 26, n.wet), c = lerp(1.2, .5, n.wet), f = k * ((a.x + b.x) / 2 - n.x) + c * ((a.vx + b.vx) / 2 - n.vx), h = k * ((a.y + b.y) / 2 - n.y) + c * ((a.vy + b.vy) / 2 - n.vy);
    n.fx += f; a.fx -= f / 2; b.fx -= f / 2; n.fy += h; a.fy -= h / 2; b.fy -= h / 2;
  }
  for (const s of stick) {
    const n = node[s.i]; if (s.hp <= 0 || n.gone) continue;
    if (bent) { // 皮は壁をこすりながら、塊と一緒に滑る。液では溶けるが、隙間はできない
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
    const damp = Math.exp(-dt * (held ? lerp(1.6, lerp(bent && !popped ? T.slow : 1.2, bent ? T.slow : 3, n.wet), inside) : 30)); n.vx *= damp * (inside > .5 ? .97 : 1); n.vy *= damp;
    n.x += n.vx * dt; n.y += n.vy * dt;
    if (inside > 0) { const room = Math.max(0, half(n.y) - widthAt(n)), tx = cx(n.y) + clamp(n.off, -room - 2, room + 2); n.x += (tx - n.x) * Math.min(1, dt * 26 * inside); }
    if (n.y > n.y0 + 3) { n.y = n.y0 + 3; n.vy = Math.min(0, n.vy); }
  }
  // 腹がくびれを越えた瞬間
  const b = node[BELLY], clear = bent ? grab >= 0 && node[grab].y < MOUTH - 20 && humps.every(k => k.done || !loaded(k)) : !b.gone && b.y < NECK - 8;
  if (!popped && clear) { const a = head, z = tailOf(head); pop(.45 + (z - a + 1) / N * .62); }
};

const slowStep = (dt: number) => { // 60Hz で足りるもの
  const head = headOf();
  for (const side of [-1, 1]) { const f = frontier(side), k = side < 0 ? 0 : 1; for (let i = 0; i < N; i++) { const n = node[i]; n.open[k] += (((bent ? dugAt(i, side) : !f || i < f.i) ? 1 : 0) - n.open[k]) * Math.min(1, dt * 9); } }
  for (const n of node) n.off = (n.open[0] - n.open[1]) * 5;
  if (bent) { // 引いた向きに隙間があれば、塊がそちらへ寄る。こぶが当たると、そこがしなる
    if (!told.melt && humps.some(k => !node[k.i].gone && node[k.i].wet > .42)) { told.melt = 1; say('黒いこぶが、ふやけてやわらかくなった', 3); }
    for (const n of node) n.off = (n.open[0] - n.open[1]) * T.shave * (1 - Math.abs(lean)) + (lean < 0 ? n.open[0] : n.open[1]) * lean * (T.shave + T.shift);
    for (const k of humps) if (k.bend > 0) for (const [o, a] of [[-2, -.5], [-1, .3], [0, 1], [1, .3], [2, -.5]]) if (node[k.i + o]) node[k.i + o].off -= k.side * a * k.bend * 9;
    if (caught && tension > .2) { const b = caught.bend; if (Math.random() < dt * lerp(5, 17, b)) { snd.creak(b); buzz(4 + b * 14 | 0); shake = Math.max(shake, b * 5); if (b > .5) crumb(node[caught.i].x + caught.side * 40, node[caught.i].y, 1, 60); }
      if (b > .5 ? !told.creak : !told.hump && hintT <= 0) { told[b > .5 ? 'creak' : 'hump'] = 1; say(b > .5 ? 'ミシミシいっている。いま離せば折れない' : '黒いこぶが、出っぱりに引っかかった', 3); } }
  }
  if (mat) for (let i = 0; i < N; i++) { // 粘る所どうしは、下へも左右へもしみる。乾いた所へは広がらない
    const n = node[i], m = node[i + 1]; for (const k of [0, 1]) { if (n.sk![k] === 'dry') { n.ws![k] = Math.max(0, n.ws![k] - T.dryOff * dt); continue; } if (m && !link[i].cut && m.sk![k] === 'goo') { const f = (n.ws![k] - m.ws![k]) * T.seep * 2.4 * dt; n.ws![k] -= f * .6; m.ws![k] += f; } }
    if (n.sk![0] === 'goo' && n.sk![1] === 'goo') { const f = (n.ws![0] - n.ws![1]) * T.cross * dt; n.ws![0] -= f; n.ws![1] += f; }
    n.ws = n.ws!.map(v => clamp(v, 0, 1)); n.wet = (n.ws![0] + n.ws![1]) / 2;
  } else if (!bent) for (let i = N - 2; i >= 0; i--) if (!link[i].cut) { const f = (node[i].wet - node[i + 1].wet) * T.seep * dt; if (f > 0) { node[i].wet -= f * .35; node[i + 1].wet += f; } }
  for (const n of node) { n.wet = clamp(n.wet, 0, 1); if (!n.gone && n.wet > .15 && n.y > 240 && Math.random() < dt * n.wet * 1.6) { sparks.push({ x: n.x + (Math.random() * 2 - 1) * n.w * .9, y: n.y, vx: 0, vy: -26, t: 0, d: .6, r: 1.5 + Math.random() * 2.5, bub: 1 }); if (Math.random() < .5) snd.fizz(); } }
  // 道具
  const want = { x: tip.tx, y: tip.ty }, hy = head < 0 ? END - 14 : node[head].y - 16, inX = Math.abs(want.x - cx(MOUTH)) < 110;
  let scr = 0;
  if (mat && head >= 0) for (let i = head; i < N; i++) for (const k of [0, 1]) { // 乾いた所は、ぬれると崩れる
    const n = node[i], v = n.ws![k] - T.crumbleAt; if (n.gone || n.sk![k] !== 'dry' || v <= 0) continue; const l = i < N - 1 && !link[i].cut ? i : i - 1; if (l >= 0 && !link[l].cut) hurt(l, dt * T.crumble * (.3 + v)); n.w = Math.max(n.w0 * .82, n.w - dt * 4 * v);
    if (Math.random() < dt * 7) { crumb(n.x + (k ? 1 : -1) * n.w * .8, n.y, 2, 45); if (Math.random() < .6) snd.horo(); } if (hintT <= 0 && !told.wet) { told.wet = 1; say('乾いた所が、液で崩れてきた', 2.6); }
  }
  for (const k of goo) k.t += dt; goo = goo.filter(k => k.t < .3);
  // 指の速さを「力」の代わりに使う
  clenchT += dt; clench = clenchT < .08 ? clenchT / .08 : 1 - smooth(.4, .85, clenchT); sore = Math.max(0, sore - dt * .14); reds = reds.filter(k => (k.a -= dt * .16) > 0);
  const raw = tip.on ? Math.abs(tip.ty - rod.ly) / dt * S / near() : 0; rod.ly = tip.ty; fv += (Math.min(raw, 2400) - fv) * Math.min(1, dt * 9); let hurting = false; eff = 0;
  if (tool === 1) {
    const far = reach();
    const f0 = frontier(rod.side), gate = Math.max(bent ? MOUTH - 14 : -1e9, f0 ? Math.min(hy, node[f0.i].y - 54) : hy); // ここより下は、壁と塊の隙間
    const deep = want.y > gate && head >= 0 && (bent || node[head].y > MOUTH - 10); let ty = Math.min(want.y, END - 14);
    const side = want.x < cx(clamp(want.y, 250, END)) ? -1 : 1;
    if (side === rod.side || rod.y <= gate + 6 || !tip.on) rod.over = false; else if (deep && Math.abs(want.x - cx(clamp(want.y, 250, END))) > (bent ? 40 : 26)) rod.over = true; // 反対側へは、いったん上まで戻って入り直す
    if (rod.over) ty = gate - 2; else if (rod.y <= gate + 6) rod.side = side;
    const f = frontier(rod.side); let lim = Infinity;
    if (deep || rod.y > gate) { lim = Math.min(far, f ? node[f.i].y - 9 : far); if (f && head > f.i) lim = END; }
    if (clenchT < T.shut) lim = Math.min(lim, gate - 14); // 縮んでいるあいだは入れない
    const over = ty - lim; ty = Math.min(ty, lim); rod.y += clamp(ty - rod.y, -6000 * dt, 6000 * dt);
    const inn = tip.on && deep && rod.y > gate + 6 && clenchT >= T.shut, hw = half(rod.y), dist = (want.x - cx(rod.y)) * rod.side, onWax = inn && dist < hw * (bent ? .15 : .42), intoWall = inn ? clamp((dist - hw - T.digFrom - (bent ? 18 : 0)) / 24, 0, 1) : 0; // 曲がった穴では、指のずれを大目に見る
    const quick = clamp((fv - T.painFrom) / 400, 0, 1.6);
    if (inn && !onWax && (quick > 0 || intoWall > 0)) { hurting = true; pain += dt * (quick * T.pain + intoWall * T.dig * smooth(10, 60, fv)); }
    if (inn) rod.tr += fv * dt;
    if (onWax && fv > 40) { // 塊そのものをこすると、削れて崩れやすくなる
      let j = head; for (let i = head; i <= tailOf(head); i++) if (Math.abs(node[i].y - rod.y) < Math.abs(node[j].y - rod.y)) j = i;
      const k = clamp(fv / 260, .3, 1.6), n = node[j]; n.w = Math.max(n.w0 * .66, n.w - dt * T.rubThin * k); if (j < N - 1 && !link[j].cut) hurt(j, dt * T.rubCrack * k); rubT += dt * k; for (const e of [frontier(-1), frontier(1)]) if (e && node[e.i].y < far && Math.abs(node[e.i].y - rod.y) < 60) { e.hp -= dt * k * (e.goo && !tornN ? .03 : e.strong ? .12 : .3); if (e.hp <= 0) { e.dug = true; freeStick(e, false); } } // 削れながら、少しずつは緩む
      if (rod.tr > 13) { rod.tr = 0; crumb(tip.x, tip.y, 3, 70, n.wet); snd.poro(); } if (rubT > .5 && hintT <= 0) { rubT = -2; say('塊が崩れていく。壁との境目をこする', 2.4); }
    } else if (inn && f && lim - rod.y < 44) {
      const s = f, n = node[s.i], sw = W2(n, s.side), wx = cx(n.y) + s.side * (half(n.y) - 5); touched = true;
      eff = smooth(...T.gentle as [number, number], fv) * lerp(1, T.roughEff, smooth(...T.rough as [number, number], fv)) * (1 - intoWall * .7) * (1 - sore * .3);
      const tacky = s.goo ? 1 - smooth(.15, .5, sw) : 0; // 粘りは、ふやけるまでこすってもほとんど取れない
      s.hp -= dt * eff * (s.strong ? T.scrapeStrong : T.scrape) * (1 + sw * 1.4) * lerp(1, tornN ? T.gooTorn : T.gooRub, tacky); // 割れたあとは、残りもこすって取れる
      if (!rod.near && fv > T.rough[0]) { if (!s.goo) s.hp -= T.strike; pain += .08; snd.zari(); } rod.near = true;
      const good = eff > .6 && tacky < .5; scr = good ? .35 : clamp(fv / 900, 0, 1);
      if (rod.tr > (good ? 17 : 26)) { rod.tr = 0; if (good) { snd.kari((s.strong ? .72 : K2(n, s.side) === 'dry' ? 1.25 : 1) * (1 + (1 - s.hp) * .55)); spark(wx, n.y - 6, 2, 95, '#ffe9a8'); crumb(wx, n.y - 6, 1, 50, n.wet); n.vx -= s.side * 26; } else if (tacky >= .5) { snd.necha(); n.vx -= s.side * 60; if (Math.random() < .6) goo.push({ x0: wx, y0: n.y, t: 0 }); if (hintT <= 0 && !told.goo) { told.goo = 1; thirsty('ねばって取れない。液を垂らしてみる'); } } else if (fv > T.rough[0]) { snd.zari(); shake = Math.max(shake, 2.5); } }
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
  if (tool === 0 && tip.on && phase === 'play' && tank <= 0) dry(); else if (tool === 0 && tip.on && phase === 'play') { tip.dt = (tip.dt ?? 0) - dt; if (tip.dt <= 0) { tip.dt = .2; drops.push({ x: tip.x, y: tip.y + 8, vy: 40, run: 0 }); tank--; } }
  if (tool === 2 && tip.on && grab < 0 && head >= 0 && phase === 'play' && Math.hypot(tip.x - node[head].x, tip.y - node[head].y + 16) < 34) { grab = head; slipT = 0; cork = 0; { const b = P.belly.find(b => b >= head && b <= tailOf(head) && node[b].y >= NECK); popped = !bent && b === undefined; if (b !== undefined) BELLY = b; } if (bent && !told.lean) { told.lean = 1; say('左右にずらすと、引く向きが変わる', 3.4); } snd.grip(); spark(node[head].x, node[head].y - 10, 5, 60); buzz(8); }
  snd.loop('suck', tool === 2 && tip.on && phase === 'play' ? .16 + tension * .12 : 0, 380 + tension * 620);
  const sp = grab >= 0 ? Math.abs(node[grab].vy) : 0; snd.loop('slide', clamp(sp / 500, 0, 1) * .75, 420 + sp * 1.3);
  if (tension > .3 && sp < 140 && Math.random() < dt * 34 * tension) { snd.tick(.25 + tension * .5); }
  // しずく
  for (const d of drops) {
    if (!d.run) {
      d.vy += 1100 * dt; d.y += d.vy * dt; const inn = Math.abs(d.x - cx(Math.max(d.y, 250))) < half(d.y) - 2;
      if (d.y > 236 && !inn) { if (Math.abs(d.x - cx(250)) < 105) d.x += Math.sign(cx(d.y) - d.x) * 3; else { d.dead = 1; spark(d.x, 238, 3, 40, '#a9ecff'); } }
      if (d.y > END - 12) { d.dead = 1; spark(d.x, END - 12, 3, 40, '#a9ecff'); }
      if (head >= 0 && inn && (bent ? d.y > Math.max(node[head].y - 14, MOUTH - 4) : d.y > node[head].y - 14 && node[head].y > 236)) { const l = frontier(-1), r = frontier(1); d.run = l && (!r || l.i < r.i - 1) ? 1 : r && (!l || r.i < l.i - 1) ? -1 : Math.random() < .5 ? -1 : 1; if (d.run > 0 && !r && l) d.run = -1; if (mat || bent) { const o = d.x - (bent ? cx(d.y) : node[head].x); d.run = Math.abs(o) < 4 ? (flip = -flip) : Math.sign(o); d.at = head; } snd.drop(); if (!mat && !bent) node[head].wet += T.drop * .35; }
    } else {
      const f = frontier(d.run), goal = f && !node[f.i].gone ? node[f.i].y - 6 : node[tailOf(head < 0 ? 0 : head)].y; d.y += 330 * dt; if (mat) while (d.at! < N && node[d.at!].y < Math.min(d.y, goal)) { const n = node[d.at!++], k = d.run < 0 ? 0 : 1; if (!n.gone && n.sk![k] === 'dry') n.ws![k] += T.drop * T.pass; } d.x = cx(d.y) + d.run * (half(d.y) - 4);
      if (d.y >= goal || head < 0) { d.dead = 1; if (head >= 0) { const at = f ? f.i : tailOf(head); for (const [o, a] of [[-2, .25], [-1, .55], [0, 1], [1, .7], [2, .4], [3, .2]]) { const n = node[at + o]; if (!n || n.gone) continue; if (!mat) n.wet += T.drop * a; else { const k = d.run < 0 ? 0 : 1; if (n.sk![k] === 'goo') n.ws![k] += T.drop * a; else if (o >= 0) n.ws![k] += T.drop * a * (o ? T.splash * (node[at].sk![k] === 'goo' ? .5 : 1) : T.soak); } } } }
    }
  }
  drops = drops.filter(d => !d.dead);
  // 取り出し
  if (grab >= 0) {
    const z = tailOf(grab); let low = -1e9; for (let i = grab; i <= z; i++) low = Math.max(low, node[i].y + 6);
   
    if (low < MOUTH - 14) { if (!outT) { outT = .001; snd.out(); const n = node[z]; spark(n.x, n.y, 14, 190); rings.push({ x: cx(MOUTH), y: MOUTH, t: 0, d: .5, r: 90 }); if (headOfRest(z) < 0) say(tornN ? 'ぜんぶ取れた' : 'まるごと抜けた', 3); else say('抜けた。まだ奥に残っている', 3); }
      outT += dt; if (outT > 1.7) letGo(); }
  }
  // 粉、光、輪
  for (const b of bits) { b.t += dt; b.vy += 620 * dt; b.x += b.vx * dt; b.y += b.vy * dt; b.a += b.s * dt; b.vx *= .985;
    if (b.y > 236) { const h = half(b.y) - 3, c = cx(b.y); if (Math.abs(b.x - c) > h) { if (b.y < 262 && Math.abs(b.x - c) > h + 24) { b.y = 236; b.vy *= -.25; b.vx *= .6; b.s *= .5; } else { b.x = c + Math.sign(b.x - c) * h; b.vx *= -.3; } } if (b.y > END - 2 - b.k * 12) { b.y = END - 2 - b.k * 12; b.vy *= -.2; b.vx *= .7; b.s = 0; } }
    if (tool === 2 && tip.on && grab < 0) { const dx = tip.x - b.x, dy = tip.y - b.y, d = Math.hypot(dx, dy); if (d < 80) { b.vx += dx / d * 3600 * dt; b.vy += dy / d * 3600 * dt; if (d < 14) { b.t = 99; snd.tick(1.5); } } } }
  bits = bits.filter(b => b.t < 5);
  for (const s of sparks) { s.t += dt; s.x += s.vx * dt; s.y += s.vy * dt; s.vx *= .95; if (!s.bub) s.vy = s.vy * .95 + 60 * dt; } sparks = sparks.filter(s => s.t < s.d);
  for (const r of rings) r.t += dt; rings = rings.filter(r => r.t < r.d);
  puffV += ((grab >= 0 && !popped && node[BELLY].y < NECK + 62 ? tension * 5 : 0) * 420 - puff * 420 - puffV * 9) * dt; puff += puffV * dt; shake *= Math.exp(-dt * 9); glow *= Math.exp(-dt * 1.6); 
  // カメラと明かり
  let ct = 0; if (grab >= 0) ct = outT ? (camOut ??= cam - 30) : Math.min(0, node[grab].y - 250); else if (head >= 0) ct = Math.min(0, node[head].y - 180);
  const want2 = phase === 'play' ? ct : 64; cam += (want2 - cam) * Math.min(1, dt * (grab >= 0 ? 7 : 4)); 
  const deepest = head < 0 ? END + 60 : node[head].y > MOUTH ? Math.max(frontier(-1) ? node[frontier(-1)!.i].y0 : reach(), frontier(1) ? node[frontier(1)!.i].y0 : reach()) + (mat ? 74 : 44) : END;
  if (bent) lit = 640; else lit += (Math.min(deepest, head < 0 ? END + 80 : END - 82) - lit) * Math.min(1, dt * 3);
};
const headOfRest = (z: number) => { for (let i = z + 1; i < N; i++) if (!node[i].gone) return i; return -1; };
const letGo = () => {
  if (grab < 0) return; const a = grab, z = tailOf(a); grab = -1; tip.on = false;
  camOut = null; if (!outT) return; outT = 0;
  let len = 0; for (let i = a; i < z; i++) len += link[i].rest; const ns: PieceNode[] = [];
  for (let i = a; i <= z; i++) { ns.push({ ...node[i], step: i < z ? link[i].rest : 0, link: link[i] }); node[i].gone = true; }
  const c = ns[ns.length >> 1]; const lo = Math.min(...ns.map(n => (n.arc ?? 0) - n.w)), hi = Math.max(...ns.map(n => (n.arc ?? 0) + n.w)), size = sizeOf(ns), whole = a === 0 && z === N - 1;
  toTray({ kind: 'big', ns, len: len + 14, r: (hi - lo) / 2, sag: (lo + hi) / 2, area: size.area, mm: Math.round(size.len * MM), whole, grade: whole ? P.size ?? 0 : 0, type: P.kind }, OX + c.x * S, (c.y - cam) * S); if (headOf() < 0) { phase = 'end'; onDone(); }
};

// 断面の絵。上からの耳と同じ色で、大きな面だけで描く
let S = 1, OX = 0;
const near = () => Math.min(W / 390, (H - 112 * U) / 738), fit = () => { S = Math.min(W / 390, (H - 112 * U) / (END + 16)); OX = W / 2 - 195 * S; }; // near: ふつうの大きさのときの倍率。長い大物では、つきあたりまで見えるように引く
const tube = (y: number) => 96 + 6 * Math.sin(y / 74) - 6 * Math.sin(230 / 74); // 通ってきた、空の穴
const cavity = () => { // 奥の大物では、上に通ってきた穴が続く。最後の大物でなければ、下にも穴が続く
  const l: Pt[] = [], r: Pt[] = []; for (let y = deep ? -1100 : 214; y <= END; y += y < 200 ? 30 : 12) { const h = y < 230 && deep ? tube(y) : half(y) + (y < 236 ? (236 - y) * 1.6 : 0); l.push({ x: cx(y) - h, y }); r.push({ x: cx(y) + h, y }); }
  const c = cx(END), h = half(END); if (!last) return [...l, { x: c - h - 8, y: END + 80 }, { x: c - h - 14, y: END + 500 }, { x: c + h + 14, y: END + 500 }, { x: c + h + 8, y: END + 80 }, ...r.reverse()]; return [...l, { x: c - h * .8, y: END + 14 }, { x: c - h * .3, y: END + 22 }, { x: c + h * .3, y: END + 22 }, { x: c + h * .8, y: END + 14 }, ...r.reverse()];
};
const ground = () => {
  g.beginPath(); if (deep) { g.rect(-1600, -2600, 3600, 4400); return; } g.moveTo(-1400, 1500); g.lineTo(-1400, 330); g.bezierCurveTo(-700, 290, -260, 236, -60, 226); g.bezierCurveTo(-6, 224, 40, 196, 84, 206); g.bezierCurveTo(118, 216, 136, 236, 166, 280); g.lineTo(184, 340);
  g.lineTo(204, 340); g.lineTo(224, 280); g.bezierCurveTo(250, 236, 272, 212, 306, 200); g.bezierCurveTo(340, 190, 380, 214, 440, 222); g.bezierCurveTo(660, 236, 1100, 290, 1800, 330); g.lineTo(1800, 1500); g.closePath();
};
const drawEar = () => {
  const hot = clamp(sore * .5 + clench * .3, 0, 1), skin = (c: string) => mix(c, '#ff9a92', hot * .5); g.lineCap = 'round'; g.lineJoin = 'round'; if (!deep) {
  g.fillStyle = '#5f484c'; g.fillRect(-1600, -2600, 3600, 3200); for (let i = -12; i < 16; i++) { const x = -300 + i * 92; g.beginPath(); g.moveTo(x + 340, -1700); g.bezierCurveTo(x + 160, -900, x - 20, -300, x - 160, 420); stroke(30, 'rgba(255,226,206,.07)'); } // 髪
  const shell = (d: number, c: string) => { g.beginPath(); g.moveTo(-6 + d, 330); g.bezierCurveTo(-26 + d, 236 - d * .3, -14 + d, 142 + d * .5, 46 + d * .7, 124 + d * .75); g.bezierCurveTo(84 + d * .4, 112 + d * .9, 96, 72 + d, 176, 62 + d); g.bezierCurveTo(292 - d * .4, 48 + d, 400 - d, 92 + d * .8, 404 - d, 206); g.lineTo(404 - d, 330); g.closePath(); g.fillStyle = c; g.fill(); };
  shell(-5, skin('#e9ac91')); shell(0, skin('#ffe0cc')); shell(30, skin('#fbbfa3')); // 耳の奥半分。左が耳たぶ、右が耳の上
  g.beginPath(); g.moveTo(74, 206); g.bezierCurveTo(84, 142, 150, 128, 214, 128); g.bezierCurveTo(276, 128, 312, 142, 324, 184); stroke(26, skin('#ffe0cc'));
  const bowl = g.createRadialGradient(195, 246, 10, 195, 226, 116); bowl.addColorStop(0, '#8a625c'); bowl.addColorStop(.62, '#c08a78'); bowl.addColorStop(1, skin('#f0b096')); g.beginPath(); g.moveTo(78, 330); g.bezierCurveTo(74, 206, 126, 158, 200, 156); g.bezierCurveTo(276, 154, 318, 196, 322, 330); g.closePath(); g.fillStyle = bowl; g.fill();
  if (glow > .02) { const q = g.createRadialGradient(195, 230, 10, 195, 200, 190); q.addColorStop(0, `rgba(255,236,190,${glow * .5})`); q.addColorStop(1, 'rgba(255,236,190,0)'); g.fillStyle = q; g.fillRect(0, 10, 390, 260); } }
  g.save(); ground(); const face = g.createLinearGradient(0, 180, 0, 900); face.addColorStop(0, skin('#fcc3a7')); face.addColorStop(1, skin('#eda58c')); g.fillStyle = face; g.fill(); g.clip(); // 切り口
  const pts = cavity(); ground(); stroke(22, skin('#ffe0cc'));
  for (const [w, c] of [[190, 'rgba(255,222,200,.22)'], [110, 'rgba(255,224,204,.34)']] as [number, string][]) { loopPath(pts); stroke(w, c); } loopPath(pts); stroke(26, mix('#fff0e2', '#ff8f88', clamp(sore * .75 + pain * .25, 0, 1) * .8));
  const blush = (y: number, side: number, a: number, r: number) => { const x = cx(y) + side * (half(y) + 6), q = g.createRadialGradient(x, y, 3, x, y, r); q.addColorStop(0, `rgba(255,96,100,${a})`); q.addColorStop(.45, `rgba(255,112,112,${a * .55})`); q.addColorStop(1, 'rgba(255,112,112,0)'); g.fillStyle = q; g.fillRect(x - r, y - r, r * 2, r * 2); };
  for (const k of reds) blush(k.y, k.side, k.a * .8, 82); if (caught && tension > .2) blush(caught.y, caught.side, .25 + caught.bend * .6, 46 + caught.bend * 30); if (pain > .02) blush(rod.y, rod.side, clamp(pain * 1.1, 0, 1), 34 + pain * 52); g.restore();
  if (deep) { const up = g.createLinearGradient(0, -420, 0, 240); up.addColorStop(0, '#d9a08a'); up.addColorStop(1, '#a8786a'); loopPath(pts); g.fillStyle = up; g.fill(); }
  const hole = g.createLinearGradient(0, 214, 0, END); hole.addColorStop(0, deep ? 'rgba(168,120,106,0)' : 'rgba(150,104,94,0)'); hole.addColorStop(.1, '#a8786a'); hole.addColorStop(.45, '#74514e'); hole.addColorStop(1, '#4d383d'); loopPath(pts); g.fillStyle = hole; g.fill();
  g.save(); loopPath(pts); g.clip(); // 筒の丸み。右の壁が光を受け、左は陰になる
  for (const d of [-1, 1]) for (const [o, w, c] of (d < 0 ? [[2, 34, 'rgba(46,28,34,.2)'], [0, 14, 'rgba(46,28,34,.2)']] : [[8, 30, 'rgba(255,214,186,.13)'], [2, 12, 'rgba(255,224,200,.2)']]) as [number, number, string][]) { const q: Pt[] = []; for (let y = deep ? -1100 : 246; y <= END + 10; y += y < 200 ? 30 : 12) q.push({ x: cx(y) + d * ((y < 230 ? tube(y) : half(y)) - o), y }); g.lineCap = 'butt'; g.beginPath(); curve(q); stroke(w, c); }
  if (!last) { g.restore(); return; } const e = clamp((lit - END + 82) / 120, 0, 1), c = cx(END); g.beginPath(); g.ellipse(c, END + 14, half(END) + 6, 18, 0, 0, TAU); g.fillStyle = '#d3a596'; g.globalAlpha = .3 + .5 * e; g.fill(); g.globalAlpha = 1; g.restore(); // つきあたり
};

const SKIN: Record<string, string[][]> = { // [地, 明るい面, 陰, ふち]。それぞれ乾いているとき、ぬれているとき
  a: [['#d99a42', '#c9802c'], ['#eec06c', '#e4a446'], ['#b87b35', '#9c5f22'], ['#a9702f', '#8f561f']],
  b: [['#e3b25e', '#cf9038'], ['#f6d592', '#e9b558'], ['#c48f40', '#a86f26'], ['#b37f36', '#97611f']],
  dry: [['#ecd096', '#c9ae72'], ['#fbe9bd', '#dcc48a'], ['#cda765', '#a58648'], ['#b98f4e', '#8c6c38']],
  c: [['#d08a3c', '#b8722a'], ['#e8b264', '#d9963f'], ['#ae6e2c', '#955820'], ['#9e6228', '#85501e']], e: [['#ecca7c', '#d6a64c'], ['#fbe6b0', '#efc976'], ['#d0a654', '#b17f35'], ['#bd9145', '#a0702c']],
  goo: [['#cf7a22', '#e39a35'], ['#ec9f3e', '#f7c060'], ['#ab5e14', '#c07a22'], ['#96500f', '#a5641a']],
};
type Slice = { i: number; x: number; y: number; w: number; tx: number; ty: number; nx: number; ny: number }; // 塊を輪切りにした1か所。t は先への向き、n は横への向き
type Strand = { C: Slice[]; L: Pt[]; R: Pt[]; leg: boolean; head: boolean; a: Slice; z: Slice; out: Pt[] }; // 胴か、二股の足の1本
type Bump = { i: number; sd: number; r: number; x: number; y: number; tx: number; ty: number; nx: number; ny: number }; // こぶ
const drawWax = (ns: WaxNode[], links: WaxLink[]) => { // ns: 上から下への節、links[i]: i と i+1 の間。胴と、二股の足と、こぶを1つの塊として塗る
  const n = ns.length; if (!n) return; const WHOLE: Part[] = [[0, 0, 1]], unit = (a: Pt, b: Pt) => { const d = Math.hypot(b.x - a.x, b.y - a.y) || 1; return [(b.x - a.x) / d, (b.y - a.y) / d]; };
  const raw = (i: number) => n < 2 ? [0, 1] : unit(ns[Math.max(0, i - 1)], ns[Math.min(n - 1, i + 1)]), room = (i: number) => { const p = ns[i], st = links[i]?.rest && !links[i].cut ? links[i].rest / GAP : 1; return [widthAt(p) / Math.sqrt(Math.max(1, st)), p.lay ? 999 : half(p.y) + 1 - clench * 6]; };
  const at = (i: number, o: number, b: number) => { const p = ns[i], [w, max] = room(i), [tx, ty] = raw(i), hw = Math.min(b * w, max), off = clamp(o * w, hw - max, max - hw) + (p.arc ?? 0) * (p.lay ? 1 : 1 - smooth(170, 262, p.y)); return { i, x: p.x + ty * off, y: p.y - tx * off, w: hw } as Slice; }; // 穴の中では壁にそって縮み、外へ出ると元の曲がりに戻る
  const parts = [0, 1, 2].map(k => ns.map((p, i) => { const q = (p.body ?? WHOLE).find(b => b[0] === k); return q && at(i, q[1], q[2]); }).filter(Boolean) as Slice[]).filter(a => a.length);
  const strands = parts.map(C => { const m = C.length; C.forEach((c, k) => { [c.tx, c.ty] = m < 2 ? raw(c.i) : unit(C[Math.max(0, k - 1)], C[Math.min(m - 1, k + 1)]); c.nx = -c.ty; c.ny = c.tx; });
    const L: Pt[] = [], R: Pt[] = [], put = (arr: Pt[], c: Slice, k: number, sg: number, along: number, w: number) => { const p = ns[c.i], kind = K2(p, -sg), J = (kind === 'goo' ? 1.2 : kind ? lerp(5.4, 3, W2(p, -sg)) : lerp(3.6, 1.2, p.wet)) * (p.rough ?? 1); arr.push({ x: c.x + c.nx * sg * w + c.tx * along + p.bump[k] * J, y: c.y + c.ny * sg * w + c.ty * along + p.bump[(k + 1) % 4] * J }); };
    C.forEach((c, k) => { const d = C[k + 1], l = links[c.i], neck = l?.pull! > .35 && d ? lerp(1, .84, clamp((l!.pull! - .35) / .65, 0, 1)) : 1; put(L, c, 0, 1, 0, c.w); put(R, c, 1, -1, 0, c.w); if (d) for (const [A, sg] of [[L, 1], [R, -1]] as [Pt[], number][]) A.push({ x: (c.x + c.nx * sg * c.w + d.x - d.ty * sg * d.w) / 2 - c.nx * sg * (c.w + d.w) / 2 * (1 - neck), y: (c.y + c.ny * sg * c.w + d.y + d.tx * sg * d.w) / 2 - c.ny * sg * (c.w + d.w) / 2 * (1 - neck) }); });
    const tidy = (arr: Pt[]) => arr.reduce((o: Pt[], p, k) => { const c = C[Math.min(m - 1, k >> 1)], q = o.at(-1); if (!q || (p.x - q.x) * c.tx + (p.y - q.y) * c.ty > 2) o.push(p); return o; }, []); // 曲がりの内側で、線が戻らないようにする
    return { C, L: tidy(L), R: tidy(R), leg: C !== parts[0] && parts.length > 1, head: C === parts[0] && parts.length > 1 } as Strand; });
  strands.forEach(s => { const { C, L, R } = s, m = C.length; s.a = C[0]; s.z = C[m - 1]; const { a, z } = s, capA = Math.min(12, a.w * .4), capZ = Math.min(s.leg ? 18 : 13, z.w * .9);
    const top = [{ x: a.x - a.nx * a.w * .55 - a.tx * capA, y: a.y - a.ny * a.w * .55 - a.ty * capA }, { x: a.x + a.nx * a.w * .1 - a.tx * capA * 1.5, y: a.y + a.ny * a.w * .1 - a.ty * capA * 1.5 }, { x: a.x + a.nx * a.w * .62 - a.tx * capA * .8, y: a.y + a.ny * a.w * .62 - a.ty * capA * .8 }];
    const bot = [{ x: z.x + z.nx * z.w * .55 + z.tx * capZ, y: z.y + z.ny * z.w * .55 + z.ty * capZ }, { x: z.x - z.nx * z.w * .5 + z.tx * capZ * .8, y: z.y - z.ny * z.w * .5 + z.ty * capZ * .8 }]; s.out = [...top, ...L, ...bot, ...R.slice().reverse()]; });
  const a = ns[0], z = ns[n - 1], balls: Bump[] = []; ns.forEach((p, i) => p.knobs?.forEach(([sd, o, q]) => { const c = at(i, 0, .01), [w, max] = room(i), r = Math.min(q * w, max * .8), off = clamp(o * w, r - max, max - r) + (p.arc ?? 0) * (p.lay ? 1 : 1 - smooth(170, 262, p.y)), [tx, ty] = raw(i); balls.push({ i, sd, r, x: p.x + ty * off, y: p.y - tx * off, tx, ty, nx: -ty, ny: tx }); }));
  const blob = (b: Bump) => Array.from({ length: 10 }, (_, k) => { const t = k / 10 * TAU, q = b.r * (1 + ns[b.i].bump[k % 4] * .07 * (ns[b.i].rough ?? 1)); return { x: b.x + Math.cos(t) * q, y: b.y + Math.sin(t) * q }; });
  const ball = (b: Bump) => { const P = blob(b), m = (i: number) => ({ x: (P[i % 10].x + P[(i + 1) % 10].x) / 2, y: (P[i % 10].y + P[(i + 1) % 10].y) / 2 }); g.beginPath(); g.moveTo(m(9).x, m(9).y); for (let i = 0; i < 10; i++) g.quadraticCurveTo(P[i].x, P[i].y, m(i).x, m(i).y); g.closePath(); };
  const grad = (P: number, sd = -1, s: Strand | null = null) => { const A = s?.a ?? a, Z = s?.z ?? z, list = s ? s.C.map(c => ns[c.i]) : ns, m = list.length, gr = g.createLinearGradient(A.x, A.y, Z.x + .01, Z.y + .01); // s: 二股のつけ根で、陰と光を消えるようにつなぐ
    list.forEach((p, i) => { const c = SKIN[K2(p, sd) || p.tone][P], t = m > 1 ? i / (m - 1) : 0, e = m > 1 ? .12 / (m - 1) : 0, al = !s ? 1 : s.leg ? smooth(1, 4, i) : s.head ? smooth(0, 3, m - 1 - i) : 1; let h = mix(c[0], c[1], W2(p, sd)); if (al < 1) h = `rgba(${hex(h).join()},${al})`; if (p.sk) { gr.addColorStop(clamp(t - e, 0, 1), h); gr.addColorStop(clamp(t + e, 0, 1), h); } else gr.addColorStop(t, h); }); return gr; };
  const own = (sd: number) => a.sk ? sd : -1; // その側の材質の色
  g.lineJoin = 'round'; g.lineWidth = 6; for (const s of strands) { loopPath(s.out); g.strokeStyle = grad(3); g.stroke(); } for (const b of balls) { ball(b); g.strokeStyle = grad(3, own(b.sd)); g.stroke(); }
  for (const b of balls) { const sd = own(b.sd), side = (u: number, v: number, k: number, P: number, al: number) => { g.beginPath(); g.arc(b.x + b.nx * b.r * u + b.tx * b.r * v, b.y + b.ny * b.r * u + b.ty * b.r * v, b.r * k, 0, TAU); g.globalAlpha = al; g.fillStyle = grad(P, sd); g.fill(); g.globalAlpha = 1; }; ball(b); g.fillStyle = grad(0, sd); g.fill(); g.save(); ball(b); g.clip(); if (b.sd > 0) side(-1.25, .1, 1.3, 2, .5); else side(.62, -.12, .5, 1, .6); g.restore(); } // こぶは、胴の下からふくらんで見えるように、先に塗る
  for (const s of strands) { loopPath(s.out); g.fillStyle = grad(0); g.fill(); }
  for (const s of strands) { const { C } = s, a = s.a, z = s.z; g.save(); loopPath(s.out); g.clip();
    const strip = (u0: number, u1: number, col: CanvasGradient, al: number) => { g.beginPath(); const A = C.map(c => ({ x: c.x + c.nx * c.w * u0, y: c.y + c.ny * c.w * u0 })), B = C.map(c => ({ x: c.x + c.nx * c.w * u1, y: c.y + c.ny * c.w * u1 })).reverse(); const e = 20; A.unshift({ x: A[0].x - a.tx * e, y: A[0].y - a.ty * e }); A.push({ x: A.at(-1)!.x + z.tx * e, y: A.at(-1)!.y + z.ty * e }); B.unshift({ x: B[0].x + z.tx * e, y: B[0].y + z.ty * e }); B.push({ x: B.at(-1)!.x - a.tx * e, y: B.at(-1)!.y - a.ty * e }); curve(A); g.lineTo(B[0].x, B[0].y); curve(B, false); g.closePath(); g.globalAlpha = al; g.fillStyle = col; g.fill(); g.globalAlpha = 1; };
    const right = s.leg && s.C === parts[2], two = ns[0].sk && !s.leg;
    if (two) { // 右半分は右側の材質で塗る。境目は少し波打つ
      g.beginPath(); C.forEach((c, i) => { const u = ns[c.i].bump[1] * .16 - .02; if (!i) g.moveTo(c.x + c.nx * c.w * u - a.tx * 24, c.y + c.ny * c.w * u - a.ty * 24); g.lineTo(c.x + c.nx * c.w * u, c.y + c.ny * c.w * u); }); g.lineTo(z.x + z.tx * 24, z.y + z.ty * 24); [...C].reverse().forEach((c, i) => { if (!i) g.lineTo(c.x - c.nx * c.w * 1.5 + c.tx * 24, c.y - c.ny * c.w * 1.5 + c.ty * 24); g.lineTo(c.x - c.nx * c.w * 1.5, c.y - c.ny * c.w * 1.5); }); g.lineTo(a.x - a.nx * a.w * 1.5 - a.tx * 24, a.y - a.ny * a.w * 1.5 - a.ty * 24); g.closePath(); g.fillStyle = grad(0, 1); g.fill();
      strip(-.5, -1.4, grad(2, 1), .42); strip(.32, .8, grad(1), .5);
    } else { const sd = ns[0].sk && right ? 1 : -1; const f = s.leg || s.head ? s : null; if (sd > 0) { g.fillStyle = grad(0, 1, f); loopPath(s.out); g.fill(); } strip(-.3, -1.4, grad(2, sd, f), .38); strip(-.68, -1.4, grad(2, sd, f), .5); strip(.28, .8, grad(1, sd, f), .5); }
    if (ns[0].roll) { // 薄い板を巻いた合わせ目。長いほうへ1本と、先に見える巻き
      const line = (u: number, w: number, c: string) => { g.beginPath(); curve(C.map((c, i) => ({ x: c.x + c.nx * c.w * (u + .08 * Math.sin(i * .5)), y: c.y + c.ny * c.w * (u + .08 * Math.sin(i * .5)) }))); g.lineCap = 'round'; stroke(w, c); }; line(-.14, 9, SKIN[ns[0].tone][2][0]); line(-.07, 5, SKIN[ns[0].tone][1][0]); }
    if (ns[0].gloss) { const c0 = C.length > 6 ? C.slice(1, Math.ceil(C.length * .62)) : C; if (c0.length > 2) { g.beginPath(); curve(c0.map(c => ({ x: c.x + c.nx * c.w * .56, y: c.y + c.ny * c.w * .56 }))); g.lineCap = 'round'; stroke(6, `rgba(255,246,214,${.55 * ns[0].gloss})`); } }
    C.forEach((c, j) => { const p = ns[c.i]; for (const m of p.mark) { if (m.k < (p.sk ? .84 : .94)) continue; const sd = m.u > 0 ? -1 : 1, kind = K2(p, sd); if (kind === 'goo') continue; // 明るい面を少しだけ散らす。ぬれると艶
      const x = c.x + c.nx * c.w * m.u * .8 + c.tx * GAP * m.v, y = c.y + c.ny * c.w * m.u * .8 + c.ty * GAP * m.v, r = (3 + m.r) * (.8 + c.w / 70); g.save(); g.translate(x, y); g.rotate(m.a); g.beginPath(); g.moveTo(-r, -r * .3); g.lineTo(-r * .2, -r * .7); g.lineTo(r, -r * .2); g.lineTo(r * .5, r * .6); g.lineTo(-r * .6, r * .5); g.closePath(); g.globalAlpha = .4 * (1 - W2(p, sd) * .7); g.fillStyle = SKIN[kind || p.tone][1][0]; g.fill(); g.restore(); g.globalAlpha = 1; } });
    for (const [v, sd] of ns[0].sk ? [[.6, -1], [-.34, 1]] : [[.6, -1]]) { let run: Pt[] = [], sum = 0; const flush = () => { if (run.length > 2) { g.beginPath(); curve(run); g.lineCap = 'round'; stroke(lerp(2.5, 6.5, clamp(C[C.length >> 1].w / 60, 0, 1)), `rgba(255,241,200,${sum / run.length * .7})`); } run = []; sum = 0; }; // ねばる所と、ぬれた所のつや。途切れさせず1本で引く
      C.forEach((c, j) => { const p = ns[c.i], kind = K2(p, sd), wv = W2(p, sd), sh = kind === 'goo' ? .62 + wv * .38 : kind ? 0 : wv; if (sh > .1 && j < C.length - 1) { run.push({ x: c.x + c.nx * c.w * v, y: c.y + c.ny * c.w * v }); sum += sh; if (c.i % 7 === 5 && run.length > 3) flush(); } else flush(); }); flush(); }
    // ひび
    for (let j = 0; j < C.length - 1; j++) { const c = C[j], d = C[j + 1], l = links[c.i]; if (!l || l.cut) continue; const k = Math.max(l.crack / 3, l.tired, l.bend); if (k <= 0) continue; const mx = (c.x + d.x) / 2, my = (c.y + d.y) / 2, w = (c.w + d.w) / 2; g.beginPath(); for (let q = 0; q <= 6; q++) { const u = -1 + q / 6 * 2 * clamp(.35 + k * .7, 0, 1), o = (q % 2 ? 5 : -4) * (1 + l.z * .4); const X = mx + c.nx * w * u + c.tx * o, Y = my + c.ny * w * u + c.ty * o; q ? g.lineTo(X, Y) : g.moveTo(X, Y); } g.lineWidth = 1.4 + k * 1.4; g.lineJoin = 'round'; g.strokeStyle = '#a06a2e'; g.stroke(); }
    g.restore(); }
  ns.forEach((p, i) => { if (!p.hump) return; const c = at(i, 0, 1), sd = p.hump, soft = smooth(...T.soften as [number, number], p.wet), [tx, ty] = raw(i), x = c.x + ty * sd * (c.w - 5), y = c.y - tx * sd * (c.w - 5); // 黒いこぶ。ふやけると飴色になる
    g.save(); g.translate(x, y); g.beginPath(); for (let k = 0; k < 9; k++) { const a = k / 9 * TAU, r = 14 * (1 + (k * 5 % 9 / 9 - .45) * .16 * (1 - soft)); g[k ? 'lineTo' : 'moveTo'](Math.cos(a) * r * .92, Math.sin(a) * r); } g.closePath(); g.lineJoin = 'round'; stroke(5, mix('#38231f', '#9c5f22', soft)); g.fillStyle = mix('#5b3a30', '#d58a34', soft); g.fill(); g.beginPath(); g.arc(0, 0, 8, 3.5, 4.6); g.lineCap = 'round'; stroke(3, mix('#a07a68', '#f6cd84', soft)); g.restore(); });
  if (ns[0].roll) { const s = strands[0], z = s.z; if (z.i === n - 1 && n > 3) { const r = z.w * .96, t = ns[0].tone; g.save(); g.translate(z.x + z.tx * 3, z.y + z.ty * 3); g.rotate(Math.atan2(z.ty, z.tx)); g.beginPath(); g.ellipse(0, 0, r * .34, r, 0, 0, TAU); g.fillStyle = SKIN[t][1][0]; g.fill(); stroke(5, SKIN[t][3][0]); g.beginPath(); for (let q = 0; q <= 26; q++) { const h = q / 26, a = .6 + h * 9.5, d = r * lerp(.8, .12, h); const X = Math.cos(a) * d * .34, Y = Math.sin(a) * d; q ? g.lineTo(X, Y) : g.moveTo(X, Y); } g.lineCap = 'round'; stroke(4, SKIN[t][2][0]); g.restore(); } }
};

const drawStick = (strong: boolean) => { // 壁とのくっつき。こげ茶の丸い粒が頑固な所
  for (const s of stick) {
    const n = node[s.i]; if (s.hp <= 0 || n.gone || (s.strong || s.goo) !== strong) continue; const e = edge(s.i, s.side), wy = bent ? s.y0 : n.y0, wx = cx(wy) + s.side * (half(wy) + 3), h = (s.strong ? 20 : s.goo ? 17 : 11) * (.45 + .55 * s.hp), ex = e.x - s.side * (s.strong ? 13 : 9), st = clamp(Math.abs(n.y - wy) / 10, 0, 1);
    const col = s.goo ? mix('#b9641a', '#e3a040', W2(n, s.side)) : s.strong ? mix('#7a4a32', '#8f5a30', n.wet) : mix('#b87b35', '#b06a24', n.wet);
    g.beginPath(); g.moveTo(wx, wy - h); g.quadraticCurveTo((wx + ex) / 2, wy - h * .35 * (1 - st) + (e.y - wy) * .4, ex, e.y - h * .7); g.quadraticCurveTo(ex - s.side * h * .5, e.y, ex, e.y + h * .7); g.quadraticCurveTo((wx + ex) / 2, wy + h * .35 * (1 - st) + (e.y - wy) * .4, wx, wy + h); g.closePath(); g.fillStyle = col; g.fill();
    if (s.goo) { g.lineCap = 'round'; g.beginPath(); g.moveTo(lerp(wx, ex, .25), lerp(wy, e.y, .25) - h * .45); g.lineTo(lerp(wx, ex, .75), lerp(wy, e.y, .75) - h * .3); stroke(3, 'rgba(255,232,190,.7)'); }
    if (s.strong) { const x = lerp(wx, ex, .5), y = lerp(wy, e.y, .5), r = 10 * (.5 + .5 * s.hp); g.beginPath(); g.ellipse(x, y, r * 1.1, r, 0, 0, TAU); g.fillStyle = '#6b3f2c'; g.fill(); g.beginPath(); g.arc(x, y, r * .6, 3.6, 4.7); g.lineCap = 'round'; stroke(2.6, 'rgba(255,226,196,.6)'); }
  }
};
const drawDark = () => { // 奥は暗くて見えない
  const pts = cavity(); g.save(); loopPath(pts); g.clip(); const y = last ? lit : Math.min(lit, END - 6), d = g.createLinearGradient(0, y - 70, 0, y + 70), see = bent ? .4 : mat ? .72 : 1; d.addColorStop(0, 'rgba(48,32,38,0)'); d.addColorStop(.55, `rgba(48,32,38,${.7 * see})`); d.addColorStop(1, `rgba(48,32,38,${.88 * see})`); g.fillStyle = d; g.fillRect(0, y - 70, 390, 1100); // 材質が2つあるものは、先を読めるように少し透かす
  if (glow > .02) { const q = g.createLinearGradient(0, 240, 0, 760); q.addColorStop(0, 'rgba(255,226,160,0)'); q.addColorStop(.2, `rgba(255,226,160,${glow * .2})`); q.addColorStop(1, 'rgba(255,226,160,0)'); g.fillStyle = q; g.fillRect(0, 230, 390, 540); } g.restore();
};
const stem = (x: number, y: number) => { // 道具の柄。穴の口を通って上へ
  if (bent && y > MOUTH + 40) { const o = x - cx(y), P = [{ x, y }]; for (let q = y - 36; q > MOUTH + 14; q -= 36) P.push({ x: cx(q) + o * lerp(.95, .75, clamp((y - q) / 200, 0, 1)), y: q }); const m = cx(MOUTH) + o * .5; return [...P, { x: m, y: MOUTH }, { x: m + 26, y: MOUTH - 260 }, { x: m + 70, y: MOUTH - 900 }]; } // 曲がった穴にそって曲がる
  const mx = clamp(lerp(x, 195, .35), cx(MOUTH) - 46, cx(MOUTH) + 46); return y > MOUTH ? [{ x, y }, { x: lerp(x, cx(y - 50), .75), y: Math.max(y - 60, MOUTH + 6) }, { x: mx, y: MOUTH }, { x: mx + 26, y: MOUTH - 260 }, { x: mx + 70, y: MOUTH - 900 }] : [{ x, y }, { x: x + 10, y: y - 100 }, { x: x + 34, y: y - 300 }, { x: x + 90, y: y - 900 }];
};
const drawTool = () => {
  const { x, y } = tip, P = stem(x, y); g.lineCap = 'round'; g.lineJoin = 'round'; const line = (w: number, c: string, o = 0) => { g.beginPath(); curve(P.map(p => ({ x: p.x + o, y: p.y }))); g.lineWidth = w; g.strokeStyle = c; g.stroke(); };
  if (tool === 1) {
    const d = y > (node[Math.max(0, headOf())].y - 16) ? rod.side : -1; line(9, '#8a5a2a'); line(6, '#ecc680'); line(2, '#fbe5b4', -1);
    g.save(); g.translate(x, y); g.beginPath(); g.moveTo(-3, -16); g.quadraticCurveTo(-3, -2, d * 5, 5); g.quadraticCurveTo(d * 11, 7, d * 8, 0); g.quadraticCurveTo(4, -4, 4, -16); g.closePath(); g.lineWidth = 3; g.strokeStyle = '#8a5a2a'; g.stroke(); g.fillStyle = '#f3cd85'; g.fill(); g.restore();
  } else if (tool === 0) {
    line(20, 'rgba(8,50,64,.55)'); line(15, 'rgba(205,240,247,.45)'); line(9, 'rgba(76,190,224,.85)'); line(3, 'rgba(255,255,255,.75)', -5);
    g.beginPath(); g.moveTo(x - 7, y - 14); g.lineTo(x - 2.5, y + 5); g.lineTo(x + 2.5, y + 5); g.lineTo(x + 7, y - 14); g.closePath(); g.fillStyle = '#d6f3f8'; g.fill(); g.lineWidth = 1.5; g.strokeStyle = '#2b7f95'; g.stroke();
    if (tip.on && tank > 0) { g.beginPath(); g.arc(x, y + 9, 2 + 3 * (1 - (tip.dt ?? 0) / .2), 0, TAU); g.fillStyle = '#7fdcf5'; g.fill(); }
  } else {
    if (grab >= 0) { P[0] = { x, y }; const k = tension * 5; P[1].x += Math.sin(clock * 60) * k * .4; }
    line(17, '#1c5a60'); line(12, '#3fbdb6'); line(3, '#a9f0e6', -3); const w = grab >= 0 ? 23 + tension * 3 : 18, h = grab >= 0 ? 15 - tension * 4 : 17;
    g.beginPath(); g.moveTo(x - 7, y - h - 5); g.quadraticCurveTo(x - 9, y - 6, x - w, y + 6); g.quadraticCurveTo(x, y + 13, x + w, y + 6); g.quadraticCurveTo(x + 9, y - 6, x + 7, y - h - 5); g.closePath(); g.lineWidth = 4; g.strokeStyle = '#1c5a60'; g.stroke(); g.fillStyle = '#ff9468'; g.fill(); g.beginPath(); g.moveTo(x - w * .6, y + 2); g.quadraticCurveTo(x - 6, y - 5, x - 4, y - h); g.lineWidth = 3; g.strokeStyle = '#ffd0b0'; g.stroke();
    if (tip.on && grab < 0) for (let i = 0; i < 3; i++) { const t = (clock * 1.8 + i / 3) % 1; g.beginPath(); g.ellipse(x, y + 10 + (1 - t) * 24, 10 + (1 - t) * 14, 4, 0, 0, TAU); g.lineWidth = 2; g.strokeStyle = `rgba(190,250,240,${t * .7})`; g.stroke(); }
  }
};
const drawLean = () => { // 曲がり角: いま引いている向き
  if (!bent || grab < 0 || outT) return; const { x, y } = tip; g.lineCap = 'round'; g.lineJoin = 'round';
  for (const d of [-1, 1]) { const on = smooth(.2, .75, lean * d), X = x + d * (50 + on * 10); for (const [w, c] of [[11, `rgba(60,16,30,${.35 + on * .5})`], [6, `rgba(255,243,223,${.38 + on * .62})`]] as [number, string][]) { g.beginPath(); g.moveTo(X - d * 6, y - 11); g.lineTo(X + d * 5, y); g.lineTo(X - d * 6, y + 11); stroke(w, c); } }
};
const drawGuide = () => { // 最初の一手だけ、触る場所を示す
  if (grab >= 0) return; let p: Pt | null = null; const h = headOf(); if (h < 0) return;
  if (tool === 1 && !touched) { const a = frontier(-1), b = frontier(1), s = a && (!b || a.i < b.i) ? a : b; if (s) p = { x: cx(node[s.i].y) + s.side * (half(node[s.i].y) - 6), y: node[s.i].y }; } else if (tool !== 1 && !tip.on) p = { x: node[h].x, y: node[h].y - 14 };
  if (!p || tip.on) return; const t = (clock * .8) % 1; g.beginPath(); g.arc(p.x, p.y, 10 + t * 24, 0, TAU); g.lineWidth = 4 * (1 - t); g.strokeStyle = `rgba(255,248,220,${1 - t})`; g.stroke();
};
const drawFx = () => {
  for (const b of bits) { g.save(); g.translate(b.x, b.y); g.rotate(b.a); g.globalAlpha = clamp((5 - b.t) * 1.2, 0, 1); g.fillStyle = b.wet > .4 ? '#d57f1c' : b.k > .5 ? '#f3cf86' : '#c98a35'; g.beginPath(); g.moveTo(-b.r, -b.r * .5); g.lineTo(b.r * .3, -b.r); g.lineTo(b.r, b.r * .2); g.lineTo(-b.r * .2, b.r); g.closePath(); g.fill(); g.restore(); }
  for (const d of drops) { const l = d.run ? 9 : 6; g.beginPath(); g.moveTo(d.x, d.y - l - 5); g.quadraticCurveTo(d.x + 7, d.y + 2, d.x, d.y + 5); g.quadraticCurveTo(d.x - 7, d.y + 2, d.x, d.y - l - 5); g.fillStyle = '#8ee3fa'; g.fill(); }
  for (const s of sparks) { const k = 1 - s.t / s.d; g.beginPath(); if (s.bub) { g.arc(s.x, s.y, s.r * (1.3 - k * .3), 0, TAU); g.lineWidth = 1.4; g.strokeStyle = `rgba(214,246,255,${k})`; g.stroke(); } else { const r = s.r * k * 1.6; g.moveTo(s.x, s.y - r); g.quadraticCurveTo(s.x, s.y, s.x + r, s.y); g.quadraticCurveTo(s.x, s.y, s.x, s.y + r); g.quadraticCurveTo(s.x, s.y, s.x - r, s.y); g.quadraticCurveTo(s.x, s.y, s.x, s.y - r); g.fillStyle = s.c!; g.fill(); } }
  if (clenchT < .75) { const k = Math.min(1, clenchT / .1), a = 1 - smooth(.5, .75, clenchT); g.save(); g.globalAlpha = a; g.translate(rod.side < 0 ? 86 : 312, 168 - clenchT * 14); g.rotate(rod.side * .14); g.scale(.6 + k * .45, .6 + k * .45); g.font = `400 34px ${BIG}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round'; g.lineWidth = 9; g.strokeStyle = '#a8404c'; g.strokeText('ビクッ', 0, 0); g.fillStyle = '#fff3df'; g.fillText('ビクッ', 0, 0); g.restore(); }
  for (const r of rings) { if (r.t < 0) continue; const k = r.t / r.d; g.beginPath(); g.arc(r.x, r.y, r.r * (1 - (1 - k) ** 3), 0, TAU); g.lineWidth = 12 * (1 - k); g.strokeStyle = `rgba(255,243,207,${(1 - k) * .8})`; g.stroke(); }
};
const draw = (quiet = false) => { // quiet: 切り替わりの途中。道具は描かない
  g.save(); const q = calm ? 0 : shake + (grab >= 0 && tension > .5 ? (tension - .5) * 3 : 0); g.translate(OX + (Math.random() - .5) * q, (Math.random() - .5) * q); g.scale(S, S); g.translate(0, -cam);
  drawEar(); const pieces = []; for (let i = 0; i < N;) { const z = tailOf(i); if (!node[i].gone) pieces.push([i, z]); i = z + 1; }
  drawStick(false); for (const [a, z] of pieces.reverse()) drawWax(node.slice(a, z + 1), link.slice(a, z + 1)); drawStick(true);
  for (const k of goo) { g.lineCap = 'round'; for (const o of [-6, 1, 7]) { g.beginPath(); g.moveTo(k.x0, k.y0 + o); g.quadraticCurveTo((k.x0 + tip.x) / 2, (k.y0 + tip.y) / 2 + 12 + o, tip.x, tip.y + o * .3); stroke(3.4 * (1 - k.t / .3), '#e09a3c'); } }
  drawDark(); if (!quiet) { drawGuide(); if (tool === 1) drawTool(); drawFx(); if (tool !== 1) drawTool(); drawLean(); } g.restore();
};
const laid = (ns: PieceNode[], len: number, sag = 0) => { let x = -len / 2 + 7; return ns.map((n, i) => { const o = { ...n, lay: 1, x, y: Math.sin(i * .45 + ns[0].bump[0]) * 6 + sag }; x += n.step; return o; }); }; // 取れたものを横に寝かせる
let acc = 0;
return {
  open, keep, state, make, drawWax, laid, fit, draw, letGo, drawLaid: (i: Piece) => drawWax(i.flat ??= laid(i.ns, i.len, i.sag), i.ns.map(n => ({ ...n.link, pull: 0 }))),
  run(dt: number) { acc += dt; while (acc >= 1 / 240) { acc -= 1 / 240; if (phase === 'play') step(1 / 240); if (hold > 0) { acc = 0; break; } } slowStep(dt); },
  aim(x: number, y: number) { tip.tx = (x - OX) / S; tip.ty = y / S + cam; }, press() { tip.on = true; tip.dt = bent ? .15 : 0; }, lift() { tip.on = false; if (grab >= 0) letGo(); }, up: 58,
  swap() { if (grab >= 0) letGo(); tip.on = false; tip.x = 195; tip.y = rod.y = Math.min(200, 200 + cam); },
  anchor(i: Big) { const h = i.sec!.node.findIndex(n => !n.gone), n = i.sec!.node[Math.min(N - 1, Math.max(0, h) + 1)]; return { x: OX + cx(n.y0) * S, y: (n.y0 - Math.min(0, i.sec!.node[Math.max(0, h)].y0 - 180)) * S, r: P.w[2] * S }; }, // 切り替わりで、上からの大物と重ねる所
  get torn() { return tornN; }, get bent() { return bent; }, get humps() { return humps; }, get lean() { return lean; }, get caught() { return caught; }, get node() { return node; }, get link() { return link; }, get stick() { return stick; }, get grab() { return grab; }, get cam() { return cam; }, get S() { return S; }, get OX() { return OX; }, get outT() { return outT; }, get tension() { return tension; }, get cork() { return cork; }, get popped() { return popped; }, get pops() { return pops; }, get fv() { return fv; }, get pain() { return pain; }, get tip() { return tip; }, get phase() { return phase; }, frontier, cx, half, headOf, reach, W2, get T() { return T; },
};
})();

// ── 上から: 暗い穴を奥へ進み、小さいものを取り、大物にふれる ─────────────────
// 座標: x は右、y は下、z は耳の奥へ。耳の表面が z=0。のぞく目（cam）が穴の中心にそって奥へ動く
const above = (() => {
const T = ABOVE, END = 1850, F = 420, SEE = 400, DEEP = .85; // END: つきあたり、SEE: 目から先を描く長さ、DEEP: 断面の長さを、ここでの長さに直す
let puff = 0, sore = 0, clench = 0; // 大きいのが抜けるとき壁がふくらむ量、赤み、ビクッと縮んだ量
const radius = (z: number) => { // 奥行き z での穴の太さ。ゆるく太ったり細ったりしながら続く
  if (z <= 0) return 122; return lerp(122, 105 + 4 * Math.cos(z / 56), smooth(0, 100, z)) - 24 * smooth(END - 150, END, z) - (sore * 2 + clench * 13 - puff) * smooth(0, 40, z);
};
const wave = (a: number) => 1 + .03 * Math.sin(2 * a + .7) + .012 * Math.sin(3 * a + 1);
const wall = (a: number, z: number) => radius(z) * wave(a), axis = (z: number): [number, number] => z <= 0 ? [0, 0] : [18 * (1 - Math.cos(z / 190)), -30 * (1 - Math.cos(z / 250))]; // ゆるく曲がりながら奥へ

type Crumb = { x: number; y: number; z: number; vx: number; vy: number; vz: number; r: number; a: number; s: number; t: number; wet: number; k: number };
type Drop = { sx: number; sy: number; z: number; v: number; dead?: number };
type Spark = { x: number; y: number; z: number; vx: number; vy: number; t: number; d: number; r: number; c: string };
type Ring = { x: number; y: number; z: number; t: number; d: number; r: number; c?: string };
let items: Item[] = [], bits: Crumb[], drops: Drop[], sparks: Spark[], rings: Ring[], reds: { a: number; z: number; k: number }[], told: Told, uid = 0, S = 1, OX = 195, OY = 330, Z = 1;
let tip: { sx: number; sy: number; tx: number; ty: number; lx: number; ly: number; x: number; y: number; z: number; on: boolean; d?: number; dt?: number }, cam = { x: 0, y: 0, z: 0 }, eye = { x: 0, y: 0 }, zoom = .8, shake = 0, glow = 0, bright = 0, veil = 0, lamp: { x: number; y: number; z: number; k: number; d?: number }, fv = 0, eff = 0, tr = 0, pain = 0, clenchT = 9, at = 0, on: Item | null = null, spillT = 0, dwellT = 0, fresh = 0, touched = false, walked = false;
let walk = 0, trip: { from: number; to: number; t: number; d: number } | null = null, idle = 9, peekT = 0; // walk: 進んでいる向き（1 奥へ、-1 手前へ、0 止まっている）、trip: いまの移動
const make = (kind: Item['kind'], a: number, z: number, r: number, rand: Rand, more?: object) => ({ id: uid++, kind, a, z, r, len: 0, hp: [1, 1], wet: 0, loose: false, where: 'wall', hurt: 0, wob: 0, wobV: 0, fall: 1, z0: z, lift: 0, found: false, spin: rand() * TAU, lump: Array.from({ length: 9 }, () => rand() * 2 - 1), ...more }) as Item;
const look = (z: number) => { cam.z = z; [cam.x, cam.y] = axis(z); };
const reset = () => {
  const r = rnd(97); uid = 0; items = [...rule().flakes.map(([a, z, q]) => make('flake', a, z, q, r)), ...PLUGS.map((p, i) => make('big', p.a, p.z, p.r, r, { plug: i, len: (p.w.length - 1) * 24 * DEEP }))]; bits = []; drops = []; sparks = []; rings = []; reds = []; told = {}; on = null; trip = null; look(0);
  pain = sore = clench = fv = eff = tr = puff = shake = glow = bright = veil = spillT = dwellT = fresh = walk = peekT = 0; clenchT = 9; zoom = .8; touched = walked = false; lamp = { x: 0, y: 0, z: -30, k: .5 };
  tip = { sx: OX + 46 * S, sy: OY + 158 * S, tx: 0, ty: 0, x: 40, y: 150, z: -46, on: false } as typeof tip; tip.tx = tip.lx = tip.sx; tip.ty = tip.ly = tip.sy;
};
const tellOnce = (k: string, s: string, use = -1) => { if (told[k] && clock - told[k] < 9) return; told[k] = clock; say(s, 3.4); nudge = use; nudgeT = use >= 0 ? 3.4 : 0; };
const rest = () => items.filter(i => i.where === 'wall'), held = () => items.filter(i => i.where === 'spoon') as Flake[], bigs = () => items.filter(i => i.kind === 'big' && i.where === 'wall') as Big[];
const next = () => bigs().sort((a, b) => a.z0 - b.z0)[0] ?? null, limit = () => { const b = next(); return b ? b.z - T.stop : END - 330; }; // 大物の手前までしか進めない
const near = (i: Item) => { const d = i.z - cam.z; return d > -235 && d < (i.kind === 'big' ? T.stop + 10 : T.light); }, reachable = () => rest().filter(near); // 明かりの中にあって、さわれるもの。大物は、すぐ前まで来たらさわれる

// 動き
const crumb = (x: number, y: number, z: number, n: number, pow: number, wet = 0) => { for (let i = 0; i < n && bits.length < 110; i++) { const a = Math.random() * TAU, v = pow * (.3 + Math.random() * .8); bits.push({ x: x + Math.cos(a) * 4, y: y + Math.sin(a) * 4, z, vx: Math.cos(a) * v - (x - cam.x) * .3, vy: Math.sin(a) * v - (y - cam.y) * .3, vz: -pow * (1 + Math.random() * 1.6), r: 1.2 + Math.random() * 2.2, a, s: (Math.random() - .5) * 12, t: 0, wet, k: Math.random() }); } };
const spark = (x: number, y: number, z: number, n: number, pow: number, c = '#fff3cf') => { for (let i = 0; i < n; i++) { const a = Math.random() * TAU, v = pow * (.3 + Math.random()); sparks.push({ x, y, z, vx: Math.cos(a) * v, vy: Math.sin(a) * v, t: 0, d: .4 + Math.random() * .6, r: 2 + Math.random() * 4, c }); } };
const ring = (x: number, y: number, z: number, r: number, d = .4, c?: string) => rings.push({ x, y, z, t: 0, d, r, c });
const spot = (a: number, z: number, inn = 8): [number, number, number] => { const [x, y] = axis(z), r = wall(a, z) - inn; return [x + Math.cos(a) * r, y + Math.sin(a) * r, z]; };
const depthOf = (i: Item) => lerp(i.z0, i.z, smooth(0, 1, i.fall));
const place = (i: Item) => { const z = depthOf(i); return spot(i.a, z, i.kind === 'big' ? Math.min(radius(z) - 3, i.r + 6) : i.r * (.42 + .3 * i.lift)); }; // 大物は穴をほとんどふさぎ、片側に寄っている
const seen = (i: Item) => { const q = at3(...place(i)); return { ...q, r: i.r * q.s }; }; // 画面での位置と大きさ
const wallAt = (sx: number, sy: number) => { let lo = cam.z, hi = Math.min(END, cam.z + SEE); const out = (z: number) => { const [x, y] = axis(z), q = at3(x, y, z); return Math.hypot(sx - q.x, sy - q.y) - wall(Math.atan2(sy - q.y, sx - q.x), z) * q.s; }; if (out(hi) < 0) return hi; if (out(lo) > 0) return -1; for (let i = 0; i < 12; i++) { const m = (lo + hi) / 2; if (out(m) < 0) lo = m; else hi = m; } return lo; }; // 画面のその点に見えている壁の深さ。手前すぎて見えない所は -1
const rimR = () => radius(cam.z) * Z, outside = () => Math.hypot(tip.sx - OX, tip.sy - OY) > rimR() * .97; // 目のある所の輪。ここより外へ運ぶと、取れたことになる
// 手前のものに隠れず、ほかと重ならない向きを探す
const freeAngle = (a: number, z: number, r: number) => { let best = Math.sin(a) < -.5 ? Math.cos(a) < 0 ? 2.8 : .3 : a, room = -1; for (let k = 0; k < 18; k++) { const b = a + (k ? (k % 2 ? 1 : -1) * (.18 + k * .11) : 0); let d = 9; for (const i of rest()) if (i.kind === 'flake' && Math.abs(i.z - z) < 60) d = Math.min(d, Math.abs(wrap(i.a - b)) * 90 - i.r - r); if (Math.sin(b) < -.5) continue; if (d > 6) return b; if (d > room) { room = d; best = b; } } return best; };
const sink = (i: Item, by = T.fall) => { i.z0 = i.where === 'wall' ? depthOf(i) : Math.max(cam.z + 20, wallAt(tip.sx, tip.sy)); i.where = 'wall'; const b = next(); i.z = clamp(i.z0 + by * (.7 + Math.random() * .5), 20, b ? PLUGS[b.plug].z - 40 : limit() + T.ahead); i.z0 = Math.min(i.z0, i.z); i.a = freeAngle(i.a, i.z, i.r); i.fall = 0; i.loose = true; i.lift = 1; i.hurt = 0; }; // 奥へ落ちる。なくならず、また取れる。大物がもうなければ、進める所から手が届く深さで止める
const chipOff = (i: Flake) => { i.hurt = 0; crumb(...place(i), 7, 90, i.wet); shake = Math.max(shake, 5); buzz(20); snd.poro();
  if (i.r > 16) { const p = i.r * .64; i.r = p; const j = make('flake', i.a + .3, i.z, p * .92, Math.random, { wet: i.wet, found: true }); items.push(j); sink(j); say('割れて、奥へ落ちた', 2); } else say('かけらが奥へ落ちた', 2); sink(i); };
const flinch = (a: number) => { // 耳がビクッと縮む。近くのかけらが落ちて、少し遠回りになる
  clenchT = 0; pain = 0; winces++; sore = Math.min(1, sore + .5); shake = Math.max(shake, 12); buzz([30, 20, 30]); snd.flinch(); reds.push({ a, z: cam.z + 40, k: 1 }); if (on?.kind === 'flake') chipOff(on); on = null; for (const i of held()) sink(i, 40); say('ビクッとした。やさしくこする', 2.4);
};
const deliver = (i: Flake, x: number, y: number) => { i.where = 'gone'; const z = cam.z - 30, q = back(x, y, z); ring(...q, z, 30 + i.r * 2, .4); spark(...q, z, 6, 120); buzz(8); toTray(i, x, y); snd.snap(Math.min(14, tray.length + fly.length)); touched = true; hintT = 0; }; // 外へ出せた
const load = (i: Item) => i.r > 16 ? 3 : 1, scoop = (i: Item) => { if (held().reduce((a, i) => a + load(i), 0) + load(i) > T.room) { tellOnce('full', '先に、乗っているものを外へ出す'); return; } i.where = 'spoon'; i.pop = 0; snd.kari(i.r > 16 ? 1 : 1.4); buzz(8); };
const wear = (i: Item, v: number) => { i.hp[0] = i.hp[1] = Math.max(0, i.hp[0] - v * Math.min(1, (13 / i.r) ** 2)); if (i.hp[0] <= 0 && !i.loose) { i.loose = true; i.wobV += 9; snd.peel(i.r > 16); } return i.hp[0] <= 0; };

const contact = (reachPx: number, x = tip.sx, y = tip.sy) => { // 道具の先がふれているもの。手前にあるものが先
  let best: { i: Item; d: number; z: number } | null = null; for (const i of reachable()) { if (i.fall < .8) continue; const q = seen(i), d = Math.hypot(x - q.x, y - q.y) - Math.max(q.r * (i.kind === 'big' ? .92 : 1), 11 * S) - (i.kind === 'big' ? 0 : reachPx * S) - (i === on ? 9 * S : 0); if (d < 0 && (!best || i.z < best.z - 25 || (i.z < best.z + 25 && d < best.d))) best = { i, d, z: i.z }; } return (best as { i: Item } | null)?.i ?? null;
};
const meet = (i: Big, dt: number) => { // 大物にふれたら、断面へ。かけらを取る途中でかすっただけなら移らない
  if (held().length) { tellOnce('full', '先に、乗っているものを外へ出す'); return; }
  dwellT += dt; if (fresh > 0 || dwellT > T.dwell) enter(i);
};
const pick = (dt: number) => { // 耳かき。ふれてやさしく動かすとはがれ、先に乗る。そのまま外へ運び出す
  const carry = held(), deep = wallAt(tip.sx, tip.sy); at = Math.atan2(tip.sy - OY, tip.sx - OX); eff = 0; let hurting = false, scr = 0;
  if (carry.length && outside()) { carry.forEach((i, k) => deliver(i, tip.sx + (k - (carry.length - 1) / 2) * 16 * S, tip.sy)); snd.loop('scrape', 0); return false; }
  on = tip.on && clenchT >= T.shut ? contact(5) : null; if (!tip.on || clenchT < T.shut || deep < 0 && !on) { on = null; snd.loop('scrape', 0); return false; }
  if (carry.length) { spillT = fv > T.spill ? spillT + dt : 0; if (spillT > .06) { spillT = 0; for (const i of carry) sink(i, 50); snd.poro(); say('こぼれた。ゆっくり運ぶ', 2.2); return false; } }
  tr += fv * dt; const rude = smooth(...T.rough as [number, number], fv); eff = smooth(...T.gentle as [number, number], fv) * lerp(1, T.roughEff, rude);
  if (on?.kind === 'big') { meet(on, dt); snd.loop('scrape', 0); return false; } dwellT = 0; const lit = deep >= 0 && deep - cam.z < T.light;
  if (on) {
    const i = on, good = eff > .6, p = place(i); if (i.loose) { if (fv > 14) scoop(i); } else if (wear(i, eff * T.scoop * (i.wet > .3 ? T.scoopWet : 1) * dt)) scoop(i);
    if (i.where === 'wall') { i.hurt += dt * rude * T.chip; if (i.hurt >= 1) chipOff(i); } scr = good ? .35 : clamp(fv / 900, 0, 1);
    if (tr > (good ? 17 : 26)) { tr = 0; i.wobV += (Math.random() - .5) * 7; if (good) { snd.kari(i.r > 16 ? .9 : 1.35); spark(...p, 2, 80, '#ffe9a8'); if (Math.random() < .5) crumb(...p, 1, 45, i.wet); } else if (fv > T.rough[0]) { snd.zari(); shake = Math.max(shake, 2.5); } }
  } else if (tr > 30) { tr = 0; if (lit && !carry.length) snd.tick(.4); }
  if (lit && !carry.length) { const quick = clamp((fv - T.painFrom) / 400, 0, 1.6); if (quick > 0) { hurting = true; pain += dt * quick * T.pain; } else if (!on && fv > 60) { hurting = pain < .5; if (pain < .5) pain += dt * T.bare; } }
  if (pain >= 1) flinch(at); snd.loop('scrape', scr * .3, eff > .6 ? 2700 : 800); return hurting;
};
const suck = (dt: number) => { // 吸引。かけらは吸い取り、大物にふれたら断面へ
  if (!tip.on || clenchT < T.shut) { on = null; return; }
  on = contact(12); if (!on) { dwellT = 0; return; } const i = on; if (i.kind === 'big') { meet(i, dt); return; } dwellT = 0;
  i.wobV += (Math.random() - .5) * 3; if (Math.random() < dt * 20) snd.tick(.8); if (wear(i, (i.loose ? T.suckLoose : i.wet > .3 ? T.suckWet : T.suck) * dt)) { snd.out(); deliver(i, tip.sx, tip.sy); on = null; }
};
const pour = (dt: number) => { // 液。かけらはぬれて吸いやすくなる。大物にふれたら断面へ
  const i = contact(6); if (i?.kind === 'big') { meet(i, dt); if (turn) return; } else dwellT = 0; if (tank <= 0) { dry(); return; } tip.dt = (tip.dt ?? 0) - dt; if (tip.dt <= 0) { tip.dt = .2; tank--; drops.push({ sx: tip.sx, sy: tip.sy, z: cam.z - 58, v: 60 }); }
};

// 進む。「奥へ」を1回押すと、次に何かが見える所まで進んで、自分で止まる
const ahead = () => { const far = limit(); if (far - cam.z < 3) return null; const i = rest().filter(i => i.kind === 'flake' && i.z > cam.z + T.here).sort((a, b) => a.z - b.z)[0]; return i && i.z - T.ahead < far ? Math.max(cam.z + 40, i.z - T.ahead) : far; }; // 次に止まる所
const behind = () => { const i = rest().filter(i => i.kind === 'flake' && i.z < cam.z + 8).sort((a, b) => b.z - a.z)[0]; return i ? Math.max(0, i.z - T.ahead) : null; }; // 手前に残したものの所
const blocked = () => !!next() && limit() - cam.z < 3;
const depart = (to: number | null) => { if (to === null || Math.abs(to - cam.z) < 1) return; for (const i of held()) deliver(i, tip.sx, tip.sy); on = null; peekT = 0; walk = Math.sign(to - cam.z); trip = { from: cam.z, to, t: 0, d: calm ? .3 : clamp(Math.abs(to - cam.z) / T.pace, .8, 2.6) }; };
const stroll = (dt: number) => {
  const far = limit(); if (peekT > 0 && (peekT -= dt) <= 0) { const i = rest().filter(i => i.z > cam.z + T.here).sort((a, b) => a.z - b.z)[0]; if (i) depart(Math.min(cam.z + T.peek, i.z - T.light - 20, far)); else if (rest().length) say('奥まで来た。手前に残りがある', 3.4); } // 大物を抜いたあと、空いた先へ少しだけ進んで見せる
  if (trip) {
    trip.t = Math.min(1, trip.t + dt / trip.d); const k = trip.t * trip.t * (3 - 2 * trip.t), was = Math.floor(cam.z / 62); look(calm ? trip.t < .5 ? trip.from : trip.to : lerp(trip.from, trip.to, k)); veil = calm ? .85 * (1 - Math.abs(trip.t * 2 - 1)) : 0;
    if (!calm && Math.floor(cam.z / 62) !== was) snd.step(); if (trip.t >= 1) { const fwd = walk > 0; trip = null; walk = veil = 0; if (fwd && blocked()) { ring(...place(next()), 70, .5); buzz(14); snd.grip(); say('大物が道をふさいでいる。ふれて抜く', 3.4); } }
  }
  for (const i of rest()) { const d = i.z - cam.z; if (!i.found && d < T.light && d > -90) { i.found = true; if (i.kind === 'big' && !told['b' + i.id]) { told['b' + i.id] = 1; snd.found(); } } else if (i.kind === 'big' && i === next() && d < 330 && !told['s' + i.id]) { told['s' + i.id] = 1; if (cam.z > 1) say('奥に、何かいる', 2.4); } }
};

const step = (dt: number) => {
  clenchT += dt; fresh -= dt; clench = clenchT < .08 ? clenchT / .08 : 1 - smooth(.4, .85, clenchT); sore = Math.max(0, sore - dt * .14); reds = reds.filter(k => (k.k -= dt * .16) > 0);
  const raw = tip.on ? Math.hypot(tip.tx - tip.lx, tip.ty - tip.ly) / dt / S : 0; tip.lx = tip.tx; tip.ly = tip.ty; fv += (Math.min(raw, 2400) - fv) * Math.min(1, dt * 9);
  if (phase === 'play' && !turn) stroll(dt); else if (phase !== 'play') { walk = 0; trip = null; veil = calm ? smooth(-.8, -.78, endT) * (1 - smooth(-.62, -.6, endT)) : smooth(-1.15, -.8, endT) * (1 - smooth(-.62, .1, endT)); if (endT > -.72 && cam.z) { look(0); zoom = .86; bits = []; sparks = []; rings = []; } }
  idle = tip.on ? 0 : idle + dt; if (walk || idle > .6 && !turn) { const k = Math.min(1, dt * (walk ? 10 : 5)); tip.sx += (OX + 96 * S - tip.sx) * k; tip.sy += (OY + 150 * S - tip.sy) * k; } // 進むあいだと、手を離したあとは、道具を手前に引いておく
  else if (tool === 1 && clenchT < T.shut && tip.on) { const a = Math.atan2(tip.ty - OY, tip.tx - OX), r = Math.max(rimR() * 1.05, Math.hypot(tip.tx - OX, tip.ty - OY)), k = Math.min(1, dt * 30); tip.sx += (OX + Math.cos(a) * r - tip.sx) * k; tip.sy += (OY + Math.sin(a) * r - tip.sy) * k; } else { const k = Math.min(1, dt * 48); tip.sx += (tip.tx - tip.sx) * k; tip.sy += (tip.ty - tip.sy) * k; }
  let hurting = false; if (phase === 'play' && !turn && !walk) { if (tool === 1) hurting = pick(dt); else { snd.loop('scrape', 0); eff = 0; on = null; if (tool === 0 && tip.on) pour(dt); if (tool === 2) suck(dt); } }
  if (!hurting) pain = Math.max(0, pain - dt * T.calmDown); snd.loop('slide', 0); snd.loop('suck', tool === 2 && tip.on && !walk && phase === 'play' && !turn ? .16 : 0, 380);
  for (const i of items) { i.wobV += (-i.wob * 700 - i.wobV * 11) * dt; i.wob += i.wobV * dt; i.fall = Math.min(1, i.fall + dt * 2.6); if (i.pop !== undefined) i.pop = Math.min(1, i.pop + dt * 5); if (i.kind === 'flake') i.lift += ((i.loose ? 1 : 1 - i.hp[0]) - i.lift) * Math.min(1, dt * 12); }
  for (const d of drops) { d.v += 900 * dt; d.z += d.v * dt; const z = wallAt(d.sx, d.sy), hit = z < 0 ? null : reachable().filter(i => { const q = seen(i); return Math.hypot(d.sx - q.x, d.sy - q.y) < q.r + 12 * S; }).sort((a, b) => a.z - b.z)[0], land = z < 0 ? cam.z : hit ? hit.z - 10 : Math.min(z, cam.z + 330);
    if (d.z >= land) { d.dead = 1; const p = back(d.sx, d.sy, land); snd.drop(); ring(...p, land, 22, .4, '150,232,255'); spark(...p, land, 3, 45, '#a9ecff'); if (hit?.kind === 'flake') { hit.wet = Math.min(1, hit.wet + T.drop); hit.wobV += 4; } } }
  drops = drops.filter(d => !d.dead); puff *= Math.exp(-dt * 5);
  for (const b of bits) { b.t += dt; b.vz += 640 * dt; b.x += b.vx * dt; b.y += b.vy * dt; b.z += b.vz * dt; b.a += b.s * dt; const [ax, ay] = axis(b.z), dx = b.x - ax, dy = b.y - ay, r = Math.hypot(dx, dy), inn = r < 116; if (inn && b.z > 0) { const m = radius(b.z) - 4; if (r > m) { b.x = ax + dx * m / r; b.y = ay + dy * m / r; b.vz *= .9; } } if (!inn && cam.z < 40 && b.z > -2 && b.z < 40) { b.z = -2; b.vz *= -.2; b.vx *= .5; b.vy *= .5; b.s *= .4; } }
  bits = bits.filter(b => b.t < 2.4);
  for (const s of sparks) { s.t += dt; s.x += s.vx * dt; s.y += s.vy * dt; s.vx *= .95; s.vy *= .95; } sparks = sparks.filter(s => s.t < s.d); for (const r of rings) r.t += dt; rings = rings.filter(r => r.t < r.d);
  shake *= Math.exp(-dt * 9); glow *= Math.exp(-dt * 1.3); bright += ((phase === 'end' ? 1 : 0) - bright) * Math.min(1, dt * 2.4);
  const k = calm || turn || walk ? 0 : tip.on ? .24 : 0; eye.x += (clamp((tip.sx - OX) / S * k, -30, 30) - eye.x) * Math.min(1, dt * 3.5); eye.y += (clamp((tip.sy - OY) / S * k, -30, 30) - eye.y) * Math.min(1, dt * 3.5); // のぞく目。道具の側へ少し傾く
  if (!turn) { const want = phase === 'end' ? cam.z ? 1.2 : .86 : lerp(held().length ? 1.06 : 1.12, held().length ? 1.16 : 1.24, smooth(0, 120, cam.z)); zoom += (want - zoom) * Math.min(1, dt * 2.2); }
  const o = outside() || wallAt(tip.sx, tip.sy) < 0, z = !tip.on || o || clenchT < T.shut ? -46 : tool === 0 ? -66 : held().length ? -30 : on ? on.z - cam.z - 8 : Math.min(wallAt(tip.sx, tip.sy) - cam.z, 240) - 4; tip.d = (tip.d ?? -46) + (z - (tip.d ?? -46)) * Math.min(1, dt * 18); tip.z = cam.z + tip.d; [tip.x, tip.y] = back(tip.sx, tip.sy, tip.z);
  const inn = tip.on && !o, ld = inn ? Math.max(-10, tip.d - 26) : walk > 0 ? 30 : -30, [ax, ay] = axis(Math.max(0, cam.z + ld)), lk = Math.min(1, dt * 9); lamp.x += (lerp(ax, tip.x, inn ? .78 : 0) - lamp.x) * lk; lamp.y += (lerp(ay, tip.y, inn ? .78 : 0) - lamp.y) * lk; lamp.d = (lamp.d ?? -30) + (ld - (lamp.d ?? -30)) * lk; lamp.z = cam.z + lamp.d; lamp.k += ((phase === 'end' ? .25 : inn ? 1 : .5) - lamp.k) * lk; // 道具の先の明かり
};

// 見え方
const fit = () => { S = Math.min(W / 384, (H - 112 * U) / 600); OX = W / 2; OY = (H - 104 * U) * .5 + 8; };
const at3 = (x: number, y: number, z: number) => { const s = F / Math.max(70, F + z - cam.z), u = x - cam.x, v = y - cam.y; return { x: OX + Z * (u * s + eye.x * (1 - s)), y: OY + Z * (v * s + eye.y * (1 - s)), s: Z * s }; };
const back = (sx: number, sy: number, z: number): [number, number] => { const s = F / Math.max(70, F + z - cam.z); return [((sx - OX) / Z - eye.x * (1 - s)) / s + cam.x, ((sy - OY) / Z - eye.y * (1 - s)) / s + cam.y]; };
const layer = (z: number, f: () => void) => { const o = at3(0, 0, z); g.save(); g.translate(o.x, o.y); g.scale(o.s, o.s); f(); g.restore(); };
const ringAt = (z: number, k = 1, n = 40) => { const [ax, ay] = axis(z); return Array.from({ length: n }, (_, i) => { const a = i * TAU / n, r = wall(a, z) * k; return at3(ax + Math.cos(a) * r, ay + Math.sin(a) * r, z); }); };
// 耳は大きく丸い形を数枚だけ重ねる。線や毛は足さない
const earPath = () => { g.beginPath(); g.moveTo(120, -120); g.bezierCurveTo(172, -232, 108, -332, -22, -332); g.bezierCurveTo(-142, -332, -216, -240, -210, -120); g.bezierCurveTo(-205, -18, -170, 58, -146, 128); g.bezierCurveTo(-124, 192, -132, 246, -88, 282); g.bezierCurveTo(-32, 324, 46, 290, 66, 228); g.bezierCurveTo(80, 184, 92, 150, 122, 118); g.closePath(); };
const drawEar = () => { // 右の耳を真上から。上が頭のてっぺん、右がほほ
  const hot = clamp(sore * .6 + clench * .35, 0, 1), skin = (c: string) => mix(c, '#ff9a92', hot * .5);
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
// 光。目の近くは明るく、少し先から暗くなる。道具の先の明かりは近くの壁だけを照らす
const fall = (d: number) => d <= 0 ? 1 : Math.exp(-((d / lerp(150, 235, bright)) ** 1.6)), DIM = .07;
const daylight = (z: number, facing: number) => DIM + bright * .12 + fall(z - cam.z) * (.5 + .7 * facing);
const lampAt = (x: number, y: number, z: number, nx: number, ny: number, nz: number) => { const dx = lamp.x - x, dy = lamp.y - y, dz = lamp.z - z, d2 = dx * dx + dy * dy + dz * dz + 260; return lamp.k * Math.max(0, .25 + .75 * (dx * nx + dy * ny + dz * nz) / Math.sqrt(d2)) * 1.25 / (1 + d2 / 4600); };
let odd = false, last: { nx: number; ny: number; x0: number; y0: number; w: number; h: number } | null = null; // 重いときは、壁を1コマおきに塗る
const PX = 230, LAY = 30, pad = document.createElement('canvas'); pad.width = pad.height = PX; const pg = pad.getContext('2d')!, img = pg.createImageData(PX, PX);
const SHADE = [66, 45, 51], WALL = [244, 184, 157], INNER = [226, 154, 134], WARM = [255, 233, 206], HOT = [255, 132, 126];
const F10 = 14, tab = new Float64Array((LAY + 1) * F10); // 深さごとの [中心x, 中心y, 半径（画面）, 軸x, 軸y, 半径, 目からの深さ, 曲がりx, 曲がりy, 広がり, ふちの丸み, 明るさ, 手前のふちの陰, 奥の色]
const paintWall = (x0: number, y0: number, w: number, h: number) => { // 穴の壁を小さい絵に1点ずつ塗り、引きのばす。壁の深さと向きから明るさを決めるので、筒に見える
  odd = !odd; g.imageSmoothingEnabled = true; if (lag > 24 && odd && last) { g.drawImage(pad, 0, 0, last.nx, last.ny, last.x0, last.y0, last.w, last.h); return; }
  const { sqrt, sin } = Math, cz = cam.z, dusk = 1 - bright * .45, wavy = .055 * (1 - bright), st = Math.max(sqrt(w * h / 12500), w / PX, h / PX), nx = Math.min(PX, Math.ceil(w / st)), ny = Math.min(PX, Math.ceil(h / st)), D = img.data, hot = Math.min(1, sore * .5 + pain * .25) * .5, base = DIM + bright * .12, lx = lamp.x, ly = lamp.y, lz = lamp.z - cam.z, lk = lamp.k * 1.25, [s0, s1, s2] = SHADE, [h0, h1, h2] = HOT, t = tab, W3 = F10 * LAY; last = { nx, ny, x0, y0, w: nx * st, h: ny * st };
  const zn = Math.max(0, cam.z - 300), zf = Math.min(END, cam.z + SEE + 60), mouth = 1 - smooth(0, 200, cam.z);
  for (let i = 0; i <= LAY; i++) { const z = zn + (zf - zn) * (i / LAY) ** 1.35, [ax, ay] = axis(z), q = at3(ax, ay, z), r = radius(z), z0 = Math.max(0, z - 30), [bx, by] = axis(z0 + 60), [cx, cy] = axis(z0), d = z - cam.z; t.set([q.x, q.y, r * q.s, ax, ay, r, d, (bx - cx) / 60, (by - cy) / 60, (radius(Math.min(END, z0 + 60)) - radius(z0)) / 60, (1 - smooth(0, 34, z)) * .9, fall(d), mouth * .4 * smooth(4, 60, z) * (1 - smooth(70, 230, z)), smooth(0, 260, d)], i * F10); }
  const dist = (o: number, x: number, y: number) => { const a = x - t[o], b = y - t[o + 1]; return a * a + b * b - t[o + 2] * t[o + 2]; }, rim = zn > 0 ? 1e9 : t[2] * 1.05; let a = 0;
  for (let j = 0; j < ny; j++) { const y = y0 + (j + .5) * st; let o = j * PX * 4; for (let i = 0; i < nx; i++, o += 4) {
    const x = x0 + (i + .5) * st, ex = x - t[0], ey = y - t[1]; if (ex * ex + ey * ey > rim * rim) { D[o + 3] = 0; continue; }
    while (a < W3 && dist(a, x, y) < 0) a += F10; while (a > 0 && dist(a, x, y) >= 0) a -= F10; // 隣の点の深さから探し始める
    let A = a, B = a + F10, k = 1, floor = 0; if (a >= W3) { A = W3 - F10; B = W3; const u = x - t[B], v = y - t[B + 1]; floor = 1 - sqrt(u * u + v * v) / t[B + 2]; } else { const u = x - t[A], v = y - t[A + 1], e = x - t[B], f = y - t[B + 1], p = sqrt(u * u + v * v) - t[A + 2], q = sqrt(e * e + f * f) - t[B + 2]; k = p / (p - q); if (!(k > 0)) k = 0; else if (k > 1) k = 1; }
    const at = (n: number) => t[A + n] + (t[B + n] - t[A + n]) * k; let u = x - at(0), v = y - at(1); const r = sqrt(u * u + v * v) || 1; u /= r; v /= r; const z = at(6), w = at(5);
    let nz = (at(7) * u + at(8) * v + at(9)) * 2.6 - at(10); if (nz > .5) nz = .5; else if (nz < -.95) nz = -.95; const facing = u * .46 + v * .6 - nz * .6; let un = (-u * .62 - v * .78 - .1) / .85; un = un < 0 ? 0 : un > 1 ? 1 : un * un * (3 - 2 * un);
    const dx = lx - at(3) - u * w, dy = ly - at(4) - v * w, dz = lz - z, d2 = dx * dx + dy * dy + dz * dz + 260, ln = .25 + .75 * (dz * nz - dx * u - dy * v) / sqrt(d2), l = (base + at(11) * (.5 + .7 * facing)) * (1 - floor * .5) * (1 - un * at(12) * dusk) * (1 + wavy * sin((z + cz) * .066 + u * 1.9 + v * 1.2)) + (ln > 0 ? lk * ln / (1 + d2 / 4600) : 0);
    const c = l < 0 ? 0 : l > 1 ? 1 : l, h = l > .82 ? Math.min(.75, (l - .82) * .9) : 0, m = at(13), g2 = hot * (z > 400 ? .1 : 1 - z / 460) * (.35 + .65 * c);
    let q = s0 + (WALL[0] + (INNER[0] - WALL[0]) * m - s0) * c; q += (WARM[0] - q) * h; D[o] = q + (h0 - q) * g2; q = s1 + (WALL[1] + (INNER[1] - WALL[1]) * m - s1) * c; q += (WARM[1] - q) * h; D[o + 1] = q + (h1 - q) * g2; q = s2 + (WALL[2] + (INNER[2] - WALL[2]) * m - s2) * c; q += (WARM[2] - q) * h; D[o + 2] = q + (h2 - q) * g2; D[o + 3] = 255;
  } }
  pg.putImageData(img, 0, 0, 0, 0, nx, ny); g.drawImage(pad, 0, 0, nx, ny, x0, y0, nx * st, ny * st);
};
const drawHole = () => {
  const hot = clamp(sore * .5 + pain * .25, 0, 1), m = turn ? .3 : .02, X0 = -W * m, Y0 = -H * m, X1 = W * (1 + m), Y1 = H * (1 + m); g.save();
  if (cam.z < 300) {
    const a = at3(0, 0, 0), R0 = radius(0) * a.s * 1.06, rim = ringAt(0), lip = g.createLinearGradient(a.x - R0 * .7, a.y - R0 * .7, a.x + R0 * .7, a.y + R0 * .7); lip.addColorStop(0, mix('#eeb096', '#ff9a92', hot * .5)); lip.addColorStop(.5, mix('#ffd3bc', '#ff9a92', hot * .5)); lip.addColorStop(1, mix('#fff0e2', '#ff9a92', hot * .5)); loopPath(rim); g.lineJoin = 'round'; stroke(17 * a.s, lip); // ふちの厚み。左上は陰、右下は光を受ける
    loopPath(rim); g.clip(); const x0 = Math.max(X0, a.x - R0 * 1.03), y0 = Math.max(Y0, a.y - R0 * 1.03); paintWall(x0, y0, Math.min(X1, a.x + R0 * 1.03) - x0, Math.min(Y1, a.y + R0 * 1.03) - y0);
  } else paintWall(X0, Y0, X1 - X0, Y1 - Y0);
  const blush = (a: number, z: number, al: number, r: number) => { const o = at3(...spot(a, z)), rr = r * o.s, gr = g.createRadialGradient(o.x, o.y, 3, o.x, o.y, rr); gr.addColorStop(0, `rgba(255,96,100,${al})`); gr.addColorStop(.5, `rgba(255,112,112,${al * .5})`); gr.addColorStop(1, 'rgba(255,112,112,0)'); g.fillStyle = gr; g.fillRect(o.x - rr, o.y - rr, rr * 2, rr * 2); };
  for (const k of reds) if (Math.abs(k.z - cam.z) < 260) blush(k.a, k.z, k.k * .85, 100); if (pain > .02 && tool === 1) blush(at, cam.z + 40, clamp(pain * 1.1, 0, 1), 40 + pain * 64); g.restore();
  if (bright > .5 && !cam.z) { const q = at3(...axis(260), 260), R0 = radius(260) * q.s; for (const [a, d, r, t] of [[4.1, 1.1, 9, 0], [.6, 1.25, 7, .4], [2.3, 1.05, 6, .75]]) { const k = (bright - .5) * 2 * (.45 + .55 * Math.abs(Math.sin(clock * 1.7 + t * 5))), x = q.x + Math.cos(a) * d * R0, y = q.y + Math.sin(a) * d * R0, n = r * k * Z * 1.5; g.beginPath(); g.moveTo(x, y - n); g.quadraticCurveTo(x, y, x + n, y); g.quadraticCurveTo(x, y, x, y + n); g.quadraticCurveTo(x, y, x - n, y); g.quadraticCurveTo(x, y, x, y - n); g.fillStyle = '#fff6e2'; g.fill(); } } // きれいになった印
};

const DUSK = '#8a5c4a', NIGHT = '#4b343b'; let fog = 0; // fog: 暗がりにとけこむ量
const HUE: Record<string, string[]> = { flake: ['#f8df9f', '#eec574', '#c98f45'], a: ['#eec06c', '#d99a42', '#a9702f'], b: ['#f6d592', '#e3b25e', '#b37f36'], c: ['#e8b264', '#d08a3c', '#9e6228'], e: ['#fbe6b0', '#ecca7c', '#bd9145'], mix: ['#fbe9bd', '#ecd096', '#b98f4e'] }; // 明るい面、地、厚み。大物は断面と同じ色
const hueOf = (i: Item) => HUE[i.kind === 'flake' ? 'flake' : PLUGS[i.plug].mat ? 'mix' : PLUGS[i.plug].tone];
const outline = (i: Item, r: number) => { const small = i.kind === 'flake', n = small ? i.r > 16 ? 8 : 6 : 9, P = small ? null : PLUGS[i.plug], amp = small ? .2 : .05 + .06 * (P!.rough ?? 1), long = small ? 1 + .16 * i.lump[8] : 1.04 + .07 * i.lump[8]; return Array.from({ length: n }, (_, k) => { const a = k * TAU / n + (small ? i.spin : i.lump[7] * .4) + i.lump[(k * 2) % 7] * .16, q = r * 1.06 * (1 + amp * i.lump[k % 9]); return { x: Math.cos(a) * q * long, y: Math.sin(a) * q / (small ? long : 1) }; }); }; // 角のある薄いかけら
const shell = (pts: Pt[], r: number, c: string) => { g.fillStyle = c; poly(pts); g.lineJoin = 'round'; g.fill(); stroke(r * .3, c); };
const toned = (c: string, k: number) => mix(k < 0 ? mix(c, '#fff3d0', -k * 2.4) : mix(c, DUSK, k), NIGHT, fog);
const shine = (x: number, y: number, z: number, a: number) => { const c = Math.cos(a), s = Math.sin(a); return clamp(.6 - .72 * (daylight(z, c * .5 + s * .62 + .3) + .1 + lampAt(x, y, z, -c, -s, -.55) * 1.15), -.12, .6); }; // その場所の耳垢の暗さ。明かりの近くは明るい
const sprite = (i: Item, r: number, dark = 0, bend: number[] | null = null) => { // かけらや、大物の頭を1つ
  const wet = i.wet, [hi, mid, lo] = hueOf(i).map((c, k) => toned(mix(c, ['#f0b04e', '#d58c30', '#a8651f'][k], wet * .7), dark)), big = i.kind === 'big', thick = r * (big ? .16 : .2), P = outline(i, r).map(p => { if (!bend) return p; const k = p.x > 0 ? 0 : 1, l = bend[k] * smooth(.1, 1, Math.abs(p.x) / r), t = 1 + .08 * p.y / r; return { x: p.x * t * (1 - l * .1), y: p.y - l * r * .24 }; }); g.lineJoin = g.lineCap = 'round';
  shell(P.map(p => ({ x: p.x, y: p.y + thick })), r, lo); shell(P, r, mid); g.save(); poly(P.map(p => ({ x: p.x * 1.12, y: p.y * 1.12 }))); g.clip();
  if (big && PLUGS[i.plug].mat) { g.beginPath(); g.moveTo(-r * .02, -r * 1.4); g.quadraticCurveTo(-r * .5, -r * .1, r * .1, r * 1.5); g.lineTo(-r * 1.6, r * 1.5); g.lineTo(-r * 1.6, -r * 1.4); g.fillStyle = toned('#e39a35', dark); g.globalAlpha = .55; g.fill(); g.globalAlpha = 1; } // ねばる所が、奥から透けて見える側
  shell(P.map(p => ({ x: p.x * .8 - r * .08, y: p.y * .8 - r * .1 })), r, big && PLUGS[i.plug].mat ? mix(hi, mid, .3) : hi);
  g.beginPath(); g.moveTo(-r * .55, r * .2); g.quadraticCurveTo(-r * .05, -r * .12, r * .5, r * .06); g.globalAlpha = .55; stroke(r * (big ? .06 : .1), mid); if (big) { g.beginPath(); g.moveTo(-r * .2, r * .52); g.quadraticCurveTo(r * .2, r * .34, r * .62, r * .46); stroke(r * .05, mid); } g.globalAlpha = 1;
  if (big && PLUGS[i.plug].roll) { g.beginPath(); for (let q = 0; q <= 30; q++) { const h = q / 30, a = i.spin + h * 11, d = r * lerp(.86, .1, h); q ? g.lineTo(Math.cos(a) * d, Math.sin(a) * d) : g.moveTo(Math.cos(a) * d, Math.sin(a) * d); } stroke(r * .06, lo); } // 巻いたものは、上からも巻きが見える
  if (wet > .3) { g.globalAlpha = wet * .8; g.beginPath(); g.arc(-r * .1, -r * .05, r * .62, 3.5, 4.5); stroke(r * .15, toned('#fff6dc', Math.max(0, dark))); g.globalAlpha = 1; } g.restore();
};
const trunk = (i: Big, dark: number) => { // 大物の、奥へ続く所。穴の暗さにとけこませる
  const n = 8, L: Pt[] = [], R: Pt[] = [], pts = Array.from({ length: n + 1 }, (_, k) => { const s = k / n * i.len, z = Math.min(depthOf(i) + s, END - 10), o = at3(...spot(i.a, z, Math.min(radius(z) - 3, i.r + 6 + 14 * k / n))); return { ...o, w: i.r * o.s * (.95 - .5 * (k / n) ** 1.6) * (1 + .05 * i.lump[(k * 4) % 9]) }; });
  pts.forEach((p, k) => { const a = pts[Math.max(0, k - 1)], b = pts[Math.min(n, k + 1)], m = Math.hypot(b.x - a.x, b.y - a.y) || 1, u = -(b.y - a.y) / m, v = (b.x - a.x) / m; L.push({ x: p.x + u * p.w, y: p.y + v * p.w }); R.push({ x: p.x - u * p.w, y: p.y - v * p.w }); });
  const q = g.createLinearGradient(pts[0].x, pts[0].y, pts[n].x + .01, pts[n].y), c = toned(hueOf(i)[1], dark); for (const [t, k] of [[0, .3], [.45, .72], [1, .95]]) q.addColorStop(t, mix(c, NIGHT, k)); poly([...L, ...R.reverse()]); g.fillStyle = q; g.fill();
};
const drawItem = (i: Item) => {
  const q = seen(i), z = depthOf(i), d = z - cam.z, [ax, ay] = axis(z), c = at3(ax, ay, z), big = i.kind === 'big', rot = Math.atan2(q.y - c.y, q.x - c.x) - TAU / 4, p = place(i), dark = shine(...p, i.a), flat = lerp(big ? .95 : .66, 1, i.lift * .6), gone = smooth(T.light + 150, T.light + 250, d); if (gone >= 1 || d < -240) return; fog = lerp(.8 * smooth(T.light - 60, T.light + 60, d), 1, gone);
  const dx = p[0] - lamp.x, dy = p[1] - lamp.y, far = i.lift * .3; g.save(); // 壁に落ちる影。明かりと反対の側へのびる
  if (big) g.translate(q.x, q.y + q.r * .06); else { const side = clamp((-Math.sin(i.a) * dx + Math.cos(i.a) * dy) / 90, -1, 1) * lamp.k, w = at3(...spot(i.a + side * i.r * (.25 + far) / 100, z + i.r * (.9 + far * 2), 1)); g.translate(w.x, w.y); g.rotate(rot); g.scale(1, .72); }
  for (const [k, al] of big ? [[1.1, .18], [1.2, .12]] : [[1.16, .13], [.98, .17]]) { g.beginPath(); g.arc(0, 0, q.r * k, 0, TAU); g.fillStyle = `rgba(58,28,34,${al * (1 - far * .35) * (1 - fog)})`; g.fill(); } g.restore();
  if (big) trunk(i, dark);
  g.save(); g.translate(q.x, q.y); g.rotate(rot + i.wob * .05 * (calm ? 0 : 1)); g.scale(1, flat); sprite(i, q.r, dark, big ? [1 - i.hp[0], 1 - i.hp[1]].map(f => f * .7) : null); g.restore();
  if (fog > .05) { // 暗がりでは、ふちとつやだけが先に見える
    const al = Math.min(1, fog * 1.4) * (1 - gone), tw = calm ? .8 : .72 + .28 * Math.sin(clock * 2.1 + i.id), rim = g.createLinearGradient(-q.r, -q.r, q.r * .7, q.r * .7); rim.addColorStop(0, `rgba(240,188,128,${al * .75})`); rim.addColorStop(1, 'rgba(240,188,128,0)'); g.save(); g.translate(q.x, q.y); g.save(); g.rotate(rot); g.scale(1, flat); poly(outline(i, q.r * 1.1)); g.restore(); g.lineCap = g.lineJoin = 'round'; stroke(Math.max(1.6, q.r * .06), rim); g.beginPath(); g.moveTo(-q.r * .56, -q.r * .2); g.quadraticCurveTo(-q.r * .46, -q.r * .5, -q.r * .12, -q.r * .58); stroke(Math.max(2.2, q.r * .11), `rgba(255,232,186,${al * .8 * tw})`); g.restore();
  } fog = 0;
};
const drawHeld = () => held().forEach((i, k, l) => { const s = Z * 1.16 * (.8 + .2 * (i.pop ?? 1)), a = l.length > 1 ? k * TAU / l.length - 1 : 0, d = l.length > 1 ? 9 * S : 0, x = tip.sx + Math.cos(a) * d, y = tip.sy + Math.sin(a) * d - 5 * S; g.beginPath(); g.arc(x + 7 * S, y + 13 * S, i.r * s, 0, TAU); g.fillStyle = 'rgba(70,40,48,.18)'; g.fill(); g.save(); g.translate(x, y); g.rotate(Math.sin(clock * 5 + k) * .06); sprite(i, i.r * s); g.restore(); });

const taper = (x0: number, y0: number, r0: number, x1: number, y1: number, x2: number, y2: number, r2: number, c: string) => { const L: Pt[] = [], R: Pt[] = []; for (let i = 0; i <= 14; i++) { const t = i / 14, u = 1 - t, x = u * u * x0 + 2 * u * t * x1 + t * t * x2, y = u * u * y0 + 2 * u * t * y1 + t * t * y2, dx = 2 * u * (x1 - x0) + 2 * t * (x2 - x1), dy = 2 * u * (y1 - y0) + 2 * t * (y2 - y1), m = Math.hypot(dx, dy) || 1, r = lerp(r0, r2, t * t * .5 + t * .5); L.push({ x: x - dy / m * r, y: y + dx / m * r }); R.push({ x: x + dy / m * r, y: y - dx / m * r }); } poly([...L, ...R.reverse()]); g.fillStyle = c; g.fill(); };
const drawTool = () => { // 柄は手元（右下）へ向かって太くなる。先は奥へ入るほど小さい
  if (phase === 'end') return; const x = tip.sx, y = tip.sy, s = Z * F / (F + tip.z - cam.z), ex = x + W * .16 + 40, ey = H + 80, up = tip.z - cam.z < -20; g.lineCap = 'round'; g.lineJoin = 'round';
  if (tool === 1) {
    const r = 5.2 * s, mx = x + 8, my = y + 70 * U; if (up) taper(x + 9 * S, y + 15 * S, r * .8, mx + 22, my + 24, ex + 40, ey, 12 * U, 'rgba(70,40,48,.14)');
    taper(x, y, r * .7 + 1.6, mx, my, ex, ey, 14 * U, '#8a5a2a'); taper(x, y, r * .7, mx, my, ex, ey, 12 * U, '#ecc680'); taper(x - 1, y - 1, r * .22, mx - 2, my, ex - 5 * U, ey, 4 * U, '#fcebc6');
    g.save(); g.translate(x, y); g.beginPath(); g.ellipse(0, 0, r * 1.75, r * 1.2, 0, 0, TAU); g.fillStyle = '#f5d596'; g.fill(); stroke(2, '#8a5a2a'); g.beginPath(); g.ellipse(0, r * .1, r * 1.1, r * .62, 0, 0, TAU); g.fillStyle = '#cf9f55'; g.fill(); g.restore();
  } else if (tool === 0) {
    const mx = x + 10, my = y + 60; taper(x, y, 4 * Z, mx, my, ex, ey, 27 * U, 'rgba(8,50,64,.4)'); taper(x, y, 2.6 * Z, mx, my, ex, ey, 24 * U, 'rgba(215,244,250,.75)'); taper(x + 6, y + 22, 3, mx + 2, my + 14, ex, ey, 17 * U, 'rgba(76,190,224,.85)'); taper(x - 2, y + 8, 1, mx - 8, my, ex - 14 * U, ey, 3 * U, 'rgba(255,255,255,.75)');
    g.beginPath(); g.arc(x, y, 6 * Z, 0, TAU); g.fillStyle = '#d6f3f8'; g.fill(); stroke(2, '#2b7f95'); if (tip.on && tank > 0) { g.beginPath(); g.arc(x, y, (2 + 4 * (1 - (tip.dt ?? 0) / .2)) * Z, 0, TAU); g.fillStyle = '#7fdcf5'; g.fill(); }
  } else {
    const r = 12 * (up ? Z : s * 1.1), mx = x + 12, my = y + 62 * U; taper(x, y, r * .5 + 2, mx, my, ex, ey, 23 * U, '#1c5a60'); taper(x, y, r * .5, mx, my, ex, ey, 20 * U, '#3fbdb6'); taper(x - 2, y, 1.4, mx - 6, my, ex - 9 * U, ey, 4 * U, '#b4f2ea');
    g.beginPath(); g.arc(x, y, r, 0, TAU); g.fillStyle = '#ff9468'; stroke(3, '#1c5a60'); g.fill(); g.beginPath(); g.arc(x, y, r * .55, 0, TAU); g.fillStyle = '#e97a50'; g.fill(); taper(x, y, r * .42, mx, my, ex, ey, 20 * U, '#3fbdb6');
    if (tip.on) for (let i = 0; i < 3; i++) { const u = (clock * 1.8 + i / 3) % 1; g.beginPath(); g.arc(x, y, r + (1 - u) * 22 * S, 0, TAU); stroke(2, `rgba(214,255,248,${u * .7})`); }
  }
};
const drawGuide = () => { // さわる所を、1つだけ見せる
  if (phase !== 'play' || tip.on || walk || turn) return; const f = tool === 1 && !touched ? reachable().find(i => i.kind === 'flake') : null, b = blocked() ? next() : null; g.lineCap = 'round';
  if (f) { const q = seen(f), a = Math.atan2(q.y - OY, q.x - OX), t = (clock * .55) % 1, d = 74 * S * smooth(.15, .8, t), x = q.x + Math.cos(a) * d, y = q.y + Math.sin(a) * d, al = Math.sin(Math.min(1, t * 1.15) * Math.PI); g.beginPath(); g.moveTo(q.x, q.y); g.lineTo(x, y); stroke(4 * S, `rgba(255,252,236,${al * .7})`); g.beginPath(); g.arc(x, y, 13 * S, 0, TAU); g.fillStyle = `rgba(255,252,236,${al * .35})`; g.fill(); stroke(4 * S, `rgba(255,252,236,${al})`); }
  else if (b) { // 大物が道をふさいでいるときは、指でふれる絵を出す
    const q = seen(b), t = calm ? .5 : (clock * .75) % 1, press = smooth(.15, .4, t) * (1 - smooth(.6, .85, t)), k = clamp((t - .35) / .5, 0, 1); g.beginPath(); g.arc(q.x, q.y, (8 + k * 34) * S, 0, TAU); stroke(5 * (1 - k) * S, `rgba(255,252,236,${1 - k})`);
    g.save(); g.translate(q.x + (1 - press) * 10 * S, q.y + (1 - press) * 14 * S); g.rotate(-.42); g.scale(S, S); g.lineJoin = 'round'; const hand = () => { g.beginPath(); g.moveTo(-9, 9); g.arc(0, 9, 9, Math.PI, 0); g.lineTo(9, 34); g.quadraticCurveTo(30, 34, 31, 50); g.lineTo(28, 78); g.lineTo(-10, 78); g.quadraticCurveTo(-26, 60, -27, 46); g.quadraticCurveTo(-22, 38, -9, 48); g.closePath(); }; hand(); stroke(6, 'rgba(88,48,46,.85)'); g.fillStyle = '#fffaf0'; g.fill(); g.restore();
  }
};
const drawFx = () => {
  for (const b of bits) { if (b.z < cam.z - 300) continue; const q = at3(b.x, b.y, b.z), r = b.r * q.s; g.beginPath(); g.arc(q.x, q.y, r, 0, TAU); g.globalAlpha = clamp((2.4 - b.t) * 1.2, 0, 1) * (1 - smooth(180, 380, b.z - cam.z)); g.fillStyle = mix(b.k > .5 ? '#f3d592' : '#dcaa58', DUSK, clamp((b.z - cam.z - 60) / 420, 0, .6)); g.fill(); g.globalAlpha = 1; }
  for (const d of drops) { const s = Z * F / (F + d.z - cam.z), r = 7 * s; g.beginPath(); g.arc(d.sx, d.sy, r, 0, TAU); g.fillStyle = '#8ee3fa'; g.fill(); g.beginPath(); g.arc(d.sx - r * .3, d.sy - r * .3, r * .3, 0, TAU); g.fillStyle = '#fff'; g.fill(); }
  for (const s of sparks) { const q = at3(s.x, s.y, s.z), r = s.r * (1 - s.t / s.d) * 1.6 * q.s, x = q.x, y = q.y; g.beginPath(); g.moveTo(x, y - r); g.quadraticCurveTo(x, y, x + r, y); g.quadraticCurveTo(x, y, x, y + r); g.quadraticCurveTo(x, y, x - r, y); g.quadraticCurveTo(x, y, x, y - r); g.fillStyle = s.c; g.fill(); }
  for (const r of rings) { if (r.t < 0) continue; const q = at3(r.x, r.y, r.z), k = r.t / r.d; g.beginPath(); g.arc(q.x, q.y, r.r * (1 - (1 - k) ** 3) * q.s, 0, TAU); stroke(Math.min(12, r.r * .16) * (1 - k), `rgba(${r.c ?? '255,243,207'},${(1 - k) * .8})`); }
  if (glow > .02) { const r = 230 * Z, q = g.createRadialGradient(OX, OY, 20, OX, OY, r); q.addColorStop(0, `rgba(255,236,190,${glow * .4})`); q.addColorStop(1, 'rgba(255,236,190,0)'); g.fillStyle = q; g.fillRect(OX - r, OY - r, r * 2, r * 2); }
  if (clenchT < .75) { const k = Math.min(1, clenchT / .1), a = 1 - smooth(.5, .75, clenchT), sd = Math.cos(at) < 0 ? 1 : -1; g.save(); g.globalAlpha = a; g.translate(OX + sd * 90 * S, OY - 196 * S - clenchT * 14); g.rotate(sd * .14); g.scale(.6 + k * .45, .6 + k * .45); g.font = `400 ${34 * U}px ${BIG}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round'; g.lineWidth = 9; g.strokeStyle = '#a8404c'; g.strokeText('ビクッ', 0, 0); g.fillStyle = '#fff3df'; g.fillText('ビクッ', 0, 0); g.restore(); }
  if (veil > .01) { g.fillStyle = `rgba(255,238,214,${veil})`; g.fillRect(-W, -H, W * 3, H * 3); }
};
const draw = (quiet = false) => {
  Z = S * zoom; const up = phase === 'end' ? smooth(.9, 1.6, endT) * H * .2 : 0, q = calm ? 0 : shake; g.save(); g.translate((Math.random() - .5) * q, (Math.random() - .5) * q - up);
  const b = next(), hide = b ? b.z + 30 : 1e9; if (cam.z < 300) drawEar(); drawHole(); for (const i of rest().filter(i => i.z < hide).sort((a, b) => depthOf(b) - depthOf(a))) drawItem(i); if (!quiet) { drawGuide(); drawTool(); drawHeld(); drawFx(); } g.restore();
};
let acc = 0;
return {
  reset, fit, draw, seen, sprite, rest, held, bigs, next, limit, near, reachable, ahead, behind, blocked, END,
  run(dt: number) { acc += dt; while (acc >= 1 / 120) { acc -= 1 / 120; Z = S * zoom; step(1 / 120); if (turn && !turn.t) { acc = 0; break; } } },
  aim(x: number, y: number) { tip.tx = x; tip.ty = y; },
  press() { tip.on = true; tip.dt = 0; fv = 0; fresh = .1; dwellT = 0; tip.sx = tip.lx = tip.tx; tip.sy = tip.ly = tip.ty; }, up: 62,
  lift() { if (walk || idle > .6) { tip.tx = tip.sx; tip.ty = tip.sy; } tip.on = false; on = null; for (const i of held()) if (outside()) deliver(i, tip.sx, tip.sy); }, swap() { this.lift(); for (const i of held()) sink(i, 0); }, // 耳かきに乗ったものは、指を離しても落ちない
  go(way: number) { if (phase === 'play' && !turn && !walk) { walked = true; depart(way > 0 ? ahead() : behind() ?? Math.max(0, cam.z - 220)); } }, // 「奥へ」「手前へ」
  update(i: Big, gone: boolean) { const s = side.state(i); i.hp = s.hp; i.z = i.z0 = PLUGS[i.plug].z + Math.min(60, (s.top - PLUGS[i.plug].top) * DEEP); i.len = s.len * DEEP; if (gone) { i.where = 'gone'; tank = rule().tank; glow = 1; peekT = .45; const p = place(i); ring(...p, 90, .5); spark(...p, 10, 160); } }, // 断面で進んだぶんを、上からの絵に映す
  get walking() { return walk; }, get peeking() { return peekT > 0; }, get cam() { return cam; }, get tip() { return tip; }, get items() { return items; }, get zoom() { return zoom; }, get S() { return S; }, get O() { return [OX, OY]; }, get rim() { return rimR(); }, get fv() { return fv; }, get pain() { return pain; }, get lamp() { return lamp; }, at3, axis, wall, radius, outside, wallAt, T,
};
})();

// ── 切り替わり: 大物を同じ所に置いたまま、耳がくるっと回って断面になる ──────────
const layer2 = document.createElement('canvas'), g2 = layer2.getContext('2d')!;
const enter = (i: Big) => { side.open(i, () => { leave(i, true); }); snd.loop('scrape', 0); snd.loop('suck', 0); snd.turn(false); buzz(10); if (finger) finger.dead = true; above.lift(); turn = { i, dir: 1, t: 0, d: calm ? .001 : TURN.into, from: { ...above.seen(i) } }; say(''); };
const leave = (i: Big, gone: boolean) => { side.keep(i); const to = side.anchor(i); if (finger) finger.dead = true; const from = { ...above.seen(i) }; above.update(i, gone); snd.loop('scrape', 0); snd.loop('suck', 0); snd.loop('slide', 0); snd.turn(true); mode = 'above'; turn = { i, dir: -1, t: 0, d: calm ? .001 : TURN.back, wait: gone && !calm ? .22 : 0, gone, to, from: gone ? from : { ...above.seen(i) } }; };
const drawTurn = () => {
  const k = turn!.dir > 0 ? turn!.t : 1 - turn!.t, e = k * k * (3 - 2 * k), a = turn!.from, b = turn!.to ?? side.anchor(turn!.i), size = b.r / a.r, roll = clamp(wrap(-TAU / 4 - turn!.i.a), -.95, .95), x = lerp(a.x, b.x, e), y = lerp(a.y, b.y, e), show = smooth(.36, .64, k);
  g.save(); g.translate(x, y); g.scale(lerp(1, size, e), lerp(1, size * 1.9, e)); g.rotate(roll * e); g.translate(-a.x, -a.y); if (show < 1) above.draw(true); g.restore(); if (show <= 0) return;
  if (layer2.width !== Math.ceil(W) || layer2.height !== Math.ceil(H)) { layer2.width = Math.ceil(W); layer2.height = Math.ceil(H); } g = g2; g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, W, H); g.translate(x, y); g.rotate(roll * (e - 1)); g.scale(lerp(1 / size, 1, e), lerp(.4 / size, 1, e)); g.translate(-b.x, -b.y); side.draw(true);
  g = screen; g.save(); g.globalAlpha = show; g.drawImage(layer2, 0, 0); g.restore();
};

// ── 画面の部品 ─────────────────────────────────────────
const LONG = .62; // 大物を並べるときの縮め方
const span = (i: Got) => i.kind === 'big' ? i.len * LONG + 6 : i.r * 2.3, tall = (i: Got) => i.kind === 'big' ? i.r * 2.2 * LONG : i.r * 2.3;
const piece = (i: Got, k: number) => { if (i.kind === 'big') { g.save(); g.scale(k * LONG, k * LONG); side.drawLaid(i); g.restore(); } else above.sprite(i, i.r * k); }; // 取れたもの1つを、まん中を原点にして描く。大物は横に寝かせる
let ui: Button[] = [];
const HELP = { above: ['小さいものをぬらす。「奥へ」で先へ進む', '小さいものは外へ出す。「奥へ」で先へ進む', '小さいものを吸う。「奥へ」で先へ進む'], side: ['押しているあいだ垂れる。隙間があるほど奥へ届く', '壁との境目をやさしくこする。こげ茶の粒は頑固', '頭にくっつけて、そのまま上へ引き抜く'], bent: ['垂らした側を伝い、最初の皮でしみる。残りは少ない', 'こすった側に隙間ができる。両側だと細くなる', '左右にずらすと、隙間のある側へ塊が寄る'] }, NAMES = ['液', '耳かき', '吸引'];
const sheet = () => ({ x: 12, y: 54, s: 92 * U }); // ティッシュの場所
const small = (i: Got) => i.kind === 'big' ? .17 : Math.min(8, i.r * .42) / i.r; // ティッシュの上での縮め方
const slot = (i: Got) => { const { x, y, s } = sheet(), n = i.slot!; if (i.kind !== 'big') return { x: x + s * (.13 + (n % 5) * .185) + ((n * 7) % 3 - 1) * 1.5, y: y + s * (.13 + Math.floor(n % 15 / 5) * .15) + ((n * 5) % 3 - 1) * 1.5 };
  let at = 0, row = 0; for (const b of [...tray, ...fly.map(f => f.i)].filter(b => b.kind === 'big').sort((a, b) => a.slot! - b.slot!)) { const w = span(b) * small(b) * U + 3; if (at && at + w > s - 6) { at = 0; row++; } if (b === i) return { x: x + 4 + at + w / 2, y: y + s * (.52 + row % 3 * .17) }; at += w; } return { x: x + s / 2, y: y + s / 2 }; }; // 大物は下の段に、長さに合わせて寝かせる
const SHOW = 1 / 720; // 見せるときの縮め方。いつも同じ縮め方にして、大きいものは大きく見せる
const showAt = () => { const w = Math.min(W - 24, 470 * U), h = 240 * U; return { x: (W - w) / 2, y: Math.max(168 * U, (H - 104 * U) * .46 - h / 2), w, h, k: (w - 26 * U) * SHOW / LONG }; };
const drawShow = () => { // ティッシュの上に、同じ縮め方で置く。下の目もりは1cmごと
  const { x, y, w, h, k } = showAt(), { i, t, d } = show!, on = calm ? 1 : smooth(0, .16, t), off = smooth(d - .16, d, t), a = on * (1 - off), cx = W / 2, my = y + h * .5 - 12 * U, mm = Math.round(i.mm * (calm ? 1 : smooth(.16, .62, t))), L = i.len * k * LONG; if (a <= 0) return;
  g.save(); g.globalAlpha = a; if (i.grade > 1 && !calm) { g.save(); g.translate(cx, my); g.rotate(t * .25); for (let q = 0; q < 12; q++) { g.rotate(TAU / 12); g.beginPath(); g.moveTo(0, 0); g.lineTo(-34 * U, -330 * U); g.lineTo(34 * U, -330 * U); g.closePath(); g.fillStyle = 'rgba(255,226,150,.26)'; g.fill(); } g.restore(); } // とんでもなく大きいときだけ、後ろに光がさす
  g.translate(cx, my); g.scale(lerp(.94, 1, on), lerp(.94, 1, on)); g.translate(-cx, -my); tissue(x, y, w, h);
  if (SIZES[i.grade]) text(SIZES[i.grade], cx, y + 24 * U, (i.grade > 1 ? 23 : 19) * U, '#c2561c', 'center', BIG, 400);
  const x0 = cx - L / 2, yy = y + h - 68 * U, u = k * LONG / MM * 10; g.beginPath(); g.moveTo(x0, yy); g.lineTo(x0 + L, yy); for (let q = 0; q * u <= L + 1; q++) { g.moveTo(x0 + q * u, yy - 5 * U); g.lineTo(x0 + q * u, yy + 5 * U); } g.lineCap = 'round'; stroke(2 * U, '#d9b9a2');
  text(show!.record ? `${mm}mm　これまでで一番長い` : `${mm}mm`, cx, yy + 21 * U, 18 * U, '#3a1d12', 'center', BIG, 400); text(`まるごと　+${yen(points(i))}点`, cx, yy + 47 * U, 17 * U, '#c2561c', 'center', BIG, 400); g.restore();
  if (i.grade && !calm) for (let q = 0; q < 7 * i.grade; q++) { const b = q * 2.4, p = smooth(.05, .7, t), z = (1 - smooth(.5, 1.3, t)) * a, R = (90 + (q * 37) % 90) * p * U, X = cx + Math.cos(b) * R * 1.25, Y = my + Math.sin(b) * R * .8, n = (5 + q % 4 * 2) * z * U; g.beginPath(); g.moveTo(X, Y - n); g.quadraticCurveTo(X, Y, X + n, Y); g.quadraticCurveTo(X, Y, X, Y + n); g.quadraticCurveTo(X, Y, X - n, Y); g.quadraticCurveTo(X, Y, X, Y - n); g.fillStyle = q % 3 ? '#ffc65a' : '#ff9468'; g.fill(); }
};
const tissue = (x: number, y: number, w: number, h: number) => { g.beginPath(); g.moveTo(x + 4, y + 2); g.quadraticCurveTo(x + w * .3, y - 3, x + w * .55, y + 2); g.quadraticCurveTo(x + w * .8, y + 5, x + w - 2, y); g.quadraticCurveTo(x + w + 3, y + h * .5, x + w - 1, y + h - 2); g.quadraticCurveTo(x + w * .6, y + h + 4, x + w * .35, y + h - 1); g.quadraticCurveTo(x + w * .15, y + h - 3, x, y + h); g.quadraticCurveTo(x - 3, y + h * .5, x + 4, y + 2); g.closePath(); g.save(); g.translate(2, 4); g.fillStyle = 'rgba(70,40,48,.2)'; g.fill(); g.restore(); g.fillStyle = '#fffdf8'; g.fill(); g.beginPath(); g.moveTo(x + w * .5, y + 4); g.lineTo(x + w * .5, y + h - 4); stroke(1.2, 'rgba(180,160,150,.22)'); };
const icon = (k: number, x: number, y: number, u: number) => { g.save(); g.translate(x, y); g.scale(u, u); g.lineCap = 'round'; g.lineJoin = 'round';
  if (k === 0) { g.rotate(.5); g.fillStyle = '#ff8a5c'; round(-7, -21, 14, 13, 6); g.fill(); g.fillStyle = '#d6f3f8'; round(-5, -9, 10, 21, 3); g.fill(); g.fillStyle = '#3cb6da'; g.fillRect(-5, 0, 10, 11); g.beginPath(); g.moveTo(-4, 12); g.lineTo(0, 20); g.lineTo(4, 12); g.fillStyle = '#d6f3f8'; g.fill(); }
  if (k === 1) { g.rotate(.6); g.lineWidth = 5; g.strokeStyle = '#f3cd85'; g.beginPath(); g.moveTo(0, -10); g.lineTo(0, 14); g.quadraticCurveTo(0, 20, 6, 19); g.stroke(); g.fillStyle = '#fffaf0'; for (const [a, b, r] of [[0, -15, 8], [-5, -12, 5], [5, -12, 5], [0, -20, 5]]) { g.beginPath(); g.arc(a, b, r, 0, TAU); g.fill(); } }
  if (k === 2) { g.lineWidth = 7; g.strokeStyle = '#36b5b0'; g.beginPath(); g.moveTo(11, -20); g.quadraticCurveTo(0, -18, 0, -4); g.stroke(); g.beginPath(); g.moveTo(-5, -5); g.quadraticCurveTo(-5, 6, -16, 14); g.quadraticCurveTo(0, 20, 16, 14); g.quadraticCurveTo(5, 6, 5, -5); g.closePath(); g.fillStyle = '#ff8a5c'; g.fill(); }
  g.restore(); };
const drawDepth = (x: number, y: number, h: number) => { // どこまで来たか。上が耳の口、下がつきあたり。見つけて残したものは、その深さに点で残る
  const at = (z: number) => y + clamp(z / above.END, 0, 1) * h, here = at(mode === 'side' && !turn ? above.next()?.z ?? 0 : above.cam.z), free = at(above.next()?.z ?? above.END); g.lineCap = 'round';
  g.beginPath(); g.moveTo(x, y); g.lineTo(x, y + h); stroke(13, 'rgba(6,40,50,.78)'); g.beginPath(); g.moveTo(x, y); g.lineTo(x, Math.max(y, here)); stroke(6, '#e8a98f'); g.beginPath(); g.moveTo(x, free); g.lineTo(x, y + h); stroke(6, 'rgba(20,10,16,.55)');
  for (const i of above.items) if (i.where === 'wall' && i.found) { g.beginPath(); g.arc(x, at(i.z), i.kind === 'big' ? 5.5 : 2.6, 0, TAU); g.fillStyle = '#ffd27a'; g.fill(); }
  g.beginPath(); g.moveTo(x + 9, here); g.lineTo(x + 18, here - 6); g.lineTo(x + 18, here + 6); g.closePath(); g.lineJoin = 'round'; stroke(3, 'rgba(34,20,30,.6)'); g.fillStyle = '#fff3df'; g.fill();
};
const chevron = (x: number, y: number, r: number, way: number, c: string, w: number) => { g.beginPath(); g.moveTo(x - r, y + way * r * .5); g.lineTo(x, y - way * r * .5); g.lineTo(x + r, y + way * r * .5); g.lineCap = g.lineJoin = 'round'; stroke(w, c); };
const drawMove = (x0: number, y0: number, bw: number) => { // 進むボタン。いつ進むかは遊ぶ人が決めるので、見た目はいつも同じにする。横長の画面では、穴の右に置く
  const h = 50 * U, y = y0 - h - 12 * U, wn = 100 * U, wf = 158 * U, gap = 10 * U, x = W > bw * 1.6 ? W / 2 + 205 * above.S : x0 + (bw - wn - gap - wf) / 2, X = x + wn + gap, moving = above.walking, c = '#fff3df';
  if (above.cam.z > 3) { round(x, y + 4 * U, wn, h - 8 * U, 21 * U); g.fillStyle = '#324346'; g.fill(); stroke(2, c); chevron(x + 22 * U, y + h / 2, 7 * U, -1, c, 3.4 * U); text('手前へ', x + 63 * U, y + h / 2 + 1, 15 * U, c, 'center', FONT, 900); if (!moving) ui.push({ id: 'near', x: x - 2, y: y - 4, w: wn + 4, h: h + 10 }); }
  if (above.ahead() !== null || moving > 0) { round(X, y, wf, h, 25 * U); g.fillStyle = '#283d41'; g.fill(); stroke(3, c); for (const o of [5, -7]) chevron(X + 36 * U, y + h / 2 + o * U, 9 * U, 1, c, 4 * U); text('奥へ', X + 95 * U, y + h / 2 + 1, 20 * U, c, 'center', FONT, 900); if (!moving) ui.push({ id: 'far', x: X - 4, y: y - 6, w: wf + 8, h: h + 14 }); }
};
const drawUI = () => {
  ui = []; const hh = 104 * U, y0 = H - hh, bw = Math.min(W, 460 * U), x0 = (W - bw) / 2, e = phase === 'end' ? smooth(1, 1.6, endT) : 0, cross = mode === 'side' && !turn;
  g.font = `400 ${17 * Math.min(1.1, U)}px ${BIG}`; g.textAlign = 'left'; g.textBaseline = 'middle'; g.lineJoin = 'round'; g.lineWidth = 6; g.strokeStyle = 'rgba(34,20,30,.72)'; g.strokeText('ミミホリ', 16, 31); text('ミミホリ', 16, 31, 17 * Math.min(1.1, U), '#fff3df', 'left', BIG, 400);
  const btn = (x: number, id: ButtonId, draw: (x: number, y: number) => void) => { g.beginPath(); g.arc(x, 31, 21, 0, TAU); g.fillStyle = 'rgba(6,40,50,.72)'; g.fill(); g.strokeStyle = '#fff3df'; g.lineWidth = 2.4; g.lineCap = 'round'; g.lineJoin = 'round'; draw(x, 31); ui.push({ id, x: x - 24, y: 7, w: 48, h: 48 }); };
  btn(W - 34, 'sound', (x, y) => { g.beginPath(); g.moveTo(x - 9, y - 3); g.lineTo(x - 5, y - 3); g.lineTo(x, y - 8); g.lineTo(x, y + 8); g.lineTo(x - 5, y + 3); g.lineTo(x - 9, y + 3); g.closePath(); g.stroke(); g.beginPath(); if (snd.on) { g.arc(x + 2, y, 5, -.9, .9); g.moveTo(x + 7.5, y - 7); g.arc(x + 2, y, 9.5, -.9, .9); } else { g.moveTo(x + 4, y - 4); g.lineTo(x + 11, y + 4); g.moveTo(x + 11, y - 4); g.lineTo(x + 4, y + 4); } g.stroke(); });
  btn(W - 84, 'again', (x, y) => { g.beginPath(); g.arc(x, y, 8, -1, 3.9); g.stroke(); g.beginPath(); g.moveTo(x + 4.5, y - 13); g.lineTo(x + 5, y - 6.5); g.lineTo(x - 2, y - 6); g.stroke(); });
  const lx = 22 + 86 * Math.min(1.1, U), lg = Math.min(42, (W - 124 - lx) / (LEVELS.length - 1)), lr = Math.min(16, lg / 2 - 1.5); LEVELS.forEach((_, n) => { const k = n + 1, x = lx + n * lg, on = k === level; g.beginPath(); g.arc(x, 31, lr, 0, TAU); g.fillStyle = on ? '#fff0d4' : 'rgba(6,40,50,.72)'; g.fill(); stroke(on ? 3 : 2, on ? '#ffb23e' : '#fff3df'); text(String(k), x, 32, 16, on ? '#3a1d12' : '#fff3df', 'center', BIG, 400); if (highs[k]) { g.font = `900 10px ${FONT}`; g.lineWidth = 4; g.strokeStyle = 'rgba(34,20,30,.72)'; g.strokeText(yen(highs[k]), x, 55); text(yen(highs[k]), x, 55, 10, '#ffd27a', 'center', FONT, 900); } ui.push({ id: `lv${k}`, x: x - lg / 2, y: 7, w: lg, h: 48 }); }); // レベル選び。下の数字は、いちばん高い点
  if (e < 1) { g.globalAlpha = 1 - e; if (tray.length) { const s = `${yen(total())}点`; g.font = `400 ${17 * U}px ${BIG}`; g.textAlign = 'right'; g.lineWidth = 6; g.strokeStyle = 'rgba(34,20,30,.72)'; g.strokeText(s, W - 16, 72); text(s, W - 16, 72, 17 * U, '#fff3df', 'right', BIG, 400); } const t = sheet(); tissue(t.x, t.y, t.s, t.s); tray.forEach((i, n) => { const q = slot(i); g.save(); g.translate(q.x, q.y); g.rotate(i.kind === 'big' ? 0 : (n * 2.4) % 1 - .5); piece(i, small(i) * U); g.restore(); });
    if (phase === 'play') { const y = t.y + t.s + 7; round(t.x, y, t.s, 24, 12); g.fillStyle = 'rgba(6,40,50,.78)'; g.fill(); text(`あと ${above.rest().length + above.held().length}`, t.x + t.s / 2, y + 13, 14, '#ffd27a', 'center');
      if (cross) { const by = y + 34; round(t.x, by, t.s, 34, 17); g.fillStyle = 'rgba(6,40,50,.78)'; g.fill(); stroke(2, 'rgba(255,243,223,.8)'); g.beginPath(); g.moveTo(t.x + 22, by + 9); g.lineTo(t.x + 14, by + 17); g.lineTo(t.x + 22, by + 25); g.lineCap = 'round'; stroke(2.6, '#fff3df'); text('上から', t.x + t.s / 2 + 9, by + 18, 14, '#fff3df', 'center'); ui.push({ id: 'back', x: t.x - 4, y: by - 6, w: t.s + 8, h: 46 }); } drawDepth(t.x + 14, y + 78, Math.min(118 * U, y0 - y - 92 - 46 * U)); } g.globalAlpha = 1; }
  if (phase === 'play' && mode === 'above' && !turn) drawMove(x0, y0, bw);
  for (const q of gains) { const a = 1 - smooth(.7, 1.2, q.t); g.globalAlpha = a; g.lineJoin = 'round'; g.lineWidth = 6; g.strokeStyle = 'rgba(34,20,30,.72)'; g.font = `400 ${18 * U}px ${BIG}`; g.textAlign = 'center'; g.textBaseline = 'middle'; const y = q.y - 24 - (calm ? 0 : 34 * smooth(0, 1.2, q.t)); g.strokeText(q.s, q.x, y); text(q.s, q.x, y, 18 * U, '#ffd27a', 'center', BIG, 400); g.globalAlpha = 1; }
  if (show) drawShow();
  for (const f of fly) { if ((f.i as Piece).whole) { const v = showAt(), m = v.y + v.h * .5 - 12 * U, q = slot(f.i), up = f.wait > 0 ? calm ? 1 : smooth(0, .22, show ? show.t : 9) : 1, k = smooth(0, 1, f.t), s = lerp(lerp(side.S / LONG, v.k, up), small(f.i) * U, k), hop = f.wait > 0 && !calm ? Math.sin(smooth(.12, .42, show?.t ?? 9) * Math.PI) * .07 : 0; g.save(); g.translate(lerp(lerp(f.x, W / 2, up), q.x, k), lerp(lerp(f.y, m, up), q.y, k) - Math.sin(k * Math.PI) * 30); g.rotate((1 - up) * TAU / 4); piece(f.i, s * (1 + hop)); g.restore(); continue; }
    const k = smooth(0, 1, f.t), q = slot(f.i), big = f.i.kind === 'big', s = lerp(big ? side.S / LONG : 1.25 * above.S, small(f.i) * U, k); g.save(); g.translate(lerp(f.x, q.x, k), lerp(f.y, q.y, k) - Math.sin(k * Math.PI) * 46); g.rotate(big ? (1 - k) * TAU / 4 : k * 5); piece(f.i, s * (1 + Math.sin(k * Math.PI) * .2)); g.restore(); }
  // 道具の台
  g.save(); g.translate(0, e * (hh + 60)); g.fillStyle = '#0a333d'; g.fillRect(0, y0, W, hh + 80); g.fillStyle = '#1b6a70'; g.fillRect(0, y0, W, 3);
  const m = 8 * U, pw = (bw - m * 4) / 3, py = y0 + 34 * U, ph = 62 * U; text(hintT > 0 ? hint : HELP[turn?.dir! > 0 || mode === 'side' ? side.bent ? 'bent' : 'side' : mode][tool], W / 2, y0 + 19 * U, 13.5 * U, hintT > 0 ? '#ffd27a' : '#d3efec', 'center');
  NAMES.forEach((name, i) => { const x = x0 + m + i * (pw + m), on = tool === i, tip = nudgeT > 0 && nudge === i && !on; round(x, py + (on ? 0 : 3), pw, ph - (on ? 0 : 3), 16 * U); g.fillStyle = on ? '#fff0d4' : '#15525b'; g.fill(); if (on) { stroke(3, '#ffb23e'); g.beginPath(); g.arc(x + 27 * U, py + ph / 2, 23 * U, 0, TAU); g.fillStyle = '#0f454e'; g.fill(); } else if (tip) stroke(2 + 3 * Math.abs(Math.sin(clock * 5)), '#ffd27a'); icon(i, x + 27 * U, py + ph / 2, .82 * U);
    if (!i) text(`あと${tank}滴`, x + (pw + 52 * U) / 2, py + ph / 2 + 15 * U, 11.5 * U, tank ? on ? '#6a4433' : '#a9ecff' : '#ff9468', 'center', FONT, 900);
    text(name, x + (pw + 52 * U) / 2, py + ph / 2 + (i ? 1 : -7 * U), 15.5 * U, on ? '#3a1d12' : '#e2f5f2', 'center', FONT, 900); if (phase === 'play') ui.push({ id: i, x, y: py - 4, w: pw, h: ph + 12 }); });
  g.restore(); if (e > 0) result(e);
};
const result = (e: number) => { // 取れたものを、大きい順にティッシュへ並べ、1つずつの点と合計を見せる
  const h = Math.min(H * .7, 480 * U), y = H - h * e; g.fillStyle = '#fff0d4'; round(0, y, W, h + 60, 28 * U); g.fill(); const cw = Math.min(W - 40, 480), X = (W - cw) / 2, by = y + 86 * U, bh = h - 86 * U - 130 * U, whole = tray.filter(i => i.kind === 'big').length === PLUGS.length;
  text(`大物${PLUGS.length}つ、${whole ? 'まるごと' : 'ぜんぶ取れた'}`, W / 2, y + 28 * U, 19 * U, '#3a1d12', 'center', BIG, 400); text(`合計 ${yen(Math.round(total() * (calm ? 1 : smooth(1.4, 2.4, endT))))}点`, W / 2, y + 61 * U, 27 * U, '#c2561c', 'center', BIG, 400); tissue(X, by, cw, bh);
  const all = [...tray].sort((a, b) => span(b) - span(a)), pad = 10, cap = 14 * U, cell = (i: Got) => Math.max(span(i) * k, String(points(i)).length * 7 * U) + pad; let k = 1.5, rows!: Got[][]; for (; k > .2; k -= .03) { rows = [[]]; let x = 0; for (const i of all) { const w = cell(i); if (x + w > cw - 30 && rows.at(-1)!.length) { rows.push([]); x = 0; } rows.at(-1)!.push(i); x += w; } if (rows.reduce((a, r) => a + Math.max(...r.map(tall)) * k + cap + pad, 0) < bh - 12 && span(all[0]) * k < cw - 30) break; }
  const high = (r: Got[]) => Math.max(...r.map(tall)) * k + cap + pad; let ry = by + (bh - rows.reduce((a, r) => a + high(r), 0)) / 2, n = 0; for (const r of rows) { const rh = high(r); let x = (W - r.reduce((a, i) => a + cell(i), 0)) / 2; for (const i of r) { const w = cell(i), p = smooth(1.3 + n * .05, 1.6 + n * .05, endT); n++; if (p > 0) { g.save(); g.translate(x + w / 2, ry + (rh - cap) / 2); g.rotate(((n * 2.4) % 1 - .5) * (i.kind === 'big' ? .06 : .7)); piece(i, k * (p + Math.sin(p * Math.PI) * .2)); g.restore(); g.globalAlpha = p; text(yen(points(i)), x + w / 2, ry + rh - cap / 2 - 2, 11 * U, '#8a5a3a', 'center', FONT, 900); g.globalAlpha = 1; } x += w; } ry += rh; }
  const top = Math.max(...all.map(i => (i as Piece).mm ?? 0)); text(`${beat ? '最高点こうしん！' : `最高 ${yen(highs[level] ?? 0)}点`}　いちばん長いのは ${top}mm${fresh ? '（記録こうしん！）' : ''}`, W / 2, by + bh + 25 * U, 14 * U, '#c2561c', 'center', FONT, 900);
  text(whole ? winces ? 'もっとやさしくこすると、ビクッとさせずに取れる' : '割らずに、ぜんぶそのまま取れた' : winces > 1 ? 'やさしくこすると、早くて、まるごと抜ける' : broke ? { thin: '両側を削って、細くなった所で折れた', room: 'こぶを逃がす隙間がなくて、折れた', lean: '隙間はあったのに、引く向きが合わなくて折れた', wet: 'ふやけた所が、引く力に負けてちぎれた' }[broke] : 'くっつきを減らしてから引くと、まるごと抜ける', W / 2, by + bh + 47 * U, 13 * U, '#6a4433', 'center');
  const go: [ButtonId, string][] = level < LEVELS.length ? [['again', 'もう一回'], ['next', '次のレベルへ']] : [['again', 'もう一回']], gap = 10 * U, bw = go.length > 1 ? Math.min(170 * U, (W - 44 - gap) / 2) : Math.min(230 * U, W - 44), yy = by + bh + 66 * U;
  go.forEach(([id, name], q) => { const x = W / 2 + (q - go.length / 2) * (bw + gap) + gap / 2, main = q === go.length - 1; round(x, yy, bw, 48 * U, 24 * U); g.fillStyle = main ? '#0f454e' : '#fffaf0'; g.fill(); if (!main) stroke(2.5, '#0f454e'); text(name, x + bw / 2, yy + 25 * U, 16.5 * U, main ? '#fff3df' : '#0f454e', 'center', FONT, 900); if (e > .9) ui.push({ id, x: x - 4, y: yy - 8, w: bw + 8, h: 64 * U }); });
};

// ── 進める ───────────────────────────────────────────
let last = 0;
const now = () => mode === 'side' ? side : above;
const reset = (plugs?: PlacedPlug[], lv = level) => { level = lv; tank = rule().tank; PLUGS = plugs ?? deal(Math.random() * 1e9 | 0); gains = []; beat = false; show = null; fresh = false; mark = best; mode = 'above'; turn = null; phase = 'play'; tray = []; fly = []; broke = ''; tornAll = winces = endT = slow = hold = nudgeT = 0; nudge = -1; finger = null; for (const k of ['scrape', 'suck', 'slide']) snd.loop(k, 0); above.reset(); say(`レベル${level}　${rule().name}`); };
const draw = () => { g = screen; g.setTransform(DPR, 0, 0, DPR, 0, 0); g.fillStyle = '#5f484c'; g.fillRect(0, 0, W, H); if (turn && !turn.wait) drawTurn(); else if (mode === 'side' || turn) side.draw(); else above.draw(); drawUI(); };
const frame = (t: number) => {
  let dt = Math.min(.05, (t - last) / 1000 || 0); lag += (Math.min(60, t - last) - lag) * .05; last = t; clock += dt; const real = dt; if (hold > 0) { hold -= dt; dt = 0; } else if (slow > 0) { slow -= dt; dt *= .32; }
  if (finger && !finger.dead && !turn) now().aim(finger.x, finger.y - finger.up);
  if (turn) { if (turn.wait) turn.wait = Math.max(0, turn.wait - real); else { turn.t = Math.min(1, turn.t + real / turn.d); if (turn.t >= 1) { if (turn.dir > 0) { mode = 'side'; if (finger) { finger.dead = false; finger.up = finger.mouse ? 0 : side.up; side.aim(finger.x, finger.y - finger.up); side.press(); } } turn = null; } } if (turn?.dir! < 0) above.run(real); } else if (dt > 0) now().run(dt);
  if (show && (show.t += real) >= show.d) show = null;
  for (const f of fly) { if (f.wait > 0) { f.wait -= real; continue; } f.t += real * 2; if (f.t >= 1) { tray.push(f.i); snd.set(); } } fly = fly.filter(f => f.t < 1); for (const q of gains) q.t += real; gains = gains.filter(q => q.t < 1.2); hintT -= real; nudgeT -= real;
  if (phase === 'end') endT += real; else if (mode === 'above' && !turn && !fly.length && !above.rest().length && !above.held().length) { phase = 'end'; endT = -1.5; settle(); above.lift(); snd.shine(); say('ぜんぶ取れた', 9); }
  draw(); requestAnimationFrame(frame);
};

// ── 入力（指は道具の少し下を持つ） ─────────────────────────
const fit = () => { W = cv.clientWidth || innerWidth; H = cv.clientHeight || innerHeight; DPR = Math.min(2, devicePixelRatio || 1); cv.width = W * DPR; cv.height = H * DPR; U = clamp(Math.min(W / 390, H / 760), .86, 1.25); above.fit(); side.fit(); };
const goBack = () => { if (mode !== 'side' || turn) return; side.lift(); if (turn) return; const i = above.items.find(i => (i as Big).sec && i.where === 'wall' && (i as Big).sec!.node === side.node) as Big | undefined; if (i) leave(i, false); };
const choose = (id: ButtonId) => { if (id === 'sound') snd.toggle(); else if (id === 'again') { reset(); snd.pick(); } else if (id === 'next' || typeof id === 'string' && id.startsWith('lv')) { reset(undefined, id === 'next' ? level + 1 : +id.slice(2)); snd.pick(); } else if (id === 'back') goBack(); else if (id === 'near' || id === 'far') { if (mode === 'above') above.go(id === 'far' ? 1 : -1); } else if (phase === 'play' && !turn) { now().swap(); if (turn) return; tool = id as number; hintT = nudgeT = 0; if (finger) finger.dead = true; snd.pick(); } };
const where = (e: PointerEvent) => { const r = cv.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
cv.addEventListener('pointerdown', e => {
  snd.start(); if (finger) return; const [x, y] = where(e), b = ui.find(b => x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h); if (b) { choose(b.id); return; }
  if (phase !== 'play' || turn || y > H - 104 * U) return; try { cv.setPointerCapture(e.pointerId); } catch {}
  finger = { id: e.pointerId, x, y, mouse: e.pointerType === 'mouse', up: e.pointerType === 'mouse' ? 0 : now().up }; now().aim(x, y - finger.up); now().press();
});
cv.addEventListener('pointermove', e => { if (finger?.id === e.pointerId) [finger.x, finger.y] = where(e); });
const release = (e: PointerEvent) => { snd.start(); if (finger?.id !== e.pointerId) return; const live = !finger.dead; finger = null; if (live) now().lift(); };
cv.addEventListener('pointerup', release); cv.addEventListener('pointercancel', release);
cv.addEventListener('touchstart', e => e.preventDefault(), { passive: false }); cv.addEventListener('contextmenu', e => e.preventDefault());
addEventListener('keydown', e => { const k = ({ 1: 0, 2: 1, 3: 2, r: 'again', m: 'sound', escape: 'back' } as Record<string, ButtonId | undefined>)[e.key.toLowerCase()]; if (k !== undefined && !e.metaKey && !e.ctrlKey) { snd.start(); choose(k); } });
const WAY: Record<string, ButtonId | undefined> = { arrowdown: 'far', arrowup: 'near', w: 'far', s: 'near' }; // キーでは、下（Wキー）で奥へ、上（Sキー）で手前へ。ホイールでも進む
addEventListener('keydown', e => { const k = WAY[e.key.toLowerCase()]; if (!k || e.repeat || finger || e.metaKey || e.ctrlKey) return; e.preventDefault?.(); choose(k); });
cv.addEventListener('wheel', e => { e.preventDefault(); if (!finger && Math.abs(e.deltaY) > 8) choose(e.deltaY > 0 ? 'far' : 'near'); }, { passive: false });
addEventListener('resize', fit); document.addEventListener('visibilitychange', () => { last = performance.now(); });
document.fonts?.load?.('400 20px "Mochiy Pop One"', 'ミミホリビクッ合計点,+大物3つ、まるごとぜんぶ取れた大きい！とんでもなく0123456789mmこれまでで一番長い').catch(() => {});
document.fonts?.load?.('700 16px "Zen Maru Gothic"', Object.values(HELP).flat().join('') + 'レベルはじめての耳乾きとねばり曲がり角黒いこぶが出っぱりに引っかかったミシミシいっている。いま離せば折れないふやけてやわらかくなったあと滴点使い切次までこす上から手前へ「奥」を押すと先進む何かいる道をふさいで来た残0123456789頑固な所が外れたねばって取れない乾いた割れ残り滑奥届反対').catch(() => {}); document.fonts?.load?.('900 16px "Zen Maru Gothic"', '液耳かき吸引もう一回次のレベルへ最高,点いちばん長いのは0123456789mm記録こうしん！（これまでの）').catch(() => {});
fit(); reset(); if (globalThis.__earTest) globalThis.__earTest({ paint(c: CanvasRenderingContext2D) { g = c; }, reset, get best() { return best; }, get show() { return show; }, get mode() { return mode; }, get turn() { return turn; }, get tool() { return tool; }, get phase() { return phase; }, get tray() { return tray; }, get fly() { return fly; }, get ui() { return ui; }, get hint() { return hint; }, get winces() { return winces; }, get torn() { return tornAll; }, above, side, get level() { return level; }, get tank() { return tank; }, get total() { return total(); }, knot, hook, get broke() { return broke; }, get PLUGS() { return PLUGS; }, enter });
requestAnimationFrame(t => { last = t; frame(t); });
}
