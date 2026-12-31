// 大物の形を、種（数）から1つ作る。同じ種と順番なら、いつも同じものになる
// makePlug(種, 何番目に出会うか 0〜2) → game.js の PLUGS と同じ項目に、絵のための項目を足したもの
//   kind: 型の名前、size: 0 普通 1 大きい 2 とんでもなく大きい、w: 上から24ずつの、壁側までの太さ、end と girth: まわりの穴の深さと広さ
//   body: 節ごとの [どの部分か, まん中からのずれ, 太さ] の並び（w を1とする。0 は胴、1 と 2 は二股の足）
//   knobs: こぶ [何番目, 左右, ずれ, 大きさ]（ずれと大きさは w を1とする）、arc: 穴の外へ出たときに戻る曲がり、roll: 薄く巻いたもの、rough: ふちのごつごつ、gloss: つや
//   area: 大きさ（面積）、len: まん中の線にそった長さ
// sizeOf(節の並び) → { area, len }。割れたかけらは、残った節だけを渡せば、そのかけらの大きさになる
type MakePlug = { (seed: number, turn?: number, want?: PlugWant): Plug & { size: number; area: number; len: number }; kinds: string[]; tightest: (w: number[], top: number, hole: number[][]) => number };
type Kind = { b: number[][]; long?: number; lean?: number; wave?: number[]; arc?: number; bow?: number; knob?: number; fork?: [at: number, short: number, left: boolean]; roll?: boolean; bite?: number[]; hook?: number };
const { makePlug, makeTwins, makeChain, makeWind, makeGiant, clash, canalOf, sizeOf } = (() => {
  const GAP = 24, clamp = (v: number, a: number, b: number) => v < a ? a : v > b ? b : v, lerp = (a: number, b: number, t: number) => a + (b - a) * t, smooth = (a: number, b: number, v: number) => { v = clamp((v - a) / (b - a), 0, 1); return v * v * (3 - 2 * v); };
  const dice = (seed: number) => { let s = Math.imul(seed ^ 0x9e3779b9, 0x85ebca6b) >>> 0; return () => { s = s + 0x6d2b79f5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; };
  const along = (pts: number[][], t: number) => { for (let i = 1; i < pts.length; i++) if (t <= pts[i][0]) return lerp(pts[i - 1][1], pts[i][1], smooth(pts[i - 1][0], pts[i][0], t)); return pts.at(-1)![1]; };

  // 曲がり角の並び。[左の出っぱりの深さ, 右の出っぱりの深さ, こぶ（何番目。左はマイナス、右はプラス）]。trials/corner の layouts.py が選んだもの
  const TURNS: [number, number, number[]][] = [[434,590,[-14,-16,13,15]],[446,590,[-14,-16,13,15]],[458,566,[-8,-10,15,16]],[434,566,[-14,-16,13,15]],[458,566,[-14,-16,13,15]],[458,566,[-8,-16,13,14,15]],[458,566,[-8,-9,-10,15,16]],[458,578,[-14,-16,13,15]],[446,578,[-14,-16,13,15]],[446,566,[-14,-16,13,15]],[434,566,[-8,-16,14,15]],[434,566,[-8,-16,13,15]],[446,578,[-8,-9,15,16]],[458,578,[-8,-9,15,16]],[446,578,[-8,-16,13,15]],[458,566,[-8,-16,13,14]],[458,566,[-8,-9,14,16]],[458,566,[-8,-15,13,14]],[458,566,[-8,-9,-16,14,15]],[458,578,[-8,-16,13,15]],[458,566,[-8,-15,14,16]],[446,578,[-8,-16,14,15]],[458,566,[-9,-16,14,15]],[458,566,[-9,-16,13,15]],[458,566,[-8,-9,14,15,16]],[458,590,[-14,-16,13,15]],[458,566,[-8,-16,13,15]],[446,566,[-8,-9,15,16]],[446,566,[-8,-16,13,15]],[458,566,[-8,-10,14,16]],[458,590,[-8,-9,15,16]],[458,590,[-8,-16,14,15]],[434,566,[-8,-9,15,16]],[434,578,[-14,-16,13,15]],[458,566,[-8,-15,-16,13,14]],[458,566,[-9,-10,15,16]],[446,566,[-8,-16,14,15]],[458,578,[-8,-16,14,15]],[458,590,[-8,-16,13,15]],[458,566,[-8,-9,14,15]]];

  // まわりの穴。[深さ, 太さ]。大きいものほど、くびれの先が広くて深い
  const HOLE = [[230, 96], [250, 74], [285, 58], [338, 42], [385, 54], [440, 66], [500, 68], [560, 62], [620, 54], [680, 47], [722, 44]];
  const canalOf = (p: { end?: number; gate?: number; girth?: number; hole?: number[][] }) => p.hole ?? HOLE.map(([y, h]) => [y <= 440 ? y : 440 + (y - 440) * ((p.end ?? 722) - 440) / 282, y === 230 ? h : y <= 338 ? h + (p.gate ?? 42) - 42 : h * (p.girth ?? 1)]);
  const wideAt = (hole: number[][], y: number) => { for (let i = 1; i < hole.length; i++) if (y <= hole[i][0]) return lerp(hole[i - 1][1], hole[i][1], smooth(hole[i - 1][0], hole[i][0], y)); return hole.at(-1)![1]; };

  // くびれを通るときの、いちばんきつい所の重さ。game.js の squeeze と同じ数え方。大きすぎると抜けず、小さすぎると踏ん張らない
  const tightest = (w: number[], top: number, hole: number[][]) => { let m = 0; for (let up = 0; up < w.length * GAP + 160; up += 8) { let f = 0; w.forEach((v, i) => { const y = top + i * GAP - up; if (y > 230) f += Math.max(0, v - wideAt(hole, y)); }); m = Math.max(m, f); } return m; };

  // 大きさと長さ。節は { w, body, knobs, arc, step }（step: 次の節までの長さ。伸びていれば、その分長い）。長さは曲がりにそって、二股は長いほうの足で測る
  type Mid = SizePart & { mid?: number }; // mid: まん中の線の、左右のずれ
  const sizeOf = (ns: Mid[]) => { let area = 0; const mid = (p: SizePart) => { const q = p.body ?? [[0, 0, 1]], b = q.find(b => b[0] === 0) ?? q[0]; return b[1] * p.w + (p.arc ?? 0); }, line = (keep: (p: Mid) => boolean) => { const a = ns.filter(keep); let len = 0; for (let i = 1; i < a.length; i++) len += Math.hypot(a[i - 1].step || GAP, a[i].mid! - a[i - 1].mid!); return len; }; ns = ns.map(p => ({ ...p, mid: mid(p) }));
    ns.forEach((p, i) => { const step = p.step || GAP, cut = []; for (const [, o, b] of p.body ?? [[0, 0, 1]]) cut.push([o - b, o + b]); ns.forEach((q, j) => { for (const [, o, b] of q.knobs ?? []) { const d = Math.abs(j - i) * GAP / q.w; if (d < b) { const h = Math.sqrt(b * b - d * d); cut.push([(o - h) * q.w / p.w, (o + h) * q.w / p.w]); } } }); cut.sort((a, b) => a[0] - b[0]); let sum = 0, end = -9; for (const [a, b] of cut) { sum += Math.max(0, b - Math.max(a, end)); end = Math.max(end, b); } area += sum * p.w * step; });
    const leg = (k: number) => (p: Mid) => { const b = p.body; return !b || b.some(q => q[0] === 0) || b.some(q => q[0] === k); }, fork = ns.some(p => p.body?.some(q => q[0])); const on = (k: number) => { const a = ns.map(p => { const b = p.body?.find(q => q[0] === 0) ?? p.body?.find(q => q[0] === k); return { ...p, mid: b ? b[1] * p.w + (p.arc ?? 0) : p.mid }; }); ns = a; return line(leg(k)); };
    return { area: Math.round(area), len: Math.round((fork ? Math.max(on(1), on(2)) : line(() => true)) + 14) }; };

  // 型。b: 頭0から先1までの太さ、o: 左右へのずれ（どちらも穴の太さを1とする）、long: 長さの倍率、arc: 外へ出たときの曲がり
  // 同じ大きさの玉が並ぶと虫に見えるので、ふくらみは必ず大きさを変える
  const KINDS: Record<string, (r: Rand) => Kind> = {
    ずんぐり: r => ({ long: .84, b: [[0, .74], [.18, 1], [.62, 1], [.86, .84], [1, .42]], lean: .12 }),
    ひょうたん: r => { const m = .34 + r() * .16; return { b: [[0, .6], [m * .5, .82 + r() * .1], [m, .4 + r() * .1], [m + .3, 1], [.9, .84], [1, .42]], lean: .1 }; },
    くびれ二つ: r => { const big = r() < .5; return { long: 1.1, b: [[0, .5], [.12, big ? .64 : .92], [.29, .4], [.5, big ? 1 : .66], [.68, .42], [.85, big ? .78 : 1], [1, .4]], wave: [.16, .9 + r() * .4], arc: .1 }; },
    先だけ太い: r => { const m = .5 + r() * .12; return { long: 1.06, b: [[0, .52], [.1, .44], [m, .38], [m + .2, .94], [.88, 1], [1, .5]], wave: [.2, .6], arc: .16 }; },
    頭でっかち: r => ({ b: [[0, .84], [.16, 1], [.34, .94], [.56, .56], [.82, .36], [1, .18]], wave: [.24, .7], arc: .26 }),
    くねくね: r => ({ long: 1.14, b: [[0, .5], [.26, .74], [.52, .5], [.76, .66], [.92, .5], [1, .26]], wave: [.4, 1.15 + r() * .5], arc: .12 }),
    三日月: r => ({ b: [[0, .4], [.3, .66], [.6, .7], [.85, .5], [1, .2]], bow: .4, arc: .55 }),
    やたら長い: r => ({ long: 1.34, b: [[0, .5], [.15, .62], [.5, .56], [.8, .6], [.93, .46], [1, .24]], wave: [.3, .8 + r() * .5], arc: .34 }),
    こぶだらけ: r => ({ long: .94, b: [[0, .52], [.25, .6], [.7, .58], [.9, .48], [1, .32]], knob: 4 + (r() * 2 | 0), wave: [.12, .7] }),
    二股: r => { const f = .4 + r() * .14; return { long: 1.06, b: [[0, .7], [.2, .94], [f, .96], [1, .9]], fork: [f, .74 + r() * .14, r() < .5], arc: .1 }; },
    薄く巻いたもの: r => ({ long: .98, b: [[0, .72], [.1, .8], [.9, .76], [1, .68]], roll: true, wave: [.14, .5], arc: .14 }),
    かじりあと: r => { const m = r() < .5 ? .29 + r() * .07 : .64 + r() * .07; return { b: [[0, .74], [.18, 1], [.8, 1], [.92, .78], [1, .42]], bite: [m, .2 + r() * .05, .8 + r() * .2] }; },
    かぎ形: r => ({ long: 1.08, b: [[0, .56], [.2, .5], [.55, .48], [.76, .62], [.92, .56], [1, .34]], hook: .42, arc: .5 }),
  };
  // 出す型。ここから外した型は出なくなる。同じ名前を2回書くと、2倍出やすくなる
  const USE = ['ずんぐり', 'ひょうたん', 'くびれ二つ', '先だけ太い', '頭でっかち', 'くねくね', '三日月', 'やたら長い', 'こぶだらけ', '二股', '薄く巻いたもの', 'かじりあと', 'かぎ形'];

  const PLAIN = USE.filter(k => k !== '二股' && k !== '薄く巻いたもの'); // 材質が左右で違うものに使う型

  const SLIM = USE.filter(k => k !== '二股' && k !== 'こぶだらけ'); // 曲がり角のある穴に使う型。黒いこぶと見分けにくいものは使わない

  const FLOOR = [[22e3, 27e3, 37e3], [31e3, 31e3, 37e3], [46e3, 46e3, 46e3]]; // [大きさ][何番目]。これより小さいものは、少し太くして作り直す。小さくてがっかりする回を作らない
  const makePlug: MakePlug = (seed, turn = 0, want = {}) => { for (let k = 0; ; k++) { const p = shape(seed, turn, want, k); if (want.bend !== undefined || k > 40 || p.area >= FLOOR[p.size][turn] * (p.len > 470 ? .84 : 1)) return p; } }; // 長いものは、少し細くてもよい
  // レベル2の材質の並び。0: 左右で違う、1: 手前と奥で違う、2: 左右で入り組む
  const weave = (N: number, how: number, r: Rand) => {
    const band = (cuts: number[], first: 'd' | 'g') => { let s = '', k = first; for (const c of [...cuts.map(c => clamp(Math.round(c * N + (r() - .5) * 1.4), 2, N - 2)), N]) { s += k.repeat(Math.max(0, c - s.length)); k = k === 'd' ? 'g' : 'd'; } return s; };
    const row = (list: [string, number][]) => { let s = ''; for (const [c, t] of list) s = s.padEnd(clamp(Math.round(t * N + (r() - .5) * 1.2), s.length + 1, N), c); return s.padEnd(N, list.at(-1)![0]); }; // [材質, どこまで]
    if (how > 2) { const pair = how === 3 ? [row([['d', .34], ['p', .52], ['d', 1]]), row([['d', .42], ['g', .72], ['d', 1]])] : [row([['d', .2], ['p', .35], ['g', .62], ['d', 1]]), row([['d', .45], ['g', .72], ['p', .85], ['d', 1]])]; return r() < .5 ? pair : pair.reverse(); } // ふくらむ所が混ざるもの。3: 片側だけ、4: 両側
    const sides = how === 0 ? [band([], 'd'), band([], 'g')] : how === 1 ? [band([.42], 'd'), band([.5], 'd')] : [band([3 / 18, 7 / 18, 11 / 18], 'd'), band([5 / 18, 10 / 18, 14 / 18], 'd')]; return r() < .5 ? sides : sides.reverse();
  };
  // 曲がり角のある穴と、黒いこぶ。how: 0 こぶ1つ、1 こぶ4つか5つ。左右は種で入れ替わる
  const BODY = [34, 40, 42, 44, 46, 47, 48, 48, 48, 48, 47, 47, 46, 46, 45, 44, 40, 28].map((w, i) => [i / 17, w + 1]);
  const tangle = (r: Rand) => { // レベル5。手前8節は乾いた所とねばる所が入り組み、その奥に曲がり角とこぶが続く
    const m = r() < .5 ? -1 : 1, F = 8, D = F * GAP, N = 26, G = 1.18, A = 434 + (r() * 3 | 0) * 12 + D, B = 566 + (r() * 3 | 0) * 12 + D, raw = HUMPS[r() * HUMPS.length | 0].map(k => [Math.abs(k) + F, Math.sign(k)]), at = raw.map(k => k[0]), cut = 3 + (r() * 3 | 0), end = 722 + D;
    const mat = ['d'.repeat(cut) + 'g'.repeat(F - cut), 'g'.repeat(cut - 1) + 'd'.repeat(F + 1 - cut)], stick = [-1, 1].flatMap((sd, k) => [...new Set([1, 4, 6, F + 3, sd < 0 ? N - 1 : N - 2, ...at, ...at.map(b => b - 1)])].sort((a, b) => a - b).map((i): StickSpec => [i, sd * m]));
    return { N, G, end, reach: 606 + D, stick, mat: m > 0 ? mat : mat.reverse(), humps: raw.map(([i, sd]) => [i, sd * m]), ledge: m > 0 ? [A, B] : [B, A], bend: [[330 + D, 195], [A, 195 + 43 * m], [B, 195 - 45 * m], [end, 195 - 11 * m]], hole: [[230, 100], [250, 84], [290, 69], [380 + D, 67], [A, 59], [(A + B) / 2, 67], [B, 59], [650 + D, 64], [end, 54]] };
  };
  const HUMPS = [[-8, 13], [-9, 14], [-8, 14], [-10, 13], [-8, 13, -16], [-9, 15], [-8, 14, -16]];
  const corner = (how: number, r: Rand): { N: number; stick: StickSpec[]; humps: number[][]; ledge: number[]; bend: number[][]; hole: number[][]; mat?: string[]; G?: number; end?: number; reach?: number } => {
    if (how > 1) return tangle(r);
    const [A, B, list] = TURNS[r() * TURNS.length | 0], m = r() < .5 ? -1 : 1, N = how ? 18 : 14, raw = how ? list.map(k => [Math.abs(k), Math.sign(k)]) : [[8 + (r() * 4 | 0), -1]], at = raw.map(k => k[0]);
    const stick = [-1, 1].flatMap(sd => [...new Set([1, 3, 5, sd < 0 ? N - 1 : N - 2, ...at, ...at.map(b => b - 1)])].sort((a, b) => a - b).map((i): StickSpec => [i, sd * m]));
    return { N, stick, humps: raw.map(([i, sd]) => [i, sd * m]), ledge: m > 0 ? [A, B] : [B, A], bend: [[330, 195], [A, 195 + 43 * m], [B, 195 - 45 * m], [722, 195 - 11 * m]], hole: [[230, 96], [250, 74], [290, 58], [380, 57], [A, 50], [(A + B) / 2, 57], [B, 50], [650, 54], [722, 46]] };
  };
  const shape = (seed: number, turn: number, want: PlugWant, again: number) => { // want: 見本を作るときに、型と大きさを決め打ちする
    const first = dice(seed * 3 + turn), luck = first(), from = want.bend !== undefined ? SLIM : want.weave === undefined ? USE : PLAIN, kind = want.kind ?? from[first() * from.length | 0], r = dice(seed * 3 + turn + again * 7919 + 1), pick = <T>(a: T[]) => a[r() * a.length | 0], flip = () => r() < .5 ? -1 : 1, about = (v: number) => 1 + (r() * 2 - 1) * v;
    const size = want.size ?? (turn > 1 ? luck < .3 ? 2 : 1 : luck < [.04, .1][turn] ? 2 : luck < [.34, .5][turn] ? 1 : 0), k = KINDS[kind](r);
    const big = r(), turnAt = want.bend === undefined ? null : corner(want.bend, dice(seed * 3 + turn + 5)), girth = turnAt ? turnAt.G ?? 1 : [lerp(.96, 1.04, big), lerp(1.08, 1.18, big), lerp(1.28, 1.4, big)][size], N = turnAt ? turnAt.N : clamp(Math.round([lerp(12, 14, r()), lerp(15.5, 18, r()), lerp(20.5, 23, r())][size] * (k.long ?? 1)), 11, 25), top = turnAt ? 300 : Math.round(lerp(300, 352, r())), end = turnAt?.end ?? Math.max(722, top + (N - 1) * GAP + 22);
    const hole = canalOf({ girth, end }), y = (i: number) => top + i * GAP, H = Array.from({ length: N }, (_, i) => turnAt ? along(BODY, i / (N - 1)) * girth : wideAt(hole, y(i)) - 1.5);

    // 型を崩す。ときどき、ほかの型のくせを1つ混ぜる
    const s0 = flip(), ph = r() * 6.28, mixIn = r() < .45 ? pick(['bend', turnAt ? 'lean' : 'knob', 'bite', 'lean']) : '', dent = Array.from({ length: 5 }, () => r() * 2 - 1);
    const pts = k.b.map(([t, b], i, a) => [i && i < a.length - 1 ? clamp(t + (r() - .5) * .05, a[i - 1][0] + .04, a[i + 1][0] - .04) : t, clamp(b * about(.08), .16, 1)]);
    const wave = k.wave && [k.wave[0] * about(.2), k.wave[1]], bow = (k.bow ?? 0) * about(.15) + (mixIn === 'bend' && !k.bow ? .2 : 0), bite = k.bite ?? (mixIn === 'bite' && !k.fork && !k.wave && !k.roll ? [.35 + r() * .3, .15, .5] : null), lean = (k.lean ?? 0) + (mixIn === 'lean' ? .14 : 0);
    const hookAt = .5 + r() * .1, wob = (t: number) => dent[0] * Math.sin(t * 7 + dent[1] * 3) * .5 + dent[2] * Math.sin(t * 13 + dent[3] * 3) * .3;
    const spec = H.map((h, i) => { const t = i / (N - 1); let b = clamp(along(pts, t) * (1 + .06 * wob(t)) * (1 + again * .025), .14, 1), o = s0 * (lean * Math.sin(t * 5 + ph) + (wave ? wave[0] * Math.sin(t * wave[1] * 6.28 + ph) : 0) + bow * (1 - 6 * t * (1 - t)) * .9 + (k.hook ? k.hook * lerp(-.75, 1, smooth(hookAt, hookAt + .24, t)) : 0));
      if (bite) { const e = smooth(0, 1, 1 - Math.abs(t - bite[0]) / bite[1]) * bite[2]; b -= e * .5; o += s0 * e * .5; } // 片側だけ、えぐれている
      if (turnAt) { b = lerp(.72, 1, b); for (const [j, sd] of turnAt.humps) o = lerp(o, sd * (1 - b), Math.max(0, 1 - Math.abs(i - j) / 2)); } // 曲がり角では細くしすぎない。黒いこぶは、壁側のふちに付ける
      b = Math.max(b, .14); o = clamp(o, -Math.max(0, 1 - b), Math.max(0, 1 - b)); return { b: b * h, o: o * h }; });
    const body: Part[][] = spec.map(q => [[0, q.o, q.b]]);
    if (k.fork) { // 二股。片方の足は短い
      const [f, short, left] = k.fork, a = Math.round(f * (N - 1)); for (let i = a - 1; i < N; i++) { const t = (i - a) / (N - 1 - a), h = H[i], open = smooth(-.12, .5, t); if (i > a + 1) body[i] = []; else if (i === a + 1) body[i] = [[0, 0, spec[i].b * .62]];
        for (const [p, sd] of [[1, -1], [2, 1]]) { const last = (sd < 0) === left ? short : 1, u = (i / (N - 1) - f) / (last - f); if (i / (N - 1) > last + .001) continue; const q = lerp(.5, .4, open) * (u > .6 ? lerp(1, .5, ((u - .6) / .4) ** 2) : 1) * (sd * s0 > 0 ? 1.04 : .92); body[i].push([p, sd * h * lerp(.44, .56, open), h * q]); } } }
    const knobs: Knob[] = []; { const n = k.knob ?? (mixIn === 'knob' && !k.roll && !k.fork ? 1 + (r() * 2 | 0) : 0); let sd = flip(); for (let j = 0; j < n; j++, sd = r() < .8 ? -sd : sd) { const i = clamp(Math.round(((j + .55 + (r() - .5) * .5) / n) * (N - 2)), 1, N - 2), [, o, b] = body[i][0] ?? [0, 0, H[i] * .6], q = H[i] * (k.knob ? lerp(.44, .74, r()) : lerp(.34, .5, r())); const c = Math.min(b * .8, H[i] - q - sd * o); if (H[i] - Math.abs(o) > 12) knobs.push([i, sd, o + sd * c, q]); } } // 大きくて数は少なく。小さい粒の集まりにはしない

    const reachOf = (i: number) => { let m = 0; for (const [, o, b] of body[i]) m = Math.max(m, Math.abs(o) + b); for (const [j, , o, q] of knobs) { const d = Math.abs(j - i) * GAP; if (d < q) m = Math.max(m, Math.abs(o) + Math.sqrt(q * q - d * d)); } return m; };
    const w = H.map((h, i) => clamp(reachOf(i), 9, h)), side = (i: number, sd: number) => { let m = -99; for (const [, o, b] of body[i]) m = Math.max(m, sd * o + b); for (const [j, , o, q] of knobs) { const d = Math.abs(j - i) * GAP; if (d < q) m = Math.max(m, sd * o + Math.sqrt(q * q - d * d)); } return m; }; // その側のふち

    let gate = 42; const load = [50, 62, 74][size]; while (gate < 74 && tightest(w, top, canalOf({ girth, end, gate })) > load) gate++; // 太いものほど、くびれも少し広い

    // くびれで踏ん張る所。ふくらみの、いちばん太い節
    let belly = []; for (let i = 1; i < N - 1; i++) if (y(i) >= 404 && w[i] >= gate + 9 && w[i] >= w[i - 1] && w[i] > w[i + 1]) { const p = belly.at(-1); if (p === undefined) belly.push(i); else if (Math.min(...w.slice(p, i)) < Math.min(w[p], w[i]) - 9 && i - p > 3) belly.push(i); else if (w[i] > w[p]) belly[belly.length - 1] = i; }
    if (!belly.length) { let m = -1; for (let i = 0; i < N; i++) if (y(i) >= 404 && (m < 0 || w[i] > w[m])) m = i; belly = [m]; } belly = belly.slice(-3);

    // くっつき。壁に近い所だけに付ける。頑固な所は、耳かきが届く所だけ。大きいほど多く、頑固な所も増える
    const goo = want.goo ?? (!turnAt && turn > 1 && r() < .5), two = want.weave === undefined ? turnAt?.mat : weave(N, want.weave, r), count = two ? Math.round(N * .72) : Math.round([8.5, 10.5, 13][size] * about(.08)), hard = goo ? 1 : [2, 3, 4][size], stick: StickSpec[] = [], used = new Set(), reach = Math.min(end - 118, top + N * GAP * .76); let sd = flip();
    for (let j = 0; j < count; j++, sd = -sd) { const at = 1 + (j + .5) / count * (N - 2.6); let best = -1, cost = 1e9; for (let i = 1; i < N - 1; i++) { if (used.has(i + sd * 100)) continue; const c = Math.abs(i - at) * 6 + Math.max(0, H[i] - side(i, sd) - 7) * (two ? .3 : 4); if (c < cost) { cost = c; best = i; } } if (best >= 0) { used.add(best + sd * 100); stick.push([best, sd]); } }
    stick.sort((a, b) => a[0] - b[0]); const near = stick.filter(q => y(q[0]) < reach - 14); if (two) for (const d of [-1, 1]) { const a = near.filter(q => q[1] === d && two[d < 0 ? 0 : 1][q[0]] === 'd'), q = a[r() * a.length | 0]; if (q) q[2] = 1; } else for (let j = 0; j < hard; j++) { const q = near[Math.min(near.length - 1, Math.round((j + .3 + r() * .7) / hard * (near.length - 1)))]; if (q) q[2] = 1; }
    if (turnAt) { stick.length = 0; belly = [8]; stick.push(...turnAt.stick); }
    const split = () => clamp(Math.round(N * lerp(.34, .56, r())), 4, N - 5), mat = two ?? (goo ? [split(), split()].map(m => 'd'.repeat(m) + 'g'.repeat(N - m)) : undefined);
    const max = Math.max(...w), arc = H.map((h, i) => { const t = i / (N - 1); return s0 * (k.arc ?? (mixIn === 'bend' ? .3 : .06)) * girth * 100 * (k.hook ? 1.1 * smooth(.45, 1, t) ** 1.4 : k.wave ? Math.sin(t * (k.wave[1] * .7) * 6.28) * smooth(0, .2, t) : -4 * t * (1 - t)); });
    const out = { body: body.map((q, i) => q.map(([p, o, b]): Part => [p, o / w[i], b / w[i]])), knobs: knobs.map(([i, d, o, q]): Knob => [i, d, o / w[i], q / w[i]]), arc }, { area, len } = sizeOf(w.map((w, i) => ({ w, body: out.body[i], knobs: out.knobs.filter(k => k[0] === i).map(k => k.slice(1)), arc: arc[i] })));
    return { ...(turnAt && { hole: turnAt.hole, bend: turnAt.bend, ledge: turnAt.ledge, humps: turnAt.humps }), seed, kind, size, area, len, mix: mixIn, tone: pick<Tone>(k.arc || k.wave ? ['a', 'a', 'b', 'b', 'e'] : ['a', 'a', 'b', 'c', 'c', 'e']), top, end, girth, gate, reach: turnAt ? turnAt.reach ?? 606 : reach, belly, w, stick, mat, r: clamp(max * 1.08, 50, 97),
      ...out, roll: !!k.roll, rough: k.roll ? .35 : lerp(.45, 1.15, r()), gloss: r() < .3 ? lerp(.5, 1, r()) : 0 };
  };
  // かみ合った2つの大物（知恵の輪）。それぞれ左右の壁にそって立ち、内側へこぶが出ている。こぶどうしは、穴の広い所でしかすれ違えない
  // how: 0 はじめの組、1 こぶの多い組。解けるかどうかは test/level8.mjs で調べ、合格した種だけを使う
  const makeTwins = (seed: number, how: number): Plug & { size: number; area: number; len: number } => {
    const r = dice(seed * 5 + how + 901), F = r() < .5 ? -1 : 1, n = how ? [12, 11] : [9, 8], end = how ? 830 : 700, mid = how ? 500 + r() * 130 : 500 + r() * 70, top = 352;
    const twins = n.map((len, k): Twin => { const teeth: number[] = [], want = how ? 3 - (k && r() < .5 ? 1 : 0) : 2 - k; for (let g = 0; teeth.length < want && g < 200; g++) { const i = 1 + (r() * (len - 2) | 0); if (teeth.every(q => Math.abs(q - i) > 2)) teeth.push(i); } teeth.sort((a, b) => a - b);
      return { side: k ? -F : F, top: top + (k ? 10 + (r() * 5 | 0) * 12 : 0), t: Array.from({ length: len }, (_, i) => (i ? i === len - 1 ? 27 : 44 : 34) + (teeth.includes(i) ? 30 : 0)), teeth, skin: Array.from({ length: how ? 4 : 3 }, (_, i): [number, number] => [1 + Math.round(i * (len - 3) / (how ? 3 : 2)), +(i === (r() * 3 | 0))]) }; });
    const hole = [[230, 96], [250, 74], [292, 47], [336, 70], [mid - 66, 70], [mid - 34, 85], [mid + 34, 85], [mid + 66, 70], [end - 40, 70], [end, 56]], area = twins.reduce((a, q) => a + q.t.reduce((x, y) => x + y, 0) * GAP / 2, 0) | 0;
    return { seed, kind: '知恵の輪', size: 1, area, len: n[0] * GAP, tone: 'a', top, reach: end - 40, end, belly: [3], w: Array.from({ length: n[0] }, () => 60), r: 68, stick: [], hole, twins, rough: .8 };
  };
  // 左右の2つが当たるか。当たっていれば、その深さを返す。y0: 頭の深さ、t: 上から24ずつの厚み
  const thick = (y0: number, t: number[], y: number) => { const u = (y - y0) / GAP; if (u < -.35 || u > t.length - .65) return 0; const i = clamp(Math.floor(u), 0, t.length - 2); return t.length < 2 ? t[0] : lerp(t[i], t[i + 1], clamp(u - i, 0, 1)); };
  const clash = (hole: number[][], y0: number, a: number[], y1: number, b: number[], slack = .5) => { const lo = Math.max(262, Math.min(y0, y1) - 6), hi = Math.max(y0 + a.length * GAP, y1 + b.length * GAP); let at = -1, m = slack; for (let y = lo; y < hi; y += 6) { const p = thick(y0, a, y), q = p && thick(y1, b, y); if (!q) continue; const over = p + q + 14 - 2 * wideAt(hole, y); if (over > m) { m = over; at = y; } } return at; };
  // 糸でつながったもの。turn: 0 短い、1 長くて、いちばん奥に大きいのがいる。つぶの並びは game.js の chain が、種から作る
  const makeChain = (seed: number, turn: number): Plug & { size: number; area: number; len: number } => { const r = dice(seed * 7 + turn + 1301), n = turn ? 19 + (r() * 5 | 0) : 11 + (r() * 4 | 0); return { seed: seed * 2 + turn, kind: 'ずるずる', size: turn ? 2 : 0, area: 0, len: n * 45, chain: n, tone: 'b', top: 352, reach: 560, end: 722, belly: [3], w: Array.from({ length: 8 }, () => 34), r: 46, stick: [], rough: 1.3 }; };
  // 曲がりくねった穴にはまった、長い1本。穴の形と節の並びは game.js の wind が、種から作る
  const makeWind = (seed: number): Plug & { size: number; area: number; len: number } => ({ seed, kind: 'くねくね', size: 2, area: 0, len: 1100, wind: 1, tone: 'a', top: 352, reach: 560, end: 722, belly: [3], w: Array.from({ length: 8 }, () => 34), r: 46, stick: [], rough: 1.2 });
  // ゾウの耳につまったもの。穴いっぱいで、力だけでは抜けない。turn: 0 小さめ、1 特大
  const makeGiant = (seed: number, turn: number): Plug & { size: number; area: number; len: number } => { const r = dice(seed * 3 + turn + 1709), len = turn ? 580 + r() * 60 : 320 + r() * 40, wide = turn ? 110 + r() * 6 : 84 + r() * 6; return { seed: seed * 2 + turn, kind: turn ? 'ゾウの耳のぬし' : 'ゾウの耳くそ', size: turn ? 2 : 1, area: len * wide * 1.72 | 0, len, giant: turn + 1, tone: 'a', top: 352, reach: 560, end: 722, belly: [3], w: Array.from({ length: 8 }, () => 56), r: wide * .75, stick: [], rough: 1 }; };
  makePlug.kinds = Object.keys(KINDS); makePlug.tightest = tightest; return { makePlug, makeTwins, makeChain, makeWind, makeGiant, clash, canalOf, sizeOf };
})();
