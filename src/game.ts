{
// ミミホリ — 暗い耳の穴を奥へ進み、見つけた大物は断面で抜く試作。5つのレベル
// 上から: 調整用の数字 / 中身の並び / 共通 / 音 / 断面（side） / 上から（above） / 壁の正面（film） / 切り替わり / 画面の部品 / 入力
// 断面と上からは、それぞれ自分の座標と動きを持つ。どちらを動かすかは mode と turn が決める
// ── 調整用の数字（手触りはここで変える） ─────────────────────────
const SIDE = { // 断面。大物を抜く手応え
  free: 1.4, cork: .75, burst: 620,                                   // くっつきゼロのときのちぎれにくさ、くびれで踏ん張る秒数、抜けた勢い
  // 乾いた所と粘る所があるもの: 乾いた所は液に弱く、粘る所は液がないと取れない。ぬれ具合は左右べつべつ
  crumbleAt: .32, crumble: .75, dryOff: .02,               // 崩れ始めるぬれ具合、崩れる速さ、乾く速さ
  gooRub: .035, gooTorn: .22, gooB: 1260, gooMelt: .95, soak: 1.2, splash: .3,      // 乾いた粘りをこする効き、粘りの切れにくさ、溶ける速さ、乾いた所への直撃と飛び散り
  pass: .08, cross: .55, flat: .95,                                   // 液が通り道の乾いた所をぬらす量、粘り同士で左右にしみる速さ、塊の割れやすさ
  // ふくらむ所: 液を吸うと太ってつっかえ、時間がたつとしぼむ。しぼむたびに、もろくなる
  swell: .34, drink: .26, full: .5, ebb: .07, tire: .5, shove: .34,     // 太る割合、1滴で吸う量、これより吸うと次の液を通す、しぼむ速さ、しぼみきるまでの傷み、となりの皮を押しはがす速さ
  // 曲がり角。皮は塊についたまま滑る。こぶが出っぱりを越えるあいだに、逃がす隙間と、引く向きと、やわらかさを見る
  drag: 95, stiffK: 700, stiffB: 1.35, softB: 700, slow: 6,                     // 皮1か所の重さ、塊の硬さ、引く力でのちぎれにくさ、ふやけた所のちぎれる力、滑る速さの抑え
  hold: .5, thin: .12, ease: .85, soften: [.3, .55], snapT: 1.3, mend: .4, // 折れずに耐える曲がり（ふつう、両側を削った所）、向きや液で減る割合、ふやけるぬれ具合、折れるまでの秒数、戻る速さ
  // 知恵の輪: こぶどうしが当たったまま引いて折れるまでの秒数、動かす速さ、1滴でふやける量、もう片方を連れて動くときの速さ
  jamT: 1.6, wearAt: [6, 20], wearBy: 12, slim: 36, haul: 340, sop: .34, tow: .5,
  tongs: .74, pinch: 1.25, pinchGoo: .3, pluck: 1.7, pinchTear: .03, pluckWet: 0,                 // ピンセット: 引く強さ（吸引を1とする）、つまんで外す速さ（乾いた所、ねばる所）、こぶをつまみ取る秒数、ねばる所をのばして切るときの塊の傷み、こぶをつまめるぬれ具合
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
const SHEET = { // 壁の正面。薄いものをめくる手応え
  peel: .6, dot: .09, under: .05,           // つっぱり1pxあたり、1秒にはがれる量。ねばる粒、上に別の膜がのっている所での効き
  limit: 32, wetLimit: 1.3, stretch: 1.7, relax: .7, creak: .4, // 伸び始めるつっぱり（px）、ぬれているときの伸び、伸び始めてからちぎれるまでの秒数、力を抜いて戻るまでの秒数、ミシミシ鳴り出す割合
  seam: .07, seamLimit: .36,                 // すじを横切るときの、はがれる効きと、破れにくさ
  warn: .55, grab: 36, loose: 22,            // つっぱりを知らせ始める割合、端をつまめる距離、浮いた端の広さ
  drop: 24, soak: .6,                        // 1滴が広がる半径、しみる量
  rake: 24, lift: 6, liftDot: .07, liftWet: 1.5, // 耳かきで浮かせる: 広さ、ふちから浮く速さ、ねばる粒での効き、ぬれた所での効き
  wear: .12, wearSeam: .35, wearMid: .9, scrape: 2.4, // 耳かきですり減る速さ: 浮いた所、すじ、貼りついたまん中、雑にこすったとき
  sway: 2.5, swayMax: 42, rock: .5, reach: 80, // ピンセットでゆする: ゆれと数える幅（px）、これより大きいと伸びる、1回で浮く量、届く広さ
  steep: .55, steepTo: .45, steepDot: .2, // 液でふやける: 1秒に浮く量、ひとりでに浮く所まで（ふつう、ねばる粒）
  pop: 26, scrap: 20, dust: 8, // ぜんぶ浮いた膜がはがれるまでに引く長さ、粉いくつで1つに数えるか、その大きさ
  step: 9, crumbs: 5, mm: .042,              // 点の間隔、これより小さい残りは粉になって落ちる、1pxのミリ
};
const WRAP = { // 筒むき。穴のひと回りを覆うものを、回りながらはがす手応え。長さは、上からと同じ単位
  peel: 1.7, limit: 46, wetLimit: 1.35, slack: 4,     // つっぱり1あたり、1秒にはがれる長さ、白く伸び始めるつっぱり、ぬれた所での伸び、遊び
  stretch: 2.8, relax: .8, warn: .6, creak: .4,       // 伸び始めてからちぎれるまでの秒数、力を抜いて戻るまで、知らせ始める割合、ミシミシ鳴り出す割合
  uneven: [70, 150], sag: 52, sagRate: 1.3,           // となりより深く進むと重くなる幅、おくれた所がつられてはがれる差と速さ
  far: [45, .55], tail: [.06, 14], last: 2.2,         // これより長く引けば、深くても力が伝わる。のこりがこの割合を切ると、ひとりでにはがれる速さ、のこりが少ないときの速さ
  dot: .1, spot: 15,                                  // ねばる粒での効き、粒の大きさ
  grip: 46, wide: 1.55, cup: .6, cupSlip: 1.1,        // つまめる距離、吸引のつかむ広さ、吸引のはがす速さ、滑るまでの秒数
  rake: .5, rakeAt: 30, rakeFar: [30, 75], rakeIn: [30, 120, .3], // 耳かき: 1px動かして浮く長さ、届く幅、となりより深くは浮かせにくい、浮いた分が長くなるとじゃまになって効きが落ちる
  gentle: [25, 90], rough: [700, 1200], painFrom: 900, pain: 1.5, // 指の速さ（px/秒）。回りながらこするので、上からより速くてよい
  rock: 8, rockDot: 5, sway: 3, swayMax: 46,          // ゆすって1回に浮く長さ、粒の所、ゆれと数える幅、これより大きいと伸びる
  drop: 34, soakT: .7, steep: 16, run: 34, swab: 30, dab: 3, // 液: 広がる半径、しみるまでの秒数、ひとりでに浮く速さ、垂れる長さ。綿棒: 半径、1滴でぬらせる所の数
  tear: 38, pop: 20, haul: 3.4, slide: 620, lift: 24, worth: .06, // ちぎれる幅、抜け始めるまでに引く長さ、引いた長さに対して抜ける長さ、抜ける速さ、浮いた分の高さ、点の倍率（薄い膜より、ずっと大きいので）
};
const TURN = { into: .55, back: .5 };                              // 上からと断面が切り替わる秒数

// ── 耳の見た目（レベルごとに変える） ─────────────────────────
// skin と wall: ほほの色と、穴の壁の色。ほかの肌の色は、レベル1の色との比で決まる。hair: うしろの色、ear: 上から見た耳の輪郭、bend: 穴の曲がり、rib: 穴のでこぼこ（高さ、間隔）
type Look = { skin: string; wall: string; hair: string; ear?: 'long' | 'elf' | 'elephant'; ring?: boolean; bend: [number, number]; rib: [number, number] };
const LOOKS: Record<'plain' | 'baby' | 'tan' | 'old' | 'elf' | 'elephant' | 'moon', Look> = {
  plain: { skin: '#ffd0b6', wall: '#f4b89d', hair: '#5f484c', bend: [18, -30], rib: [4, 56] },
  baby: { skin: '#ffdcda', wall: '#fbbfc2', hair: '#d8ab72', bend: [10, 20], rib: [2, 70] },
  tan: { skin: '#d08f66', wall: '#c98560', hair: '#2f2a35', ring: true, bend: [-38, -22], rib: [5, 48] },
  old: { skin: '#efd2a4', wall: '#e3bd8b', hair: '#aeb2bb', ear: 'long', bend: [30, 26], rib: [6, 40] },
  elf: { skin: '#c4dcae', wall: '#a6c596', hair: '#6b4f86', ear: 'elf', bend: [-24, -44], rib: [7, 34] },
  elephant: { skin: '#b7bcc5', wall: '#c9a0a3', hair: '#7f8a86', ear: 'elephant', bend: [14, 16], rib: [5, 80] },
  moon: { skin: '#cdc6ec', wall: '#c0a5d2', hair: '#39466e', ear: 'long', bend: [16, -18], rib: [3, 62] },
};

// ── 中身の並び ─────────────────────────────────────────
// 大物の場所。z: 上から進んだときの深さ、a: 上から見て寄っている向き。形は遊ぶたびに変わり、plugs.js の makePlug が種（数）から作る
const SEATS = [{ z: 396, a: -2.3 }, { z: 892, a: -.62 }, { z: 1484, a: 2.5 }], SEATS5 = [{ z: 1150, a: -.62 }], SEATS4 = [{ z: 700, a: -2.3 }, { z: 1300, a: -.62 }], SEATS3 = [{ z: 560, a: -2.3 }, { z: 1330, a: -.62 }]; let PLUGS: PlacedPlug[] = [];
// 乾いた所とねばる所が入り組んだ大物。いまはどのレベルにも入れていない。しかけをその場で作ると解けないものが混ざるので、test/level2.mjs で流して合格した種だけを並べる
const KNOTS = [[1, 2, 7, 8, 11, 13, 14, 17, 18, 19, 21, 22], [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14], [303, 304, 307, 310, 316, 502, 504, 505, 507, 512, 513, 710, 711, 713, 715]], knot = (seed: number, i: number): Plug => ({ ...makePlug(seed, i, { weave: i, size: i ? 1 : 0 }), tune: { gooMelt: .75, pass: .22, flat: .9 }, tank: 13 });
// 曲がり角の大物（レベル4の入口の2つ目）。同じように、test/level3.mjs で流して合格した種だけを並べる
const HOOKS = [Array.from({ length: 20 }, (_, i) => i + 1), [7, 11, 12, 52, 53, 56, 106, 112, 118, 153, 155, 161, 164, 167]], hook = (seed: number, i: number): Plug => ({ ...makePlug(seed, i, { bend: i, size: i }), tune: { flat: .9, pluckWet: .25 }, tank: 6 });
// ねばりと曲がり角を合わせた大物。いまはどのレベルにも入れていない。test/level5.mjs で、4通りの道具の組のどれでも、まるごと抜けるものを選ぶ
const TANGLES = [1, 3, 5, 9, 12, 13, 28, 53], tangle = (seed: number): Plug => ({ ...makePlug(seed, 2, { bend: 2, size: 2 }), tune: { flat: .9, thin: .12 }, tank: 20 }); // 両側を細くすると、曲がり角だけのものより折れやすい
// かみ合った2つ（レベル4の奥）。test/level8.mjs で、いちばん短い解き方の手数を調べて選んだ種
const RINGS = [[7, 14, 23, 24, 39, 42, 54, 57, 58, 59, 66, 70, 77, 84, 98, 103, 104, 105, 115, 117], [126, 236, 323, 433, 520, 534, 678, 688, 709, 728, 771, 850]], ring2 = (seed: number, i: number): Plug => ({ ...makeTwins(seed, i), tank: 4 });
// ふくらむ大物。test/level7.mjs で流して合格した種だけを並べる
const SPONGES = [[3, 5, 6, 9, 10], [2, 3, 6, 11, 23, 32]], sponge = (seed: number, i: number): Plug => ({ ...makePlug(seed, i, { weave: 3 + i, size: 1 }), tune: { gooMelt: .75, pass: .16, flat: .95 }, tank: 12 }); // レベル4の入口の1つ目
const deal = (seed: number): PlacedPlug[] => { const r = rnd(seed % 2147483646 + 1); r(); const one = (a: number[]) => a[r() * a.length | 0]; return LEVELS[level - 1].seats.map(({ make, ...at }) => ({ ...make(seed, one), ...at })); };
const MM = .068, SIZES = ['', '大きい！', 'とんでもなく大きい！']; // 断面の長さを、見せる長さ（mm）に直す
// 小さいもの [向き, 深さ, 大きさ]。向きは右が0で時計回り。輪に並ぶと歯のように見えるので、片寄せて、大きさも散らす。16より大きいものは、雑にこすると割れる
type Spread = { a: number; z: number; films: FilmSpec[]; cap?: boolean; wrap?: number }; // 薄いもの。a と z は上からの場所。films は、あとに書いたものが上にのる。cap: いちばん奥の大物の頭にかぶさっているもの、wrap: 穴のひと回りを覆うもの（0 輪、1 筒、2 つきあたりの袋）
type Seat = { z: number; a: number; make: (seed: number, one: (seeds: number[]) => number) => Plug }; // 大物の場所と、作り方。one: 合格した種の一覧から1つ選ぶ
// レベル。1つごとに、新しい取り方が1つ出る。seats: 大物、sheets: 薄いもの、flakes: 小さいもの、tank: 液の量（滴）。大物がそれぞれの量を持っていれば、そちらを使う。大物を1つ取るたびに満タンに戻る。filmTank: 薄いもの1か所ごとの液の量（書かなければ、次の大物と同じ残りを使う）、bag: 選べるもちものの数、look: 耳の見た目
type Level = { name: string; seats: Seat[]; tank: number; filmTank?: number; sheets?: Spread[]; bag?: number; flakes: number[][]; look: Look; dam?: number }; // dam: 小さいものがせき止められている。1 入口に並んだ2つの大物のうしろ、2 特大のうしろ。どちらも、まとめてすくえる
// せき止められているもの（レベル4の入口と、レベル5の特大のうしろ）
const DAM = { jam: 44, far: 520, itch: 1.5, more: 20, behind: 26, room: 14, reach: 16, suck: 44 }; // 詰まっている小さいものの数、奥の大物の深さ、むずむずしている秒数、あとから来る数、特大のうしろにいる数、すくえる数、すくう広さ、吸う広さ
const LEVELS: Level[] = [
  { name: 'はじめての耳', tank: 20, look: LOOKS.plain, seats: [{ z: 396, a: -2.3, make: seed => makePlug(seed, 0) }, { z: 960, a: 2.5, make: seed => makePlug(seed, 2) }],
    flakes: [[1.9, 36, 13], [2.85, 196, 21], [1.2, 262, 10], [2.2, 652, 12], [.2, 706, 24], [1.4, 806, 14]] },
  { name: '薄い膜', tank: 13, filmTank: 6, look: LOOKS.baby, seats: [{ z: 1130, a: -.62, make: seed => makePlug(seed, 1) }],
    sheets: [{ a: 1.5, z: 330, films: [{ at: [0, 0], size: [88, 70], ends: 1, dots: 0, seams: 0 }] }, { a: 1.7, z: 780, films: [{ at: [0, -6], size: [122, 104], ends: 2, dots: 4, seams: 2 }] }, { a: 1.35, z: 1500, films: [{ at: [-34, 56], size: [108, 92], ends: 1, dots: 3, seams: 0 }, { at: [30, -62], size: [112, 90], ends: 2, dots: 3, seams: 2 }] }],
    flakes: [[2.5, 60, 13], [.7, 170, 20], [1.9, 520, 12], [2.6, 930, 21]] },
  { name: 'ずるずる', tank: 12, bag: 1, look: LOOKS.tan, seats: [{ z: 480, a: -2.3, make: seed => makeChain(seed, 0) }, { z: 1080, a: 2.5, make: seed => makeWind(seed) }],
    flakes: [[.7, 70, 20], [2.4, 170, 12], [1.7, 300, 11], [.4, 740, 23], [2.1, 880, 12]] },
  { name: 'せき止められた耳', tank: 12, bag: 1, dam: 1, look: { ...LOOKS.elf, bend: [16, 20], rib: [5, 60] }, flakes: [], seats: [{ z: 85, a: -2.25, make: (_, one) => ({ ...sponge(one(SPONGES[1]), 1), r: 47 }) }, { z: 86, a: .75, make: (_, one) => ({ ...hook(one(HOOKS[0]), 0), r: 50 }) }, { z: DAM.far, a: -.6, make: (_, one) => ring2(one(RINGS[1]), 1) }] },
  { name: 'ゾウの耳', tank: 10, filmTank: 10, bag: 1, dam: 2, look: LOOKS.elephant, seats: [{ z: 800, a: -.62, make: seed => makeGiant(seed, 1) }], sheets: [{ a: .5, z: 80, films: [], wrap: 1 }, { a: 2.1, z: 1480, films: [], wrap: 2 }], flakes: [] },
];
let level = 1, tank = 0, used = 0; const sip = () => { tank--; used++; }; // used: この回に使った液（滴）。液を減らすときは、必ず sip を使う

// ── 道具の強化 ─────────────────────────────────────────
// レベルを初めて取り終えるたびに、1つ選ぶ。数字を上げるだけにせず、持つと手の動かし方が変わるものにする。効く所は has('…') で書く。数字は GEAR。side、above、sheet は、上の数字に掛ける倍率。tank は液の量に掛ける
// 強化しなくても、どのレベルも考えれば解ける。強化しても、考えない引き方では抜けないことを test/gear.mjs で見る
type Times<K> = Partial<Record<keyof K, number>>;
type Gear = { id: string; tool: number; name: string; what: string; tank?: number; side?: Times<typeof SIDE>; above?: Times<typeof ABOVE>; sheet?: Times<typeof SHEET> }; // tool: どの道具の強化か（4 と 5 は、もちもの）
const GEARS: Gear[] = [
  { id: 'motor', tool: 1, name: '電動の耳かき', what: '当てているだけで、こすれる。動かさなくてよい' },
  { id: 'hold', tool: 2, name: 'はりつく吸盤', what: '指を離しても、引いたまま残る。ほかの道具を使える' },
  { id: 'spring', tool: 3, name: 'ばねのピンセット', what: '引いたまま指を止めると、ひとりでにゆすってほぐす' },
  { id: 'foam', tool: 0, name: '泡の液', what: '落ちた所で泡になり、待つほど広がる。量も少し多い', tank: 1.25 },
  { id: 'fork', tool: 1, name: '二股の耳かき', what: '断面で塊のまん中に当てると、両側を同時にこする' },
  { id: 'wide', tool: 2, name: '口の広い吸引', what: '上からの小さいものを、まわりごとまとめて吸う' },
];
// もちもの。液、耳かき、吸引、ピンセットの4つは、どのレベルでも必ず使える。それ以外を、レベルを始める前に選ぶ。いくつ持てるかは LEVELS の bag
const ITEMS: Gear[] = [
  { id: 'swab', tool: 4, name: '綿棒', what: 'ねらった所だけぬらせる。小さいものはまとめて取れる' },
  { id: 'light', tool: 5, name: '耳のライト', what: 'くっつき、割れやすい所、通れるこぶが透けて見える', above: { light: 1.4 } },
];
let bag: string[] = [], packing = false; // bag: 選んだもちもの、packing: 選んでいるところ
const OFFERS = [['motor', 'hold', 'foam'], ['spring', 'wide', 'motor', 'hold', 'foam']]; // 何回目に、どれを出すか。前から3つまで。次のレベルで手が変わるものだけを並べる。二股は、両側にすき間がある大物の前から。そのあとは、選ばなかったものが全部出る
const SWAB = { draw: 1.1, give: .6, load: .35, full: .7, calm: .45, near: 46, film: 30, soak: 1.8, spread: 36 }; // 綿棒: 1秒に吸うぬれ具合と、ぬらすぬれ具合、1滴でぬらせる量、ぬらせる上限、赤みが引く早さ、ふれる広さ。壁の正面では、なでる半径、しみる速さ、1滴でぬらせる量
const GEAR = { motor: 210, held: .62, fork: .6, forkUp: 60, forkDown: 90, bubble: 2.6, bubbleMax: 7, froth: .2, first: .65, frothFilm: .3, frothGrow: 9, rest: 70, twitch: .34, jolt: .08, shiver: .34, pin: 360, filmPull: .55, wide: 92 }; // 強化の効き方。電動: 指を止めていても出る速さ。はりつく吸盤: 手を離したときに残る力（滑る力に対する割合）。二股: 片側ずつの効きと、届く上下。泡: 1滴でもつ秒数、重ねたときの上限、1秒にしみる量、落ちた瞬間にしみる割合、薄いものにしみる量と広がる速さ。ばね: 止まっているとみなす速さ、ゆれる間隔、断面で1回にゆるむ量、ゾウの耳で勝手にゆする強さ。広い吸引: 届く広さ。pin: ずるずるを、手を離したまま引く力（糸は切れない）。filmPull: 薄い膜を、手を離したまま引く力（ちぎれる力に対する割合）
const has = (id: string) => path.gear.includes(id), mine = () => GEARS.filter(q => has(q.id)), carry = (id: string) => !packing && !!LEVELS[level - 1].bag && bag.includes(id); // carry: いま、もちものとして持っているか
const times = <K extends object>(base: K, key: 'side' | 'above' | 'sheet'): K => { const o = { ...base } as Record<string, number | number[]>; for (const q of [...mine(), ...ITEMS.filter(q => carry(q.id))]) for (const [k, v] of Object.entries(q[key] ?? {}) as [string, number][]) { const w = o[k]; o[k] = Array.isArray(w) ? w.map(n => n * v) : w * v; } return o as K; };
const PLAIN = { above: { ...ABOVE }, sheet: { ...SHEET } }, equip = () => { Object.assign(ABOVE, times(PLAIN.above, 'above')); Object.assign(SHEET, times(PLAIN.sheet, 'sheet')); }; // 断面の数字は、大物を開くときに掛ける
const more = () => mine().reduce((a, q) => a * (q.tank ?? 1), 1), rule = () => { const r = LEVELS[level - 1], k = more(); return k === 1 ? r : { ...r, tank: Math.round(r.tank * k), filmTank: r.filmTank && Math.round(r.filmTank * k) }; };
const full = () => { const b = above.next(), own = b && PLUGS[b.plug].tank; return own ? Math.round(own * more()) : rule().tank; }; // 満タンの量。次の大物が決める

// ── 共通 ─────────────────────────────────────────────
const clamp = (v: number, a: number, b: number) => v < a ? a : v > b ? b : v, lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const smooth = (a: number, b: number, v: number) => { v = clamp((v - a) / (b - a), 0, 1); return v * v * (3 - 2 * v); };
const TAU = Math.PI * 2, wrap = (a: number) => a - TAU * Math.round(a / TAU);
const rnd = (seed: number): Rand => { let s = seed; return () => (s = (s * 16807) % 2147483647) / 2147483647; };
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
let mode: 'above' | 'side' | 'film' = 'above', turn: Turn | null = null, tool = 1, phase: 'play' | 'end' = 'play', clock = 0, endT = 0, lag = 16; // mode: いま動かしている見え方、turn: 切り替わりの途中、lag: 1コマにかかった時間（ミリ秒）
let tray: Got[], fly: Flying[], tornAll: number, winces: number, broke: Why = '', slow = 0, hold = 0, hint = '', hintT = 0, nudge = -1, nudgeT = 0, finger: Finger | null = null;
const live = document.getElementById('live')!;
const say = (s: string, t = 3.2) => { hint = s; hintT = s ? t : 0; if (s) live.textContent = s; };
const dry = () => { if (hintT <= 0) say(above.bigs().length < 2 ? '液を使い切った。あとは、ほかの道具で取る' : '液を使い切った。次の大物までは、こすって、引いて取る', 3); };
// 点。大きさ（mm²）に、大物は長さ（mm）を、小さいものは40をかける。薄いものは、大きさの1.5乗に8をかける。割ると減るので、割って個数を増やしても得にならない
const points = (i: Got) => Math.round((i.kind === 'film' ? i.mm2 ** 1.5 * 8 * (i.worth ?? 1) : i.kind === 'big' ? i.area * MM * MM * i.mm * (i.worth ?? 1) : Math.PI * (i.r * MM) ** 2 * 40) / 10) * 10, yen = (n: number) => String(n).replace(/\B(?=(\d{3})+$)/g, ',');
const HIGH = 'mimihori.high5'; let gains: { x: number; y: number; t: number; s: string }[] = [], beat = false; // gains: 取った所に出す点、beat: 今回、そのレベルの最高点をこえた
const scores = (key: string): Record<string, number> => { try { const o = JSON.parse(localStorage.getItem(key)!) ?? {}; return Object.fromEntries(Object.entries(o).filter(([, v]) => Number.isFinite(v))) as Record<string, number>; } catch { return {}; } };
// レベルを5つにまとめる前の記録（high2、high3、clean、path2）は、書きかえずに残す。レベル1から3は中身が同じなので、そのまま引きつぐ
const inherit = (key: string, old: string) => { let has = false; try { has = localStorage.getItem(key) !== null; } catch {} return has ? scores(key) : Object.fromEntries(Object.entries(scores(old)).filter(([k]) => +k <= 3)); }, WAS = [scores('mimihori.high2'), scores('mimihori.high3')], highs = inherit(HIGH, 'mimihori.high2');
// レベルを並べ直す前の最高点。もとのレベル1はレベル1、もとの2と3はレベル4に見せる。前の版に戻しても使えるように、書きかえない
const OLD = scores('mimihori.high'), before = (lv: number) => lv === 1 ? OLD[1] ?? 0 : lv > 3 ? Math.max(...(lv === 4 ? [OLD[2], OLD[3], ...WAS.flatMap(o => [o[4], o[5]])] : WAS.flatMap(o => [o[6], o[7]])).map(n => n ?? 0)) : 0;
// どこまで進んだか。done: ここまでの次のレベルまで開いている、clear: 取り終えたレベル、owed: まだ選んでいない強化の数、gear: 選んだ強化。この端末にだけ残す
type Path = { done: number; clear: number[]; owed: number; gear: string[] };
const tidy = (o: Partial<Path>): Path => { const n = (v: unknown) => clamp(Math.floor(Number(v)) || 0, 0, LEVELS.length), done = n(o.done); return { done, clear: LEVELS.map((_, i) => i + 1).filter(k => Array.isArray(o.clear) ? o.clear.includes(k) && k <= done : k <= done), owed: n(o.owed), gear: GEARS.map(q => q.id).filter(id => Array.isArray(o.gear) && o.gear.includes(id)) }; };
const PATH = 'mimihori.path5'; let path: Path = (() => {
  try { const o = JSON.parse(localStorage.getItem(PATH)!); if (o) return tidy(o); } catch {}
  try { const o = JSON.parse(localStorage.getItem('mimihori.path2')!); if (o) { const q = tidy(o); return tidy({ ...q, done: Math.min(q.done, 4), clear: q.clear.filter(k => k <= 3) }); } } catch {} // 7つの並びだったとき。新しいレベル4と5は、まだ取り終えていない。開いていた所と強化は、そのまま
  let was = Object.keys(OLD).length > 0; try { was ||= +localStorage.getItem('mimihori.longest')! > 0; } catch {} return was ? tidy({ done: 3, clear: OLD[1] ? [1] : [], owed: OLD[1] ? 1 : 0 }) : tidy({}); // 並べ直す前は、いまのレベル1と4にあたるものを自由に選べた。閉じないように、4まで開けておく。始まりは、まだ取り終えていない所から
})();
const after = (lv: number) => lv < LEVELS.length ? lv + 1 : 0; // 次のレベル（なければ 0）
const savePath = () => { try { localStorage.setItem(PATH, JSON.stringify(path)); } catch {} }, opened = (n: number) => n <= path.done + 1, latest = () => LEVELS.findIndex((_, i) => !path.clear.includes(i + 1)) + 1 || LEVELS.length;
let picking: { to: number } | null = null, cand = ''; // picking: 強化を選んでいるところ（to: そのあと始めるレベル）、cand: 選びかけているもの
const GIFTS = [0, 1, 2, 3, 5, 6]; // 取り終えたレベルの数ごとの、もらえる強化の合計。最後のレベルの前に2つもらい、5つで6つともそろう
const offers = () => { const left = GEARS.filter(q => !has(q.id)), now = OFFERS[path.gear.length]?.map(id => left.find(q => q.id === id)).filter(q => !!q).slice(0, 3) ?? []; return now.length ? now : left; };
const climb = () => { if (path.clear.includes(level)) return; path.clear = [...path.clear, level].sort((a, b) => a - b); path.done = Math.max(path.done, level); path.owed = Math.max(path.gear.length + path.owed, GIFTS[path.clear.length]) - path.gear.length; savePath(); }; // 初めて取り終えた
const visit = (lv: number) => { if (path.owed) { picking = { to: lv }; cand = ''; } else reset(undefined, lv); }; // 選んでいない強化があれば、先にそれを選ぶ
const takeGear = () => { if (!picking || !offers().some(q => q.id === cand)) return; path = { ...path, owed: path.owed - 1, gear: [...path.gear, cand] }; savePath(); const q = GEARS.find(q => q.id === cand)!, { to } = picking; picking = null; snd.lifted(true); visit(to); if (!picking) say(`レベル${to}　${LEVELS[to - 1].name}。${q.name}を持った`, 4); };
const total = () => tray.reduce((a, i) => a + points(i), 0);
// ボーナス。取れたものの点（total）はそのまま土台に残し、終わりの画面で4つを足す。どれも「この回に出た耳くそを、ぜんぶまるごと取ったときの点」（peak）に対する割合なので、運で大きさが変わっても、腕の分は同じ重さになる
// 割って得をしないように: 早さは、1つも割らず、破らなかったときだけ付く。きれいさは、割ると土台と一緒に減る。確かめ方は test/bonus.mjs
const BONUS = { clean: .3, calm: .15, tank: .1, quick: .05, from: .5, winces: 4, late: 2.5 }; // 重さ（peak に対する割合）、きれいさが付き始める率、何回ビクッとさせたら0か、目安の何倍の時間で0か
const PAR = { flake: 3, heap: .45, film: 14, seam: 8, wrap: [24, 45, 45], big: 20, stick: 1.2, hump: 4, twin: 32, bead: 2, wind: 30, patch: 2.6, deep: 1 / 90 }; // 早さの目安（秒）。小さいもの1つ、まとめてすくえる小さいもの1つ、薄いもの1枚、すじや粒のあるもの、ひと回りを覆うもの（輪、筒、袋）、大物1つ、くっつき1つ、黒いこぶ1つ、かみ合った1組、つながったつぶ1つ、ゾウの耳のくっつき1段、進む深さ
let born: number[] = [], spent = 0, begun = false; // born: はじめに出た小さいものの点、spent: 遊んだ秒数（切り替わりと、選んでいるあいだは数えない）、begun: はじめてふれたか
type Line = { name: string; note: string; gain: number }; // 終わりの画面の1行
type Tally = { base: number; peak: number; rate: number; lines: Line[]; sum: number; whole: boolean };
const sheetsIn = () => (rule().sheets ?? []).reduce((a, q) => a + (q.wrap === undefined ? q.films.length : 1), 0); // 薄いものの枚数。ひと回りを覆うものは1枚
const mostOf = (i: Sheet) => i.wrap === undefined ? film.most(i).map(mm2 => ({ kind: 'film', mm2 }) as FilmPiece) : [{ kind: 'film', mm2: tube.most(i), worth: WRAP.worth } as FilmPiece]; // 薄いものを、1枚のまま取ったとき
const allWhole = () => tray.filter(i => i.kind === 'big').length === PLUGS.reduce((a, p) => a + (p.twins?.length ?? 1), 0) && tray.filter(i => i.kind === 'film' && i.whole).length === sheetsIn();
const best1 = (p: Plug) => { const one = (area: number, mm: number, worth = 1) => points({ kind: 'big', area, mm, worth } as Piece); return p.twins ? p.twins.reduce((a, t) => { const q = sizeOf(t.t.map((w, i) => ({ w: Math.max(6, w / 2), step: i < t.t.length - 1 ? 24 : 0 }))); return a + one(q.area, Math.round(q.len * MM), 5); }, 0) : p.chain ? one(...chain.most(p)) : p.wind ? one(...wind.most(p)) : one(p.area!, Math.round(p.len! * MM), p.giant ? giant.worth(p) : 1); }; // その大物を、まるごと取ったときの点
const peak = () => born.reduce((a, n) => a + n, 0) + PLUGS.reduce((a, p) => a + best1(p), 0) + above.sheets().flatMap(mostOf).reduce((a, i) => a + points(i), 0);
const ration = () => { const r = LEVELS[level - 1]; return PLUGS.reduce((a, p) => a + (p.tank ?? r.tank), 0) + (r.filmTank ?? 0) * (r.sheets?.length ?? 0); }; // この回にもらえる液。強化で増えた分は数えないので、強化した人だけが得をすることはない
const par = () => { const r = LEVELS[level - 1], films = (r.sheets ?? []).flatMap(q => q.films); return Math.round(PLUGS.reduce((a, p) => a + (p.twins ? PAR.twin : p.chain ? PAR.big / 2 + p.chain * PAR.bead / 2 : p.wind ? PAR.wind : p.giant ? PAR.big / 2 + (p.giant > 1 ? 16 : 8) * PAR.patch / 2 : PAR.big + p.stick.length * PAR.stick + (p.humps?.length ?? 0) * PAR.hump), 0) + films.reduce((a, f) => a + PAR.film + (f.seams || f.dots ? PAR.seam : 0), 0) + born.length * (r.dam ? PAR.heap : PAR.flake) + Math.max(PLUGS.at(-1)?.z ?? 0, ...(r.sheets ?? []).map(q => q.z)) * PAR.deep + (r.sheets ?? []).reduce((a, q) => a + (q.wrap === undefined ? 0 : PAR.wrap[q.wrap]), 0)); }; // 丁寧に取ったときの目安の秒数
const tally = (hand = { used, spent, winces }): Tally => { // hand: 使った液、遊んだ秒数、痛がらせた回数。確認のときだけ、別の値を渡す
  const base = total(), top = Math.max(1, peak()), whole = allWhole(), rate = Math.min(1, base / top), give = (k: number, v: number) => Math.round(top * k * clamp(v, 0, 1) / 10) * 10, all = ration(), left = Math.max(0, all - hand.used), goal = par(), sec = Math.round(hand.spent), neat = clamp((rate - BONUS.from) / (1 - BONUS.from), 0, 1); // neat: きれいさの分。余った液にも掛けて、液を使わずに割った人が得をしないようにする
  const lines: Line[] = [
    { name: 'きれいに取れた率', note: `${Math.floor(rate * 100)}%`, gain: give(BONUS.clean, neat) },
    { name: '痛がらせた回数', note: `${hand.winces}回`, gain: give(BONUS.calm, 1 - hand.winces / BONUS.winces) },
    { name: '余った液', note: `${all}滴のうち ${left}滴`, gain: give(BONUS.tank, neat * left / all) },
    { name: '早さ', note: whole ? `${clockText(sec)}（目安 ${clockText(goal)}）` : 'ぜんぶまるごとのときだけ付く', gain: whole ? give(BONUS.quick, (BONUS.late - hand.spent / goal) / (BONUS.late - 1)) : 0 },
  ];
  return { base, peak: top, rate, lines, sum: base + lines.reduce((a, l) => a + l.gain, 0), whole };
};
const clockText = (s: number) => s < 60 ? `${s}秒` : `${s / 60 | 0}分${String(s % 60).padStart(2, '0')}秒`;
// 記録。ボーナスを足した点（top5）、率（clean5）、ボーナスなしの点（high5）
const TOPS = 'mimihori.top5', CLEAN = 'mimihori.clean5', tops = inherit(TOPS, 'mimihori.high3'), cleans = inherit(CLEAN, 'mimihori.clean'); let sums: Tally | null = null; // sums: この回の結果
const keepBest = (key: string, o: Record<string, number>, n: number) => { const was = o[level] ?? 0; if (n > was) { o[level] = n; try { localStorage.setItem(key, JSON.stringify(o)); } catch {} } return n > was && was > 0; };
const settle = () => { sums = tally(); keepBest(HIGH, highs, sums.base); keepBest(CLEAN, cleans, Math.floor(sums.rate * 100)); beat = keepBest(TOPS, tops, sums.sum); lap(sums); };
// 総合。5つのレベルを通した点の合計。途中でやめても、続きから数える。やり直したレベルは、良いほうの点にする。通しで遊び直すと決めて、レベル1を取り終えたときに、新しく数え始める
type Leg = { n: number; p?: number }; // n: 点、p: 取れる最高の点に対する割合
const TOUR = 'mimihori.tour5', tour: { now: Record<string, Leg>; best: number; anew: boolean } = (() => { try { const o = JSON.parse(localStorage.getItem(TOUR)!); if (o) return { now: Object.fromEntries(Object.entries((o.now ?? {}) as Record<string, Leg>).filter(([k, v]) => +k >= 1 && +k <= LEVELS.length && Number.isFinite(v?.n))), best: Number.isFinite(o.best) ? o.best : 0, anew: !!o.anew }; } catch {} return { now: Object.fromEntries([1, 2, 3].flatMap(k => { const n = tops[k] ?? highs[k]; return n ? [[k, { n }]] : []; })), best: 0, anew: false }; })(); let record = false, ledger = false, ledgerT = 0; // record: 総合の最高点をこえた、ledger: 総合の画面を出している
const saveTour = () => { try { localStorage.setItem(TOUR, JSON.stringify(tour)); } catch {} }, legs = () => LEVELS.map((_, i) => tour.now[i + 1]), full5 = () => legs().every(Boolean), grand = () => legs().reduce((a, q) => a + (q?.n ?? 0), 0);
const lap = (r: Tally) => { if (tour.anew && level === 1) { tour.now = {}; tour.anew = false; } const was = tour.now[level]; if (!was || r.sum > was.n) tour.now[level] = { n: r.sum, p: Math.min(1, r.sum / (r.peak * (1 + BONUS.clean + BONUS.calm + BONUS.tank + BONUS.quick))) }; record = full5() && grand() > tour.best; const first = !tour.best; if (record) tour.best = grand(); if (first) record = false; saveTour(); };
const hero = (i: Got) => i.kind === 'big' && (i.whole || !!i.long); // まるごと抜けた大物と、切れても長くつながって出たもの。大きく見せる
const toTray = (i: Got, x: number, y: number, quiet = false) => { if (!hero(i) && !quiet) gains.push({ x: clamp(x, 40, W - 40), y: Math.max(y, 150), t: 0, s: `${i.kind === 'film' && i.whole ? i.round ? 'まるごと ' : '1枚のまま ' : ''}+${yen(points(i))}` }); i.slot = [...tray, ...fly.map(f => f.i)].filter(o => (o.kind === 'flake') === (i.kind === 'flake')).length; fly.push({ i, t: 0, x, y, wait: hero(i) ? present(i as Piece) : 0 }); }; // 取れたものが、ティッシュへ飛んでいく

// 大物がまるごと取れたら、ティッシュに置いて長さを見せる。これまでで一番長いものは、この端末にだけ残す
const KEY = 'mimihori.longest'; let show: { i: Piece; t: number; d: number; record: boolean } | null = null, fresh = false, best = (() => { try { return Math.max(0, Math.min(999, +localStorage.getItem(KEY)! || 0)); } catch { return 0; } })(), mark = best; // mark: この回を始めたときの記録、fresh: 今回、それをこえた
const sizeText = (i: Piece, k = 1) => i.cm ? `${Math.round(i.cm * k)}cm` : `${Math.round(i.mm * k)}mm`; // cm: 目もりのちがう、ゾウの耳のもの
const present = (i: Piece) => { const d = calm ? 1.5 : [1.35, 1.65, 2.1][i.grade], top = !i.cm && i.mm > best, record = top && mark > 0; if (top) { best = i.mm; try { localStorage.setItem(KEY, best as unknown as string); } catch {} } if (record) fresh = true; show = { i, t: 0, d, record }; snd.big(i.grade, show.record); live.textContent = `${SIZES[i.grade]}${sizeText(i)}${show.record ? '。これまでで一番長い' : ''}`; return d; };

const cv = document.getElementById('c') as HTMLCanvasElement, screen = cv.getContext('2d')!; let g = screen;
let W = 390, H = 844, U = 1, DPR = 1;

// ── 描く手間を省く ───────────────────────────────────────
// 描く命令を1コマ分ためて、前と見比べる。全部同じなら何も塗らない。変わらない段は、塗り終えた絵を使い回す。命令そのものを比べるので、絵を変えても、ここは直さなくてよい
// 段は mark で区切る。clip の途中では区切らない。ためられない描き方（影のぼかしなど）は live で、その場で描く
// 決まりと確かめ方は docs/drawing.md
const BACK = 0, BODY = 1, TOP = 2, HEAD = 3, AIR = 4, FOOT = 5; // 下から順に: 耳と壁、耳垢、道具と光、画面の上側、動く部品、道具の台
const NEAR = .01, FINE = 3e-5; // 同じとみなす差（px）と、倍率や角度の差
type Row = unknown[]; // 命令の並び。[命令, 続く数, 値…] のくり返し
type Shade = { at: number[]; stops: (number | string)[]; addColorStop(t: number, c: string): void };
type Sheaf = { c: HTMLCanvasElement; p: CanvasRenderingContext2D; row: Row; under: number; ver: number; x: number; y: number }; // 塗り終えた段の絵。row: 塗った命令、under: 下の段の絵の番号、x と y: 画面のどこに置くか
type Box = [x0: number, y0: number, x1: number, y1: number]; // 画面の中の範囲
type Strip = { now: Row; shown: Row; saves: number; still: number; box: Box | null; wasBox: Box | null; wasLive: boolean; live: (() => void) | null; sheaf: Sheaf | null };
const inkOf = new WeakMap<object, number>(), inked = (c: object) => { inkOf.set(c, (inkOf.get(c) ?? 0) + 1); }; // 中身を描きかえた絵は、同じ絵でも別のものとみなす
const PROPS = ['fillStyle', 'strokeStyle', 'lineWidth', 'lineCap', 'lineJoin', 'globalAlpha', 'font', 'textAlign', 'textBaseline', 'imageSmoothingEnabled', 'globalCompositeOperation', 'shadowColor', 'shadowBlur', 'shadowOffsetX', 'shadowOffsetY'] as const;
const CALLS = ['beginPath', 'moveTo', 'lineTo', 'quadraticCurveTo', 'bezierCurveTo', 'arc', 'arcTo', 'ellipse', 'rect', 'closePath', 'fill', 'stroke', 'clip', 'fillRect', 'fillText', 'strokeText', 'drawImage', 'save', 'restore', 'translate', 'scale', 'rotate', 'transform', 'setTransform'] as const;
const SET = 100, SHADE = 200, PLAY = 300, [FILL, LINE, WRITE, ALPHA] = [1 | 1 << 5 | 31 << 10, 2 | 4 | 8 | 16 | 1 << 5 | 31 << 10, 7 << 6, 1 << 5 | 1 << 9 | 31 << 10]; // 命令の番号と、塗る前に要る設定
const call = (n: typeof CALLS[number]) => CALLS.indexOf(n), [C_SCALE, C_ROTATE, C_TRANSFORM, C_MATRIX] = [call('scale'), call('rotate'), call('transform'), call('setTransform')];
const reel = (() => {
  const strips: Strip[] = Array.from({ length: 6 }, () => ({ now: [], shown: [], saves: 0, still: 0, box: null, wasBox: null, wasLive: false, live: null, sheaf: null }));
  let row: Row = [], at = BACK, order: number[] = [], was: number[] = [], stale = true, epoch = 0, reuse = true, inner = false, kept = false, offX = 0, offY = 0; // stale: 次は必ず塗る、epoch: 字の形が変わるたびに増やす、inner: 部品をためているところ
  let V: unknown[] = ['#000000', '#000000', 1, 'butt', 'miter', 1, '10px sans-serif', 'start', 'alphabetic', true, 'source-over', 'rgba(0, 0, 0, 0)', 0, 0, 0], set = 0, m = [1, 0, 0, 1, 0, 0], clipped = false, depth = 0, stack: { V: unknown[]; set: number; m: number[]; clipped: boolean }[] = [];
  const put = (k: number, ...a: unknown[]) => { row.push(k, a.length, ...a); }, isShade = (v: unknown): v is Shade => typeof v === 'object' && v !== null && 'stops' in v;
  const putProp = (i: number) => { const v = V[i]; set |= 1 << i; if (isShade(v)) put(SHADE + i, v.at.length, ...v.at, ...v.stops); else put(SET + i, v); }; // グラデーションは、中身を並べて比べる
  const need = (mask: number) => { if (inner) return; let left = mask & ~set; for (let i = 0; left; i++, left >>= 1) if (left & 1) putProp(i); }; // 前の段で決めたままの設定を使うときだけ、書き足す
  const turnBy = (a: number, b: number, c: number, d: number, e: number, f: number) => { const [A, B, C, D, E, F] = m; m = [A * a + C * b, B * a + D * b, A * c + C * d, B * c + D * d, A * e + C * f + E, B * e + D * f + F]; };
  const shade = (...a: number[]): Shade => { const stops: (number | string)[] = []; return { at: a, stops, addColorStop(t, c) { stops.push(t, c); } }; };
  const pen: Record<string, unknown> = {
    save() { stack.push({ V: V.slice(), set, m, clipped }); depth++; put(17); },
    restore() { const q = stack.pop(); if (!q) return; ({ V, m, clipped } = q); if (depth > 0) { depth--; set = q.set; put(18); } else { set = 0; put(C_MATRIX, ...m); } }, // 段をまたいで戻すときは、位置だけを書き直す
    translate(x: number, y: number) { turnBy(1, 0, 0, 1, x, y); put(19, x, y); }, scale(x: number, y: number) { turnBy(x, 0, 0, y, 0, 0); put(C_SCALE, x, y); }, rotate(a: number) { const c = Math.cos(a), s = Math.sin(a); turnBy(c, s, -s, c, 0, 0); put(C_ROTATE, a); },
    transform(a: number, b: number, c: number, d: number, e: number, f: number) { turnBy(a, b, c, d, e, f); put(C_TRANSFORM, a, b, c, d, e, f); }, setTransform(...a: number[]) { m = a; put(C_MATRIX, ...a); },
    fill() { need(FILL); put(10); }, stroke() { need(LINE); put(11); }, clip() { clipped = true; put(12); }, fillRect(...a: number[]) { need(FILL); put(13, ...a); },
    fillText(...a: unknown[]) { need(FILL | WRITE); put(14, epoch, ...a); }, strokeText(...a: unknown[]) { need(LINE | WRITE); put(15, epoch, ...a); }, drawImage(c: object, ...a: number[]) { need(ALPHA); put(16, inkOf.get(c) ?? 0, c, ...a); },
    createLinearGradient: shade, createRadialGradient: shade,
  };
  CALLS.slice(0, 10).forEach((name, k) => { pen[name] = (...a: number[]) => { put(k, ...a); }; });
  PROPS.forEach((name, i) => Object.defineProperty(pen, name, { get: () => V[i], set(v: unknown) { if (V[i] === v && set & 1 << i && !isShade(v)) return; V[i] = v; putProp(i); } }));
  const same = (a: Row, b: Row) => { // 数は、目に見えない差なら同じとみなす
    if (a.length !== b.length) return false;
    for (let i = 0; i < a.length;) { const k = a[i] as number, n = a[i + 1] as number; if (b[i] !== k || b[i + 1] !== n) return false; const tight = k === C_SCALE || k === C_ROTATE || k === C_TRANSFORM || k === SET + 5; i += 2; for (let j = 0; j < n; j++, i++) { const p = a[i], q = b[i]; if (p === q) continue; if (typeof p !== 'number' || typeof q !== 'number' || !(Math.abs(p - q) < (tight || k === C_MATRIX && j < 4 ? FINE : NEAR))) return false; } } return true;
  };
  const play = (p: CanvasRenderingContext2D, r: Row) => { const q = p as unknown as Record<string, unknown> & Record<string, (...a: unknown[]) => void>; // ためた命令を、本物に流す
    for (let i = 0; i < r.length;) { const k = r[i] as number, n = r[i + 1] as number, o = i + 2; i = o + n;
      switch (k) {
        case 0: p.beginPath(); break; case 1: p.moveTo(r[o] as number, r[o + 1] as number); break; case 2: p.lineTo(r[o] as number, r[o + 1] as number); break; case 3: p.quadraticCurveTo(r[o] as number, r[o + 1] as number, r[o + 2] as number, r[o + 3] as number); break;
        case 9: p.closePath(); break; case 10: p.fill(); break; case 11: p.stroke(); break; case 14: case 15: case 16: q[CALLS[k]](...r.slice(o + 1, i)); break; case PLAY: p.save(); play(p, r[o] as Row); p.restore(); break; case C_MATRIX: p.setTransform(r[o] as number, r[o + 1] as number, r[o + 2] as number, r[o + 3] as number, (r[o + 4] as number) - offX, (r[o + 5] as number) - offY); break;
        default: if (k < SET) q[CALLS[k]](...r.slice(o, i)); else if (k < SHADE) q[PROPS[k - SET]] = r[o] as never; else { const c = r[o] as number, a = r.slice(o + 1, o + 1 + c) as number[], l = c === 4 ? p.createLinearGradient(a[0], a[1], a[2], a[3]) : p.createRadialGradient(a[0], a[1], a[2], a[3], a[4], a[5]); for (let j = o + 1 + c; j < i; j += 2) l.addColorStop(r[j] as number, r[j + 1] as string); q[PROPS[k - SHADE]] = l as never; }
      } } };
  const reach = (r: Row, b: Box = [1e9, 1e9, -1e9, -1e9], M = [1, 0, 0, 1, 0, 0]): Box => { // 命令がふれる範囲。大きめに見積もる
    let q = M, wide = 1, miter = 1, px = 20, px0 = 1e9, py0 = 1e9, px1 = -1e9, py1 = -1e9; const kept: number[][] = [];
    const to = (x: number, y: number, e = 0) => { const X = q[0] * x + q[2] * y + q[4], Y = q[1] * x + q[3] * y + q[5], E = e * Math.max(Math.abs(q[0]) + Math.abs(q[2]), Math.abs(q[1]) + Math.abs(q[3])); px0 = Math.min(px0, X - E); py0 = Math.min(py0, Y - E); px1 = Math.max(px1, X + E); py1 = Math.max(py1, Y + E); };
    const add = (e: number) => { const E = e * Math.max(Math.abs(q[0]) + Math.abs(q[2]), Math.abs(q[1]) + Math.abs(q[3])) + 2; if (px0 <= px1) { b[0] = Math.min(b[0], px0 - E); b[1] = Math.min(b[1], py0 - E); b[2] = Math.max(b[2], px1 + E); b[3] = Math.max(b[3], py1 + E); } }, clear = () => { px0 = py0 = 1e9; px1 = py1 = -1e9; }, all = () => { b[0] = b[1] = 0; b[2] = cv.width; b[3] = cv.height; };
    const by = (a: number, c: number, d: number, e: number, f: number, h: number) => { const [A, B, C, D, E, F] = q; q = [A * a + C * c, B * a + D * c, A * d + C * e, B * d + D * e, A * f + C * h + E, B * f + D * h + F]; };
    for (let i = 0; i < r.length;) { const k = r[i] as number, n = r[i + 1] as number, o = i + 2; i = o + n; const v = (j: number) => r[o + j] as number;
      if (k === 0) clear(); else if (k < 5) for (let j = 0; j < n; j += 2) to(v(j), v(j + 1)); else if (k === 5) to(v(0), v(1), v(2)); else if (k === 6) { to(v(0), v(1)); to(v(2), v(3)); } else if (k === 7) to(v(0), v(1), Math.max(v(2), v(3))); else if (k === 8) { to(v(0), v(1)); to(v(0) + v(2), v(1)); to(v(0), v(1) + v(3)); to(v(0) + v(2), v(1) + v(3)); }
      else if (k === 10) add(0); else if (k === 11) add(wide * (miter ? 5 : .75)); else if (k === 13 || k === 16) { const d = k === 13 ? [v(0), v(1), v(2), v(3)] : [v(n - 4), v(n - 3), v(n - 2), v(n - 1)]; if (k === 16 && n < 6) all(); else { clear(); for (const x of [0, d[2]]) for (const y of [0, d[3]]) to(d[0] + x, d[1] + y); add(0); clear(); } }
      else if (k === 14 || k === 15) { clear(); const t = (String(r[o + 1]).length + 1) * px * 1.2; to(v(2) - t, v(3) - px); to(v(2) + t, v(3) + px); add(wide * 5); clear(); }
      else if (k === 17) kept.push([...q, wide, miter, px]); else if (k === 18) { const z = kept.pop()!; q = z.slice(0, 6); [wide, miter, px] = z.slice(6); } else if (k === 19) by(1, 0, 0, 1, v(0), v(1)); else if (k === C_SCALE) by(v(0), 0, 0, v(1), 0, 0); else if (k === C_ROTATE) { const c = Math.cos(v(0)), s = Math.sin(v(0)); by(c, s, -s, c, 0, 0); } else if (k === C_TRANSFORM) by(v(0), v(1), v(2), v(3), v(4), v(5)); else if (k === C_MATRIX) q = [0, 1, 2, 3, 4, 5].map(v);
      else if (k === SET + 2) wide = v(0); else if (k === SET + 4) miter = r[o] === 'miter' ? 1 : 0; else if (k === SET + 6) px = parseFloat(/([\d.]+)px/.exec(String(r[o]))?.[1] ?? '99'); else if (k === SET + 12 && v(0) > 0) { all(); return b; } else if (k === PLAY) reach(r[o] as Row, b, q); } return b;
  };
  const run = (p: CanvasRenderingContext2D, k: number) => { const s = strips[k]; p.save(); p.setTransform(1, 0, 0, 1, 0, 0); if (s.live) { const old = g; g = p; s.live(); g = old; } else { play(p, s.now); for (let i = 0; i < s.saves; i++) p.restore(); } p.restore(); };
  let box: Box = [0, 0, 1e9, 1e9]; // いま塗る範囲
  const lay = (p: CanvasRenderingContext2D, s: Strip) => { // 塗り終えた絵を置く
    const { c, x, y } = s.sheaf!, X = Math.max(x, box[0]), Y = Math.max(y, box[1]), w = Math.min(x + c.width, box[2]) - X, h = Math.min(y + c.height, box[3]) - Y; if (w <= 0 || h <= 0) return;
    p.save(); p.setTransform(1, 0, 0, 1, 0, 0); p.globalAlpha = 1; p.drawImage(c, X - x, Y - y, w, h, X, Y, w, h); p.restore();
  };
  const underOf = (k: number) => k === BODY ? strips[BACK].sheaf!.ver : 0, fits = (k: number): boolean => { const f = strips[k].sheaf; return !!f && !strips[k].live && f.ver > 0 && same(strips[k].now, f.row) && (k !== BODY || fits(BACK) && f.under === underOf(k)); };
  const trim = (b: Box): Box => { const x = Math.max(0, Math.floor(b[0])), y = Math.max(0, Math.floor(b[1])); return [x, y, Math.max(x + 1, Math.min(cv.width, Math.ceil(b[2]))), Math.max(y + 1, Math.min(cv.height, Math.ceil(b[3])))]; }; // 画面からはみ出した分を落とす
  let ver = 0; const keep = (k: number) => { // 段を1枚の絵に塗っておく。BODY は、下の BACK も重ねた絵にする
    const s = strips[k]; if (!s.sheaf) { const c = document.createElement('canvas'); s.sheaf = { c, p: c.getContext('2d')!, row: [], under: 0, ver: 0, x: 0, y: 0 }; } const f = s.sheaf, b: Box = k > TOP ? trim(reach(s.now)) : [0, 0, cv.width, cv.height], w = b[2] - b[0], h = b[3] - b[1]; f.x = b[0]; f.y = b[1]; if (f.c.width !== w || f.c.height !== h) { f.c.width = w; f.c.height = h; } else if (k > TOP) { f.p.setTransform(1, 0, 0, 1, 0, 0); f.p.clearRect(0, 0, f.c.width, f.c.height); }
    if (k === BODY) lay(f.p, strips[BACK]); offX = f.x; offY = f.y; run(f.p, k); offX = offY = 0; f.row = s.now; f.under = underOf(k); f.ver = ++ver;
  };
  const settled = (k: number) => reuse && !strips[k].live && strips[k].still > 1; // 2コマ続けて同じなら、しばらく変わらないとみなす
  return {
    pen: pen as unknown as CanvasRenderingContext2D, get on() { return g === this.pen; },
    start() { order = [BACK]; at = BACK; row = []; strips[BACK].live = null; strips[BACK].box = null; stack = []; depth = 0; set = 0; clipped = false; V[5] = 1; g = this.pen; },
    mark(k: number) { if (!this.on || inner) return; if (clipped) throw Error('clip の途中では、段を区切れない'); if (k <= at) throw Error('段は、下から順に1回ずつ'); this.close(); at = k; order.push(k); row = []; depth = 0; set = 0; strips[k].live = strips[k].box = null; put(C_MATRIX, ...m); },
    close() { const s = strips[at]; if (kept) { kept = false; s.now = s.shown; return; } s.now = row; s.saves = depth; },
    live(k: number, f: () => void, area?: number[]) { this.mark(k); const [a, b, c, d, x, y] = m, s = strips[k]; s.live = () => { g.setTransform(a, b, c, d, x, y); f(); }; if (area) s.box = [area[0] * a + x, area[1] * d + y, area[2] * a + x, area[3] * d + y]; }, // その場で描く段。area: ふれる範囲（書かなければ画面全体）
    memo(o: object & { row?: Row }, f: () => void) { // 二度と変わらない部品。命令を1回だけ作って、覚えておく
      if (!this.on || inner) { f(); return; } if (!o.row) { const out = row, keepSet = set, keepV = V.slice(), d = depth; row = []; set = 0; inner = true; f(); inner = false; o.row = row; row = out; set = keepSet; V = keepV; depth = d; } need(FILL | LINE | WRITE | ALPHA); put(PLAY, o.row);
    },
    show() { // ためた1コマを見比べて、変わった所だけを塗る
      this.close(); g = screen; const fresh = stale || !reuse || order.length !== was.length || order.some((k, i) => k !== was[i]), eq = order.map(k => { const s = strips[k]; return !fresh && !s.live && !s.wasLive && same(s.now, s.shown); }); let low = true;
      order.forEach((k, i) => { const s = strips[k]; s.still = eq[i] && (k > BODY || low) ? s.still + 1 : 0; if (k <= BODY) low &&= eq[i]; }); if (!fresh && eq.every(Boolean)) return;
      box = [0, 0, cv.width, cv.height]; const has = (k: number) => order.includes(k); let from = reuse && has(BODY) && fits(BODY) ? BODY : reuse && fits(BACK) ? BACK : -1;
      if (from < BACK && settled(BACK)) { keep(BACK); from = BACK; } if (from === BACK && has(BODY) && settled(BODY)) { keep(BODY); from = BODY; }
      const flat = order.map(k => k > from && k >= HEAD && k !== AIR && reuse && (fits(k) || settled(k) && (keep(k), true)));
      if (!fresh && eq[0] && order.every(k => strips[k].live ? strips[k].box && strips[k].wasBox : !strips[k].wasLive)) { // 変わった段の、前と今がふれる範囲だけを塗る。BACK は画面の全部を塗るので、変わったら全部
        const b: Box = [1e9, 1e9, -1e9, -1e9], join = (q: Box) => { b[0] = Math.min(b[0], q[0]); b[1] = Math.min(b[1], q[1]); b[2] = Math.max(b[2], q[2]); b[3] = Math.max(b[3], q[3]); };
        order.forEach((k, i) => { const s = strips[k]; if (eq[i]) return; if (s.live) { join(s.box!); join(s.wasBox!); } else { reach(s.now, b); reach(s.shown, b); } }); box = trim(b);
      }
      screen.save(); screen.setTransform(1, 0, 0, 1, 0, 0); screen.beginPath(); screen.rect(box[0], box[1], box[2] - box[0], box[3] - box[1]); screen.clip(); if (from >= 0) lay(screen, strips[from]);
      order.forEach((k, i) => { const s = strips[k]; if (k > from) { if (flat[i]) lay(screen, s); else run(screen, k); } if (!eq[i]) s.shown = s.now; s.wasBox = s.live ? s.box : null; s.wasLive = !!s.live; }); screen.restore(); was = order; stale = false;
    },
    hold() { const s = strips[BACK]; if (stale || at !== BACK || s.live || s.wasLive || !s.shown.length) return false; kept = true; return true; }, // BACK を、前のコマのままにする。次の mark までに描いたものは捨てる
    dirty() { stale = true; epoch++; for (const s of strips) if (s.sheaf) s.sheaf.ver = 0; }, // 画面の大きさや字の形が変わったら、全部塗り直す
    set reuse(v: boolean) { reuse = v; stale = true; },
  };
})();
const hex = (h: string) => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)), toHex = (p: number[]) => '#' + p.map(v => Math.round(clamp(v, 0, 255)).toString(16).padStart(2, '0')).join('');
const mix = (a: string, b: string, t: number) => { const p = hex(a), q = hex(b); return toHex(p.map((v, i) => lerp(v, q[i], t))); };
// base を to に置きかえたとき、c がどの色になるか。base より明るい色は白へ寄せ、暗い色は同じ割合で暗くする
const shift = (c: string, base: string, to: string) => { const p = hex(c), q = hex(base), light = (p[1] + p[2] - q[1] - q[2]) / (510 - q[1] - q[2]); return light > 0 ? mix(to, '#ffffff', light) : toHex(hex(to).map((v, i) => v * p[i] / q[i])); };
let tones: { look: Look; skin: Map<string, string>; wall: Map<string, string> } | null = null; // 見た目に合わせて直した色。見た目が変わったら作り直す
const dyed = (c: string, on: 'skin' | 'wall') => { const { look } = LEVELS[level - 1]; if (tones?.look !== look) tones = { look, skin: new Map(), wall: new Map() }; let v = tones[on].get(c); if (!v) { v = shift(c, LOOKS.plain[on], look[on]); tones[on].set(c, v); } return v; }, tint = (c: string) => dyed(c, 'skin'), deepTint = (c: string) => dyed(c, 'wall'); // tint: 耳の外側と切り口、deepTint: 穴の中。どちらもレベル1の色で書く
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
    poko(r: number, wet: number, run = 0) { const f = lerp(420, 130, clamp((r - 9) / 32, 0, 1)) * (1 + Math.min(run, 8) * .07); tone(f * .7, f * 2.3, .5, .1); tone(f * .5, f * .3, .45, .14, .01); hit(f * 3, 1.6, .5, .08, 'bandpass', f * 1.3); if (wet > .3) hit(500, 3, .35, .14, 'bandpass', 1500, .03); },
    goso() { tone(95, 40, .95, .4); tone(190, 720, .6, .16); hit(260, .8, .95, .35, 'bandpass', 90); hit(700, 2, .6, .3, 'bandpass', 1700, .05); },
    whiten: (k: number) => hit(lerp(1500, 3300, k) + Math.random() * 300, 14, .12 + .3 * k, .03), twang() { tone(700, 190, .4, .16, 0, 'triangle'); hit(2600, 1.2, .8, .06); }, loose() { hit(900, 1.4, .5, .12, 'bandpass', 2600); tone(300, 470, .15, .08); },
    rip2(hard: boolean) { hit(1500, .8, 1, .1, 'bandpass', 260); tone(hard ? 150 : 210, 50, .8, .2); hit(280, 1, .8, .22, 'bandpass', 90, .02); if (hard) hit(900, 2, .5, .18, 'bandpass', 2200, .05); }, groan(k: number) { const f = lerp(90, 190, k) + Math.random() * 40; hit(f * 6, 9, .2 + k * .3, .07, 'bandpass', f * 9); tone(f, f * 1.35, .14 + k * .16, .12); }, thud() { tone(80, 42, .7, .16); hit(190, 1, .5, .1, 'bandpass', 80); },
    saved() { tone(392, 494, .1, .14, 0, 'triangle'); tone(587, 0, .07, .2, .08, 'triangle'); }, // ゆるめて、もちなおした
    boom() { tone(60, 24, 1, .7); hit(150, .6, 1, .6, 'bandpass', 50, .02); tone(130, 900, .5, .22, .03); [330, 262, 392].forEach((f, i) => tone(f, f * 1.25, .16, .34, .5 + i * .13)); }, // 特大が抜けた。最後は、ゾウのひと声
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
    peri: (k: number) => hit(2600 + Math.random() * 2200 + k * 1600, 7, .16 + k * .14, .018), dot() { hit(900, 3, .6, .06, 'bandpass', 2400); tone(300, 520, .16, .07); }, strain: (k: number) => hit(900 + k * 900, 9, .22 + k * .25, .04, 'bandpass', 1500 + k * 900), // 膜がはがれる、粒が外れる、つっぱる
    rip() { hit(1500, .8, .9, .2, 'bandpass', 5200); hit(700, 1.4, .5, .12, 'bandpass', 300, .03); }, pinch() { hit(3000, 6, .3, .02); tone(700, 520, .1, .04); }, miss: () => hit(500, 2, .25, .04), lifted(whole: boolean) { hit(1300, 1.2, .7, .14, 'bandpass', 4200); tone(420, 1250, .3, .12); if (whole) [523, 659, 784].forEach((f, i) => tone(f, 0, .1, .5, .06 + i * .07)); }, // 破れる、つまむ、つまめない、膜が取れた
    set() { tone(170, 90, .5, .12); hit(500, 1, .4, .06, 'lowpass'); }, pick: () => tone(440, 560, .09, .05),
  };
})();
const buzz = (p: VibratePattern) => { try { navigator.vibrate?.(p); } catch {} };

// ── 断面: 大物を1つ、隙間を作って、踏ん張って、抜く ──────────────────
// ── 引き出す大物: つながったもの（chain）と、特大のもの（giant） ─────────────────
// どちらも断面だが、節とばねの side とは別の動きを持つ。side が、大物の種類を見て、こちらへ渡す。座標は side と似せてあるが、別のもの
// 肌の色。断面の耳の絵は、ここからだけ色を取る
type Flesh = { hair: string; edge: string; rim: string; ear: string; bowl: string[]; face: string[]; line: string; lining: string; lip: string; hole: string[]; fold?: string }; // fold: しわ
const FLESH: Flesh = { hair: '#5f484c', edge: '#e9ac91', rim: '#ffe0cc', ear: '#fbbfa3', bowl: ['#8a625c', '#c89482', '#f0b096'], face: ['#fcc3a7', '#eda58c'], line: 'rgba(255,224,204,.34)', lining: '#fff0e2', lip: '#f7b9a0', hole: ['158,112,100', '#7c5854', '#4d383d', '#3a292f'] };
const HIDE: Flesh = { hair: '#5f484c', edge: '#6b717d', rim: '#b7bcc5', ear: '#9aa0ab', bowl: ['#7d5a5e', '#b08488', '#c79c9d'], face: ['#9aa0ab', '#838995'], line: 'rgba(214,178,178,.5)', lining: '#ecd3d0', lip: '#d9b3b2', hole: ['140,100,104', '#6e5054', '#45343b', '#33262d'], fold: '#7f8591' };
const flesh = (() => { let was: Look | null = null, F = FLESH; return () => { const { look } = LEVELS[level - 1]; if (look === was) return F; was = look; const d = deepTint, q = FLESH; // レベルの見た目に合わせた肌の色
  return F = { hair: look.hair, edge: tint(q.edge), rim: tint(q.rim), ear: tint(q.ear), bowl: [d(q.bowl[0]), d(q.bowl[1]), tint(q.bowl[2])], face: q.face.map(tint), line: q.line, lining: d(q.lining), lip: d(q.lip), hole: [hex(d('#9e7064')).join(), ...q.hole.slice(1).map(d)] }; }; })();
type Grit = { x: number; y: number; vx: number; vy: number; r: number; a: number; t: number; c: string };
const grits = (bits: Grit[], x: number, y: number, n: number, pow: number, c?: string) => { for (let i = 0; i < n && bits.length < 110; i++) { const a = Math.random() * TAU, v = pow * (.3 + Math.random()); bits.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - pow * .4, r: 1.6 + Math.random() * 3.4, a, t: 0, c: c ?? (Math.random() < .5 ? '#f3cf86' : '#c98a35') }); } };
const drawGrits = (bits: Grit[], drops: Pt[], rings: { x: number; y: number; r: number; t: number }[]) => {
  for (const b of bits) { g.save(); g.translate(b.x, b.y); g.rotate(b.a); g.globalAlpha = clamp((5 - b.t) * 1.4, 0, 1); g.fillStyle = b.c; g.fillRect(-b.r, -b.r * .7, b.r * 2, b.r * 1.4); g.restore(); }
  for (const d of drops) { g.beginPath(); g.moveTo(d.x, d.y - 11); g.quadraticCurveTo(d.x + 7, d.y + 2, d.x, d.y + 5); g.quadraticCurveTo(d.x - 7, d.y + 2, d.x, d.y - 11); g.fillStyle = '#8ee3fa'; g.fill(); }
  for (const r of rings) { const k = r.t / .45; g.beginPath(); g.arc(r.x, r.y, r.r * (1 - (1 - k) ** 3), 0, TAU); stroke(9 * (1 - k), `rgba(255,243,207,${(1 - k) * .8})`); }
};
const suds = (a: { x: number; y: number; w: number; k: number }[]) => { for (const f of a) for (let j = 0; j < 14; j++) { g.beginPath(); g.arc(f.x + (j / 13 - .5) * 2 * f.w, f.y + Math.sin(j * 2.4) * 9, Math.max(.5, (4 + (j * 7 % 5) + (calm ? 0 : Math.sin(clock * 5 + j * 2.1))) * f.k), 0, TAU); g.fillStyle = 'rgba(236,251,255,.82)'; g.fill(); stroke(1.2, 'rgba(120,190,212,.7)'); } }; // 泡の液
const wince = (t: number, x: number, y: number) => { if (t > .75) return; const k = Math.min(1, t / .1); g.save(); g.globalAlpha = 1 - smooth(.5, .75, t); g.translate(x, y - t * 14); g.rotate(-.14); g.scale(.6 + k * .45, .6 + k * .45); g.font = `400 34px ${BIG}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round'; g.lineWidth = 9; g.strokeStyle = '#a8404c'; g.strokeText('ビクッ', 0, 0); g.fillStyle = '#fff3df'; g.fillText('ビクッ', 0, 0); g.restore(); };
// 道具。P: 先から手元への4点、wide: 太さの倍率、open: 先の開き、side: 耳かきの向き
const drawGrip = (P: number[][], wide: number, open: number, side: number, wet: number, tool: number) => {
  const [x, y] = P[0], line = (w: number, c: string, o = 0, d = 0) => { g.beginPath(); g.moveTo(P[0][0] + o, P[0][1] + d); if (P.length > 4) { for (let i = 1; i < P.length - 1; i++) { const a = P[i], b = P[i + 1]; g.quadraticCurveTo(a[0], a[1], (a[0] + b[0]) / 2, (a[1] + b[1]) / 2); } g.lineTo(P.at(-1)![0], P.at(-1)![1]); } else g.bezierCurveTo(P[1][0] + o * 1.6, P[1][1], P[2][0] + o * 1.4, P[2][1], P[3][0] + o * .5, P[3][1]); stroke(w * wide, c); }; g.lineCap = g.lineJoin = 'round';
  if (tool === 3) for (const [d, c] of [[1, '#8fc7c9'], [-1, '#cdeeea']] as [number, string][]) { line(9, '#3a6f78', d * open); line(5.5, c, d * open); }
  else if (tool === 1) { line(9, '#8a5a2a'); line(6, '#ecc680'); g.beginPath(); g.ellipse(x + side * 3, y + 1, 8 * wide, 5 * wide, side * .4, 0, TAU); stroke(3, '#8a5a2a'); g.fillStyle = '#f3cd85'; g.fill(); }
  else if (tool === 0) { line(19, 'rgba(8,50,64,.55)'); line(14, 'rgba(205,240,247,.5)'); if (tank) line(8, 'rgba(76,190,224,.85)'); g.beginPath(); g.moveTo(x - 7, y - 12); g.lineTo(x - 2, y + 6); g.lineTo(x + 2, y + 6); g.lineTo(x + 7, y - 12); g.closePath(); g.fillStyle = '#d6f3f8'; g.fill(); stroke(1.5, '#2b7f95'); }
  else if (tool === 4) { line(7, '#6f9aa0'); line(4.5, '#e8f6f4'); g.beginPath(); g.ellipse(x, y - 7, 8 * wide, 14 * wide, 0, 0, TAU); g.fillStyle = mix('#fffdf8', '#a9dcec', wet); g.fill(); stroke(2.4, '#a9b9b8'); }
  else { line(17, '#1c5a60', 0, -14); line(12, '#3fbdb6', 0, -14); line(3, '#a9f0e6', -3, -14); const w = 19 * wide, h = 15 * wide; g.beginPath(); g.moveTo(x - 7, y - h - 6); g.quadraticCurveTo(x - 9, y - 8, x - w, y + 4); g.quadraticCurveTo(x, y + 11, x + w, y + 4); g.quadraticCurveTo(x + 9, y - 8, x + 7, y - h - 6); g.closePath(); stroke(4, '#1c5a60'); g.fillStyle = '#ff9468'; g.fill(); }
};
const gauge = (x: number, y: number, r: number, left: number, c: string) => { g.beginPath(); g.arc(x, y, r, 0, TAU); stroke(6, 'rgba(48,26,34,.75)'); g.beginPath(); g.arc(x, y, r, -TAU / 4, -TAU / 4 + TAU * clamp(left, .04, 1)); stroke(3.4, c); }; // 耳のライト: 残っているほど長い輪
type Nib = { x: number; y: number; tx: number; ty: number; lx: number; ly: number; on: boolean; dt: number }; // 道具の先。tx, ty: 指のある所
const nib = (): Nib => ({ x: 250, y: 200, tx: 250, ty: 200, lx: 250, ly: 200, on: false, dt: 0 });
const bare = (told: Told): Section => ({ node: [], link: [], stick: [], humps: [], tornN: 0, lit: 0, told });

// つながったもの: すき間から、塊が糸でつながって次々に出てくる。急ぐと切れて、続きが奥に残る
const CHAIN = {
  k: 24, damp: 1.1, push: 30, heavy: 500,          // 糸の硬さ、ゆれの収まり、力の効き、重さ
  grip: 70, gripMax: 1150, reach: 46, cup: .8, slip: 1.1, // つまむ力、その上限、つまめる距離、吸引の強さ（ピンセットを1とする）、吸引が張ったまま滑るまでの秒数
  slide: 90, squeeze: 11, glue: 850, thick: 1.6,   // すき間を通る重さ、太いほど重くなる割合、貼りついた所の重さ、速く引くほど重くなる割合
  strong: 520, tear: 1.1, tearBase: .6, mend: .6,   // 糸の強さ、切れるまでの早さ、無理をしたときの最低の早さ、ゆるめて戻る早さ
  rock: 300, rub: 1.25, soak: .2, lube: .5, dryOff: .045, // ゆすってほぐれる長さ（px）、耳かきでほぐれる速さ、1滴でほぐれる量、すべりやすさ、乾く速さ
  yield: .05, pop: 330, fast: 900,                 // 引き続けるだけでも、少しずつはがれる速さ（詰まらないように）、ぽこっと出た勢い、耳かきが痛い速さ
};
// 引き出す大物の、耳と穴。F: 肌の色、pts: 穴の形、deep: 耳の奥か、red: 赤み、DEEP: 穴の底の深さ、halo: 穴のまわりの明るい帯の太さ
const mouthEar = (F: Flesh, pts: Pt[], deep: boolean, red: number, DEEP: number, halo = 96) => {
  const CX = 205; g.lineCap = g.lineJoin = 'round'; const land = () => { g.beginPath(); if (deep) { g.rect(-1600, -2600, 3600, 4400); return; } g.moveTo(-1400, 300); g.bezierCurveTo(-300, 250, 0, 236, 60, 210); g.quadraticCurveTo(100, 200, 118, 226); g.lineTo(CX, 300); g.lineTo(292, 226); g.quadraticCurveTo(312, 198, 350, 210); g.bezierCurveTo(420, 236, 700, 250, 1800, 300); g.lineTo(1800, 1500); g.lineTo(-1400, 1500); g.closePath(); };
  if (!deep) { g.fillStyle = F.hair; g.fillRect(-1600, -2600, 3600, 3200); for (let i = -12; i < 16; i++) { const x = -300 + i * 92; g.beginPath(); g.moveTo(x + 240, -300); g.bezierCurveTo(x + 120, -60, x, 120, x - 90, 420); stroke(30, 'rgba(255,226,206,.07)'); }
    const shell = (d: number, c: string) => { g.beginPath(); g.moveTo(d, 330); g.bezierCurveTo(-24 + d, 210, -20 + d, 60 + d, 96 + d * .5, 22 + d); g.bezierCurveTo(210, -8 + d, 420 - d, 10 + d, 408 - d, 200); g.lineTo(408 - d, 330); g.closePath(); g.fillStyle = c; g.fill(); }; shell(-5, F.edge); shell(0, F.rim); shell(22, F.ear);
    const q = g.createRadialGradient(CX, 200, 10, CX, 170, 170); q.addColorStop(0, F.bowl[0]); q.addColorStop(.6, F.bowl[1]); q.addColorStop(1, F.bowl[2]); g.beginPath(); g.moveTo(44, 330); g.bezierCurveTo(24, 150, 96, 46, 210, 44); g.bezierCurveTo(330, 44, 382, 140, 366, 330); g.closePath(); g.fillStyle = q; g.fill(); }
  g.save(); land(); const face = g.createLinearGradient(0, 200, 0, 700); face.addColorStop(0, F.face[0]); face.addColorStop(1, F.face[1]); g.fillStyle = face; g.fill(); g.clip(); land(); stroke(20, F.rim); poly(pts); stroke(halo, F.line); poly(pts); stroke(24, mix(F.lining, '#ff8f88', red)); g.restore();
  const hole = g.createLinearGradient(0, deep ? -300 : 214, 0, DEEP); hole.addColorStop(0, `rgba(${F.hole[0]},${deep ? 1 : 0})`); hole.addColorStop(.1, `rgba(${F.hole[0]},${deep ? 1 : .75})`); hole.addColorStop(.35, F.hole[1]); hole.addColorStop(.62, F.hole[2]); hole.addColorStop(1, F.hole[3]); poly(pts); g.fillStyle = hole; g.fill();
};
const chain = (() => {
  const T = CHAIN, MOUTH = 236, GATE = 496, CX = 205, DEEP = 700; let S = 1, OX = 0; // 穴の口、すき間の深さ、まん中
  type Bead = { i: number; r: number; x: number; y: number; vx: number; vy: number; fx: number; fy: number; a: number; glue: number; tone: number; free: boolean; pts: number[]; long: number };
  type Thread = { l: number; th: number; t: number; s: number; hurt: number; cut: boolean; near?: boolean }; // hurt: 切れるまで（0〜1）、near: 切れかけた
  type Kept = { beads: Bead[]; links: Thread[]; next: number; prog: number; gone: number; lube: number; cuts: number; soaked: number };
  let K: Kept = { beads: [], links: [], next: 0, prog: 0, gone: 0, lube: 0, cuts: 0, soaked: 0 }, held = -1, over = true, deep = false, onDone = () => {}, told: Told = {}, P: Plug; // next: すき間を通っているもの、prog: 通った割合、gone: もう離れたつぶの数
  let tip = nib(), bits: Grit[] = [], drops: (Pt & { vy: number; dead?: number })[] = [], rings: (Pt & { r: number; t: number })[] = [], sore = 0, clench = 0, clenchT = 9, pain = 0, shake = 0, slideV = 0, tense = 0, wasT = 0, wasX = 0, bulge = 0, rubV = 0, rubD = 0, gulp = 0, slipT = 0, acc = 0, streak = 0, sinceT = 9, pin: Pt | null = null, foam: { x: number; t: number; d: number }[] = [], stillT = 0; // streak: 間をあけずに続けて出た数、pin: 手を離しても吸盤が引いている先、foam: 泡
  const once = (k: string, s: string, t?: number) => { if (!told[k]) { told[k] = 1; say(s, t); } }, crumb = (x: number, y: number, n: number, pow: number) => grits(bits, x, y, n, pow);
  const make = (p: Plug): Kept => {
    const r = rnd((p.seed! * 48271 + 11) % 2147483647 || 1), n = p.chain!, small = n < 17, beads: Bead[] = [], links: Thread[] = []; let was = 0;
    for (let i = 0; i < n; i++) { let q = r() < .3 && was < 21 && i > 1 ? 23 + r() * 8 : 9 + r() * r() * 13; if (i === 0) q = 12; if (i === n - 2) q = 10 + r() * 3; if (i === n - 1) q = small ? 27 + r() * 5 : 38 + r() * 7; was = q; beads.push({ i, r: q, x: CX, y: 0, vx: 0, vy: 0, fx: 0, fy: 0, a: r() * TAU, glue: i > 1 && i < n - 1 && r() < (small ? .22 : .34) ? .7 + r() * .3 : i === n - 1 ? 1 : 0, tone: r(), free: false, pts: Array.from({ length: 10 }, () => .76 + r() * .4), long: 1 + r() * .32 }); } // 大きさはばらばら。いちばん奥に、大きいのがいる
    for (let i = 0; i < n - 1; i++) { const thin = r() < .3 && i < n - 2; links.push({ l: beads[i].r + beads[i + 1].r + 12 + r() * 10, th: i === n - 2 ? 1.35 : thin ? .72 + r() * .12 : .95 + r() * .25, t: 0, s: 0, hurt: 0, cut: false }); }
    return { beads, links, next: 0, prog: .74, gone: 0, lube: 0, cuts: 0, soaked: 0 };
  };
  const measure = (ns: Bead[], ls: Thread[]) => { let len = ns[0].r + ns.at(-1)!.r, area = 0; for (const l of ls) { len += l.l; area += l.l * 5; } for (const b of ns) area += Math.PI * b.r * b.r; return { len, area }; }; // つながったひと続きの、長さと大きさ
  const wide = (y: number) => y > GATE - 1 ? lerp(13, 66, smooth(GATE + 6, GATE + 62, y)) + bulge * Math.exp(-(((y - GATE) / 20) ** 2)) : lerp(13, lerp(60, 74, smooth(330, 246, y)), smooth(GATE - 4, GATE - 74, y)) + bulge * Math.exp(-(((y - GATE) / 20) ** 2)); // 穴の太さ。GATE がすき間
  const gateY = (b: Bead) => GATE + (b.r + 7) * (1 - 2 * K.prog);
  // 動き
  const breakAt = (i: number) => { // 糸が切れる。上は取れて、下は奥に残る
    const l = K.links[i], a = K.beads[i], b = K.beads[i + 1]; l.cut = true; K.cuts++; tornAll++; hold = .05; shake = 9; snd.twang(); buzz([12, 24, 12]); crumb((a.x + b.x) / 2, (a.y + b.y) / 2, 10, 170); if (a.free) a.vy -= 160; if (b.free) b.vy += 260; else K.prog = .3; if (pin && !linked()) { pin = null; held = -1; }
    say(K.next >= K.beads.length ? '切れた。残りをつまむ' : '切れた。続きが奥に残っている', 3); take();
  };
  const take = () => { // 続きとつながっていないものは、手を離すとティッシュへ飛ぶ
    const { beads, links } = K; while (K.gone < beads.length) { let z = K.gone; while (z < beads.length - 1 && !links[z].cut) z++; if (z >= K.next || held >= K.gone && held <= z) return; const ns = beads.slice(K.gone, z + 1), ls = links.slice(K.gone, z); const { len, area } = measure(ns, ls);
      const whole = K.gone === 0 && z === beads.length - 1, w = Math.min(len, 470), rows = Math.ceil(len / 440); toTray({ kind: 'big', ns: [], sub: { kind: 'chain', ns, ls }, len: w, r: rows * 23 + 8, sag: 0, area, mm: Math.round(len * MM), whole, long: !whole && len * MM >= 30, grade: whole ? P.size ?? 0 : 0, type: P.kind }, OX + ns[0].x * S, ns[0].y * S); K.gone = z + 1; }
    if (!over) { over = true; onDone(); }
  };
  const step = (dt: number) => {
    const { beads, links } = K, end = beads.length; tense = 0;
    for (let i = K.gone; i < Math.min(K.next, end); i++) { const b = beads[i]; b.fx = b.fy = 0; }
    const cap = pin ? GEAR.pin : T.gripMax * (tool === 2 ? T.cup : 1), to = pin ?? { x: tip.tx, y: tip.ty }; if (held >= 0) { const b = beads[held]; if (b.free) { let fx = T.grip * (to.x - b.x), fy = T.grip * (to.y - b.y); const m = Math.hypot(fx, fy); if (m > cap) { fx *= cap / m; fy *= cap / m; } b.fx += fx - 3.4 * b.vx; b.fy += fy - 3.4 * b.vy; } }
    let pull = 0;
    for (let i = K.gone; i < Math.min(K.next, end - 1); i++) { const l = links[i], a = beads[i], b = beads[i + 1]; if (l.cut) continue; const bx = b.free ? b.x : CX, by = b.free ? b.y : gateY(b), dx = bx - a.x, dy = by - a.y, d = Math.hypot(dx, dy) || 1, ux = dx / d, uy = dy / d, soft = 1 - .25 * K.lube, vr = ((b.free ? b.vx : 0) - a.vx) * ux + ((b.free ? b.vy : -slideV) - a.vy) * uy, f = d > l.l ? Math.max(0, T.k * soft * (d - l.l) + T.damp * vr) : 0; l.t = lerp(l.t, f, .2);
      a.fx += ux * f; a.fy += uy * f; if (b.free) { b.fx -= ux * f; b.fy -= uy * f; } else pull = f;
      const s = l.t / (T.strong * l.th); l.s = s; tense = Math.max(tense, s); if (s > 1) { l.hurt += dt * (T.tearBase + (s - 1) * T.tear); if (l.hurt >= 1) { breakAt(i); return; } } else if (s < .96) l.hurt = Math.max(0, l.hurt - dt * T.mend); if (l.hurt > .4) l.near = true; else if (l.near && l.hurt < .12) { l.near = false; snd.saved(); buzz(6); rings.push({ x: (a.x + bx) / 2, y: (a.y + by) / 2, r: 30, t: 0 }); once('saved', 'もちなおした', 2); } }
    // すき間を通る。太いほど重く、まん中を越えると、ひとりでに抜ける
    if (K.next < end) { const b = beads[K.next], q = b.r + 7, own = held === K.next; if (own) { pull = Math.max(pull, clamp(T.grip * .5 * (gateY(b) - to.y), 0, cap)); tense = Math.max(tense, pull / 1300); }
      const slick = 1 - T.lube * K.lube, tight = Math.max(0, b.r - 10) * T.squeeze * slick * (1 + clench * .8), R = K.prog < .54 ? T.slide * slick + tight * smooth(-.1, .5, K.prog) + b.glue * T.glue : 26 * slick, v = Math.max(0, pull - R) / T.thick + (K.prog >= .54 && K.prog < 1 ? 70 + b.r * 3 : 0); slideV += (Math.min(v, 800) - slideV) * Math.min(1, dt * 40); K.prog += slideV * dt / (q * 2);
      if (b.glue > 0 && pull > 120) { b.glue = Math.max(0, b.glue - dt * T.yield * pull / 300); if (pull > T.slide + b.glue * 160) once('glue', '貼りついて重い。左右に小さくゆするか、液や耳かきでほぐす', 4.5); }
      bulge += (Math.max(0, b.r * .92 - 13) * Math.sin(clamp(K.prog, 0, 1) * Math.PI) - bulge) * Math.min(1, dt * 30);
      if (K.prog >= 1) { b.free = true; b.fx = b.fy = 0; b.x = CX; b.y = GATE - q; b.vx = (Math.random() - .5) * 60; b.vy = -T.pop * (held >= 0 ? 1 : .3) * lerp(.55, 1.2, b.r / 44); gulp = 1; streak = sinceT < 1 ? streak + 1 : 0; sinceT = 0; const boss = K.next === end - 1; rings.push({ x: CX, y: GATE, r: b.r * 2 + 20, t: 0 }); if (boss) { hold = .07; slow = calm ? 0 : .3; snd.goso(); shake = 16; buzz([30, 20, 60]); crumb(CX, GATE - 20, 30, 330); say(K.cuts ? 'ごそっと出た' : 'ごそっと、1本のまま出た', 4); } else { snd.poko(b.r, K.lube, streak); if (b.r > 24) hold = .03; if (b.r > 19) { shake = 5; crumb(CX, GATE - 10, 8, 170); } buzz(b.r > 19 ? 18 : 7); }
        K.next++; if (K.next >= end && pin) { pin = null; held = -1; } K.prog = K.next < end && links[K.next - 1].cut ? .3 : 0; slideV *= .25; if (K.next === 3) once('regrip', 'いったん離して、下をつまみ直すと、しっかり引ける', 4); } } else { slideV = 0; bulge *= Math.exp(-dt * 12); }
    for (let i = K.gone; i < Math.min(K.next, end); i++) { const b = beads[i], m = .3 + b.r * b.r / 900, out = b.y < MOUTH - 6; if (!out) b.fy += T.heavy * m / T.push; b.vx += b.fx * T.push / m * dt; b.vy += b.fy * T.push / m * dt; const k = Math.exp(-dt * (i === held ? 9 : out ? 14 : 5)); b.vx *= k; b.vy *= k; const sp = Math.hypot(b.vx, b.vy); if (sp > 1500) { b.vx *= 1500 / sp; b.vy *= 1500 / sp; } b.x += b.vx * dt; b.y += b.vy * dt; b.a += b.vx * dt * .02;
      if (b.y > MOUTH) { const w = Math.max(4, wide(Math.min(b.y, GATE - 2)) - b.r * .82), o = b.x - CX; if (Math.abs(o) > w) { b.x = CX + Math.sign(o) * w; b.vx *= -.2; b.vy *= 1 - dt * 2; } const fl = GATE - b.r * .95 - 5; if (b.y > fl) { b.y = fl; b.vy = Math.min(0, b.vy) * .5; } } else { const o = deep ? 96 : 159; b.x = clamp(b.x, CX - o + b.r, CX + o - b.r); if (b.y < 34 + b.r) { b.y = 34 + b.r; b.vy = Math.max(0, b.vy); } }
      for (let j = i + 1; j < Math.min(K.next, end); j++) { if (i === held || j === held) continue; const c = beads[j], dx = c.x - b.x, dy = c.y - b.y, R = (b.r + c.r) * .86; if (Math.abs(dx) > R || Math.abs(dy) > R) continue; const d = Math.hypot(dx, dy) || 1; if (d < R) { const p = Math.min(.35, (R - d) * .12); b.x -= dx / d * p; b.y -= dy / d * p; c.x += dx / d * p; c.y += dy / d * p; } } }
  };
  const linked = () => { if (K.next >= K.beads.length) return false; for (let i = held; i < K.next; i++) if (K.links[i].cut) return false; return true; }; // つまんだ所が、まだ奥とつながっているか
  const loosened = () => { snd.loose(); buzz(12); crumb(CX + (Math.random() < .5 ? -12 : 12), GATE - 4, 6, 90); rings.push({ x: CX, y: GATE, r: 34, t: 0 }); once('loose', 'はがれた。つぶが動く', 2.6); };
  const ease = (b: Bead | undefined, by: number) => { if (!b || b.glue <= 0) return; b.glue = Math.max(0, b.glue - by); if (b.glue === 0) loosened(); };
  const tend = (dt: number) => { // 60Hz で足りるもの
    const { beads, links } = K, b: Bead | undefined = beads[K.next], grips = tool === 2 || tool === 3; if (tip.on && grips && held < 0) { let near = tool === 2 ? T.reach + (has('wide') ? 40 : 14) : T.reach, at = -1; for (let i = K.gone; i < beads.length && i <= K.next; i++) { const q = beads[i]; if (!q.free && (i !== K.next || K.prog < .15)) continue; const d = Math.hypot(q.x - tip.x, (q.free ? q.y : Math.min(gateY(q), GATE - 12)) - tip.y) - q.r * .6; if (d < near) { near = d; at = i; } } if (at >= 0) { held = at; slipT = 0; snd.grip(); buzz(8); wasX = tip.tx; } }
    if (held >= 0 && !pin) { const dx = Math.abs(tip.tx - wasX); wasX = tip.tx; if (b?.glue > 0 && wasT > .12 && dx < 40) { if (dx > 1 && Math.random() < .3) snd.whiten(.1); ease(b, dx / T.rock); } } wasT = tense;
    if (held >= 0 && tool === 3 && !pin && tense > .3 && rubV < GEAR.rest && has('spring') && b?.glue > 0) { stillT += dt; if (stillT > GEAR.twitch) { stillT = 0; const q = beads[held]; q.vx += (Math.random() < .5 ? -1 : 1) * 240; snd.kari(.7); buzz(6); ease(b, GEAR.jolt * 1.4); } } else stillT = 0; // ばねのピンセット
    if (held >= 0 && !pin && tool === 2 && tense > .85) { slipT += dt; if (slipT > T.slip) { held = -1; tip.on = false; slipT = 0; snd.slip(); say('滑った。ゆるめながら引く', 2.6); take(); } } else slipT = Math.max(0, slipT - dt);
    for (let i = K.gone; i < Math.min(K.next, beads.length - 1); i++) { const l = links[i]; if (!l.cut && l.s > .72 && Math.random() < dt * lerp(5, 26, clamp(l.s - .7 + l.hurt, 0, 1))) { snd.whiten(clamp(l.hurt * .8 + (l.s - .7) * .6, 0, 1)); if (l.hurt > .3) { buzz(5); shake = Math.max(shake, l.hurt * 3); } } if (l.hurt > .35) once('strain', '糸が白く伸びている。ゆるめれば戻る', 3); }
    // 耳かき。すき間のふちをこする
    const v = Math.hypot(tip.tx - tip.lx, tip.ty - tip.ly) / dt, fast = T.fast; tip.lx = tip.tx; tip.ly = tip.ty; rubV += ((tip.on ? Math.min(v, 2200) : 0) - rubV) * Math.min(1, dt * 10); if (tip.on && tool === 1 && has('motor')) rubV = Math.max(rubV, GEAR.motor); pain = Math.max(0, pain - dt * .7); clench = Math.max(0, clench - dt * .7); clenchT += dt; sinceT += dt; sore = Math.max(0, sore - dt * (tool === 4 && tip.on ? .65 : .2)); const at = tip.on && Math.abs(tip.y - GATE) < 58;
    if (tool === 1 && at) { rubD += rubV * dt; const good = smooth(20, 80, rubV) * (1 - smooth(fast * .7, fast * 1.2, rubV) * .8); ease(b, dt * T.rub * good); if (has('fork')) ease(beads[K.next + 1], dt * T.rub * good * GEAR.fork); if (rubD > 20) { rubD = 0; snd.kari(.8 + Math.random() * .4 + (b ? 1 - b.glue : 0) * .2); crumb(tip.x, tip.y, 1, 60); } if (rubV > fast) pain += dt * 2; if (pain > 1) { pain = 0; clench = 1; clenchT = 0; sore = 1; winces++; shake = 12; snd.flinch(); buzz([30, 20, 30]); say('ビクッとした。やさしくこする', 2.4); } }
    if (tool === 4 && at) { if (K.soaked <= 0 && ((b?.glue ?? 0) > 0 || K.lube < .5)) { if (tank > 0) { sip(); K.soaked = 1; snd.drop(); } else dry(); } const by = Math.min(K.soaked, dt * 1.3); if (by > 0) { K.soaked -= by; K.lube = Math.min(1, K.lube + by * T.soak * 2.5); if (b?.glue > 0) ease(b, by); } }
    if (tool === 0 && tip.on) { tip.dt -= dt; if (tip.dt <= 0) { tip.dt = .24; if (tank > 0) { sip(); drops.push({ x: tip.x, y: tip.y + 8, vy: 40 }); snd.drop(); } else if (hintT <= 0) say('液を使い切った。ゆするか、耳かきでほぐす', 2.6); } }
    for (const d of drops) { d.vy += 1100 * dt; d.y += d.vy * dt; if (d.y > MOUTH) d.x = lerp(d.x, CX + clamp(d.x - CX, -(wide(d.y) - 5), wide(d.y) - 5), .5); if (d.y > GATE - 8) { d.dead = 1; if (Math.abs(d.x - CX) < 40) { K.lube = Math.min(1, K.lube + T.soak); snd.fizz(); if (has('foam')) { const q = foam[0]; if (q) q.d = Math.min(GEAR.bubbleMax + q.t, q.d + GEAR.bubble); else foam.push({ x: d.x, t: 0, d: GEAR.bubble }); } ease(b, has('foam') ? .45 * GEAR.first : .45); for (let i = 0; i < 3; i++) bits.push({ x: d.x, y: GATE - 6, vx: (Math.random() - .5) * 120, vy: -60 - Math.random() * 80, r: 2, a: 0, t: 4.3, c: '#a9ecff' }); once('lube', '液がしみて、すべりがよくなった', 2.6); } } } drops = drops.filter(d => !d.dead); K.lube = Math.max(0, K.lube - dt * T.dryOff);
    for (const f of foam) { f.t += dt; ease(b, dt * GEAR.froth); K.lube = Math.min(1, K.lube + dt * .12); if (Math.random() < dt * 9) snd.fizz(); } foam = foam.filter(f => f.t < f.d);
    // 道具の先
    let tx = tip.tx, ty = tip.ty; if (held >= 0 && !pin) { const q = beads[held]; tip.x = q.free ? q.x : CX; tip.y = q.free ? q.y : gateY(q) - q.r * .5; } else { ty = Math.min(ty, GATE - (tool === 1 ? 2 : 14)); if (ty > MOUTH) tx = CX + clamp(tx - CX, -wide(ty) + 6, wide(ty) - 6); tip.x += (tx - tip.x) * Math.min(1, dt * 34); tip.y += (ty - tip.y) * Math.min(1, dt * 34); }
    snd.loop('slide', clamp(slideV / 170, 0, 1) * .6 * (.55 + .45 * Math.abs(Math.sin(clock * (17 + slideV * .05)))), lerp(620, 260, clamp((b?.r ?? 10) / 40, 0, 1)) + slideV * 1.5); snd.loop('scrape', 0); snd.loop('suck', pin || tool === 2 && tip.on ? .16 : 0, 380 + tense * 500);
    for (const q of bits) { q.t += dt; q.vy += 620 * dt; q.x += q.vx * dt; q.y += q.vy * dt; if (q.y > MOUTH && q.y < GATE) { const w = wide(q.y) - 3; if (Math.abs(q.x - CX) > w) { q.x = CX + Math.sign(q.x - CX) * w; q.vx *= -.3; } } if (q.y > GATE - 8) { q.y = GATE - 8; q.vy *= -.2; q.vx *= .7; } } bits = bits.filter(q => q.t < 5); for (const r of rings) r.t += dt; rings = rings.filter(r => r.t < .45);
    shake *= Math.exp(-dt * 9); gulp *= Math.exp(-dt * 6); take();
  };
  // 絵
  const cave = (): Pt[] => { const L: Pt[] = [], R: Pt[] = []; for (let y = deep ? -700 : MOUTH - 26; y <= DEEP; y += y < 200 ? 30 : Math.abs(y - GATE) < 50 ? 5 : 12) { const w = deep ? lerp(98, wide(y), smooth(150, 300, y)) : wide(y) + (y < MOUTH ? (MOUTH - y) * 1.9 : 0); L.push({ x: CX - w, y }); R.unshift({ x: CX + w, y }); } return [...L, ...R]; };
  const drawEar = (F: Flesh) => { const pts = cave(); mouthEar(F, pts, deep, clamp(sore * .7 + pain * .4, 0, 1), DEEP); return pts; };
  const drawBead = (b: Bead, x: number, y: number, lube: number, sq = 0, dark = 0) => { // sq: すき間でつぶれている割合
    const r = b.r, c = (h: string, w: string) => dark ? mix(h, '#4b343b', dark) : mix(h, w, lube * .5); g.save(); g.translate(x, y); g.scale(1 - sq * .38, 1 + sq * .3); g.rotate(b.a * (1 - sq)); loopPath(b.pts.map((q, i) => { const a = i / b.pts.length * TAU; return { x: Math.cos(a) * r * q * b.long, y: Math.sin(a) * r * q / b.long }; }));
    const base = b.tone < .4 ? ['#e3b25e', '#f6d592', '#c48f40', '#a9702f'] : b.tone < .75 ? ['#d99a42', '#eec06c', '#b87b35', '#9c6428'] : ['#ecca7c', '#fbe6b0', '#d0a654', '#b3843c']; stroke(4.5, c(base[3], '#8f561f')); g.fillStyle = c(base[0], '#d58c30'); g.fill(); g.clip(); g.rotate(-b.a * (1 - sq)); g.save(); g.globalAlpha *= .55; g.beginPath(); g.arc(-r * .15, r * 1.02, r * .95, 0, TAU); g.fillStyle = c(base[2], '#a8651f'); g.fill(); g.restore(); g.beginPath(); g.ellipse(-r * .3, -r * .42, r * .36, r * .19, -.4, 0, TAU); g.fillStyle = c(base[1], '#ffe2a0'); g.fill(); g.restore();
  };
  const drawThread = (x0: number, y0: number, r0: number, x1: number, y1: number, r1: number, l: { l: number; th: number; s: number; hurt: number }, lube: number, dark = 0) => { // つぶとつぶの間の糸。伸びると細く白くなる
    const d = Math.hypot(x1 - x0, y1 - y0) || 1, nx = -(y1 - y0) / d, ny = (x1 - x0) / d, st = clamp(d / l.l, .6, 2.4), s = clamp(l.s, 0, 1.4), mid = Math.max(1.3, 9.5 * l.th / st ** 2 * (1 - l.hurt * .55)), a = Math.min(r0 * .62, 12), b = Math.min(r1 * .62, 12), mx = (x0 + x1) / 2 + (st < 1 ? nx * (1 - st) * 26 : 0), my = (y0 + y1) / 2 + (st < 1 ? ny * (1 - st) * 26 : 0) + (l.hurt > .2 && !calm ? Math.sin(clock * 60) * l.hurt : 0), c = dark ? mix('#d99a42', '#4b343b', dark) : mix(mix('#d08f38', '#e8b765', lube), '#fffaf0', smooth(.55, 1.1, s) * .55 + Math.min(1, l.hurt) * .45);
    g.beginPath(); g.moveTo(x0 + nx * a, y0 + ny * a); g.quadraticCurveTo(mx + nx * mid, my + ny * mid, x1 + nx * b, y1 + ny * b); g.lineTo(x1 - nx * b, y1 - ny * b); g.quadraticCurveTo(mx - nx * mid, my - ny * mid, x0 - nx * a, y0 - ny * a); g.closePath(); g.lineJoin = 'round'; stroke(3.4, dark ? mix('#9c6428', '#4b343b', dark) : mix('#9c6428', '#d9a860', smooth(.6, 1.2, s))); g.fillStyle = c; g.fill();
  };
  let seen: (() => void) | null = null; // 耳のライト: 奥のつぶ、貼りついている所、切れやすい糸
  const drawBeads = () => {
    const { beads, links, next, prog, gone, lube } = K, end = beads.length, pos = (i: number) => { const b = beads[i]; if (b.free) return [b.x, b.y]; let y = gateY(beads[next]), x = CX; for (let k = next; k < i; k++) { y += links[k].l * .82; x = CX + Math.sin((k + 1) * 1.9) * 15 * smooth(GATE + 20, GATE + 90, y); } return [x, y]; }, lamp = carry('light'), top = Math.min(end, next + (lamp ? 9 : 5)), dk = (i: number) => i > next ? clamp(.42 + (pos(i)[1] - GATE) / 230, 0, .93) * (lamp ? .3 : 1) : 0, line = (i: number, d = 0) => { if (links[i].cut) return; const a = pos(i), b = pos(i + 1); drawThread(a[0], a[1], beads[i].r, b[0], b[1], beads[i + 1].r, links[i], lube, d); }, bead = (i: number, sq = 0, d = 0) => { const p = pos(i); drawBead(beads[i], p[0], p[1], lube, sq, d); };
    for (let i = top - 1; i > next; i--) line(i - 1, dk(i)); for (let i = top - 1; i > next; i--) bead(i, 0, dk(i));
    for (let i = gone; i < Math.min(next, end - 1); i++) line(i); if (next < end) { const b = beads[next], sq = smooth(13, 30, b.r) * Math.sin(clamp(prog, 0, 1) * Math.PI); if (b.glue > 0) for (const s of [-1, 1]) { g.save(); g.beginPath(); g.moveTo(CX + s * (wide(GATE) + 12), GATE - 10); g.quadraticCurveTo(CX + s * wide(GATE), GATE - 2, CX + s * b.r * .3, gateY(b) - b.r * .2); g.quadraticCurveTo(CX + s * wide(GATE), GATE + 8, CX + s * (wide(GATE) + 12), GATE + 14); g.closePath(); g.globalAlpha *= .35 + b.glue * .65; g.fillStyle = '#7a4a32'; g.fill(); g.restore(); } bead(next, sq, clamp((.35 - prog) * 1.2, 0, .5)); }
    for (let i = gone; i < Math.min(next, end); i++) bead(i);
    if (lamp) seen = () => { for (let i = next; i < top; i++) if (beads[i].glue > 0) { const [x, y] = pos(i); gauge(x, y, beads[i].r + 9, beads[i].glue, '#ff9d3c'); } for (let i = Math.max(gone, next - 1); i < top - 1; i++) if (!links[i].cut && links[i].th < .9) { const a = pos(i), b = pos(i + 1), x = (a[0] + b[0]) / 2, y = (a[1] + b[1]) / 2; g.beginPath(); for (let q = 0; q <= 6; q++) g.lineTo(x + 13 * (q / 3 - 1), y + (q % 2 ? 4 : -4)); stroke(6, 'rgba(92,20,28,.6)'); stroke(2.8, '#ff7a6b'); } once('see', '透けて見える。輪は貼りついている所、ひびは細い糸', 4); }; else seen = null;
  };
  const draw = (quiet = false) => { const q = calm ? 0 : shake, F = flesh(); g.save(); g.translate(OX + (Math.random() - .5) * q, (Math.random() - .5) * q); g.scale(S, S); const pts = drawEar(F); reel.mark(BODY); drawBeads();
    g.save(); poly(pts); g.clip(); const y = GATE + 4, d = g.createLinearGradient(0, y, 0, y + 190); d.addColorStop(0, 'rgba(48,32,38,0)'); d.addColorStop(.3, `rgba(48,32,38,${seen ? .1 : .34})`); d.addColorStop(1, `rgba(48,32,38,${seen ? .3 : .9})`); g.fillStyle = d; g.fillRect(-100, y, 700, 240); g.restore(); seen?.(); // 奥は暗い
    for (const s of [-1, 1]) { const w = wide(GATE), k = 1 + gulp * .1; g.beginPath(); g.ellipse(CX + s * (w + 11 * k), GATE, 13 * k, 19 * k, s * .25, 0, TAU); g.fillStyle = mix(F.lip, '#ff8f88', clamp(sore * .7 + clench * .3, 0, 1)); g.fill(); g.beginPath(); g.ellipse(CX + s * (w + 9), GATE - 6, 5, 8, s * .3, 0, TAU); g.fillStyle = `rgba(255,238,224,${.5 + K.lube * .45})`; g.fill(); } // すき間のふち。手前に重ねて、奥から出てくるように見せる
    suds(foam.map(f => ({ x: CX, y: GATE - 6, w: wide(GATE) + 16, k: Math.min(1, f.t * 3) * clamp((f.d - f.t) * 2, 0, 1) })));
    if (!quiet) { reel.mark(TOP); drawGrits(bits, drops, rings); if (!told.held && held < 0 && K.next <= 1 && tool > 1 && !calm) { const t = clock * .8 % 1; g.beginPath(); g.arc(CX, GATE - 14, 10 + t * 26, 0, TAU); stroke(4 * (1 - t), `rgba(255,248,220,${1 - t})`); }
      const { x, y } = tip, inn = y > MOUTH, P = inn ? [[x, y], [lerp(x, CX, .5), lerp(y, MOUTH, .6)], [CX + 18, MOUTH - 20], [CX + 80, -240]] : [[x, y], [x + 14, y - 60], [x + 34, y - 140], [x + 90, y - 460]]; if (!over) drawGrip(P, 1, held >= 0 && !pin ? 4 + K.beads[held].r * .45 : 8, x < CX ? -1 : 1, clamp(K.soaked, 0, 1), tool); if (pin && held >= 0 && !over) { const q = K.beads[held], hx = q.free ? q.x : CX, hy = q.free ? q.y - q.r * .4 : GATE - 14; drawGrip([[hx, hy], [lerp(hx, CX, .5), lerp(hy, MOUTH, .6)], [CX - 18, MOUTH - 20], [CX - 70, -240]], 1, 8, 1, 0, 2); } wince(clenchT, 100, 200); } g.restore(); };
  return { kind: 'chain', T, most(p: Plug): [number, number] { const { beads, links } = make(p), { len, area } = measure(beads, links); return [area, Math.round(len * MM)]; }, open(i: Big, done: () => void) { P = PLUGS[i.plug]; deep = i.plug > 0; onDone = done; i.sec ??= bare({}); K = (i.sec.sub ??= make(P)) as Kept; told = i.sec.told; held = -1; pin = null; foam = []; stillT = 0; over = false; tip = nib(); bits = []; drops = []; rings = []; sore = clench = pain = shake = slideV = tense = wasT = bulge = rubV = rubD = gulp = slipT = 0; clenchT = 9; if (!told.start) { told.start = 1; say('すき間から出ている端をつまんで、ゆっくり引く', 6); } this.fit(); },
    run(dt: number) { acc += dt; while (acc >= 1 / 300) { acc -= 1 / 300; if (!over) step(1 / 300); } if (!over) tend(dt); else snd.loop('slide', 0); }, draw,
    aim(x: number, y: number) { tip.tx = (x - OX) / S; tip.ty = y / S; }, press() { if (pin && (tool === 2 || tool === 3)) { pin = null; held = -1; } tip.x = tip.lx = tip.tx; tip.ly = tip.ty; tip.y = Math.min(tip.ty, GATE - 12); tip.dt = 0; tip.on = true; }, lift() { if (pin) { tip.on = false; return; } if (held >= 0 && tool === 2 && tip.on && linked() && has('hold')) { pin = { x: tip.tx, y: tip.ty }; tip.on = false; told.held = 1; snd.grip(); once('pin', 'はりついた。引いたまま、ほかの道具を使える', 3); return; } if (held >= 0) { held = -1; told.held = 1; } tip.on = false; },
    fit() { S = Math.min(W / 390, (H - 112 * U) / 636); OX = W / 2 - 200 * S; }, anchor: () => ({ x: OX + CX * S, y: (GATE - 40) * S, r: 62 * S }), keep() { held = -1; pin = null; },
    state(i: Big) { const k = i.sec!.sub as Kept, n = k.beads.length, left = 1 - k.next / n; return { hp: [left, left], top: PLUGS[i.plug].top, len: k.gone >= n ? 0 : 200 }; },
    laid(i: Piece) { const { ns, ls } = i.sub as unknown as { ns: Bead[]; ls: Thread[] }, w = i.len, pos: number[][] = []; let u = 0, row = 0, dir = 1; ns.forEach((b, k) => { const st = k ? ls[k - 1].l : b.r; if (u + st + b.r > w && k) { row++; dir = -dir; u = b.r; } else u += st; pos.push([dir > 0 ? u - w / 2 : w / 2 - u, row * 46 + (k % 2 ? 5 : -5)]); }); const oy = -row * 23; pos.forEach((p, k) => { if (k) drawThread(pos[k - 1][0], pos[k - 1][1] + oy, ns[k - 1].r, p[0], p[1] + oy, ns[k].r, { ...ls[k - 1], l: Math.max(ls[k - 1].l, Math.hypot(p[0] - pos[k - 1][0], p[1] - pos[k - 1][1])), s: 0, hurt: 0 }, 0); }); pos.forEach((p, k) => drawBead(ns[k], p[0], p[1] + oy, 0)); }, // 取れたもの。長いので折り返して置く
    get S() { return S; }, get OX() { return OX; }, get beads() { return K.beads; }, get links() { return K.links; }, get next() { return K.next; }, get prog() { return K.prog; }, get gone() { return K.gone; }, get cuts() { return K.cuts; }, get pin() { return pin; }, get held() { return held; }, get tense() { return tense; }, get tip() { return tip; }, get over() { return over; }, get pain() { return pain; }, GATE, CX };
})();

// 曲がりくねった耳: 折り返す穴にはまった長い1本を、つまむ場所を変えながらたぐり寄せる。曲がりを通るたびに壁とこすれて重くなる
const WIND = {
  k: 9000, damp: 24, stiff: 260, drag: 1.3,          // ひもの伸びにくさ、ゆれの収まり、曲がりにくさ、速く引くほど重くなる割合
  wall: 60000, rub: .11, rubWet: .035,               // 壁の硬さ、壁とのすべりにくさ（乾いた所、ぬれた所）
  grip: 700, gripMax: 46000, far: .84, cup: .85, slip: 1.1, // つまむ力、その上限、折り返し1つごとに弱くなる割合、吸引の強さ（ピンセットを1とする）、吸引が張ったまま滑るまでの秒数
  strong: 30000, tear: 4, tearBase: 1.2, mend: .9,   // ひもの強さ、切れるまでの早さ、無理をしたときの最低の早さ、ゆるめて戻る早さ
  glue: 22000, peel: 1.1, scrape: 1.1, rock: 340,    // 貼りついた所の強さ、引いてはがれる速さ、耳かきではがれる速さ、ゆすってはがれる長さ（px）
  soak: .3, melt: .34, run: 900, dryOff: .02, fast: 900, reachIn: 1500, // 1滴でぬれる量、1滴で貼りつきが弱る量、1滴がつたう長さ、乾く速さ、耳かきが痛い速さ、道具が奥へ入る速さ
};
const wind = (() => {
  const T = WIND, MOUTH = 236, CX = 205, GAP = 12, DS = 4; let S = 1, OX = 0; // 穴の口、まん中、節の間の長さ、線の刻み
  type Spot = Pt & { tx: number; ty: number; w: number; turn: number }; // 穴のまん中の線。turn: 口からここまでに曲がった角度
  type Knot = { i: number; r: number; x: number; y: number; vx: number; vy: number; fx: number; fy: number; k: number; out: boolean; gone: boolean; glue: number; froth: number; side: number; d: number; ax: number; ay: number; ak: number };
  type Tie = { th: number; t: number; s: number; hurt: number; cut: boolean };
  type Kept = { path: Spot[]; ns: Knot[]; ls: Tie[]; wet: number[]; cuts: number; soaked: number; goso?: boolean };
  type Cord = { r: number }[];
  let K: Kept = { path: [], ns: [], ls: [], wet: [], cuts: 0, soaked: 0 }, MI = 0, held = -1, over = true, deep = false, onDone = () => {}, told: Told = {}, P: Plug; // MI: 口にあたる刻み
  let tip = nib(), s = 0, aimed = 0, bits: Grit[] = [], drops: (Pt & { s: number; left: number; dead?: number })[] = [], rings: (Pt & { r: number; t: number })[] = [], pin: Pt | null = null, sore = 0, clench = 0, clenchT = 9, pain = 0, shake = 0, tense = 0, rubV = 0, rubD = 0, heavy = 0, flow = 0, slipT = 0, stillT = 0, wasX = 0, wasOut = 0, acc = 0; // s: 道具の先がある刻み、aimed: 指のある刻み、flow: 口から出ていく速さ
  const once = (k: string, s: string, t?: number) => { if (!told[k]) { told[k] = 1; say(s, t); } }, crumb = (x: number, y: number, n: number, pow: number) => grits(bits, x, y, n, pow);
  const curl = (r: () => number): Spot[] => { // 穴の形。折り返しの場所と、道の傾きは毎回変わる
    const p = [[CX, 120], [CX, 180], [CX, 236], [CX, 262]]; let d = r() < .5 ? -1 : 1, y = 308; p.push([CX + d * 34, y - 6]);
    for (let k = 0; k < 4; k++) { const x = CX + d * (72 + r() * 26), h = 76 + r() * 8, t = (r() - .5) * 10; p.push([x, y + t], [x + d * 33, y + h / 2 + t], [x, y + h + t]); y += h; d = -d; p.push([CX - d * 20, y + (r() - .5) * 12]); } p.push([CX + d * (50 + r() * 30), y + 4]);
    const o: number[][] = []; for (let i = 1; i < p.length - 1; i++) { const [a, b, c, e] = [p[i - 1], p[i], p[i + 1], p[Math.min(p.length - 1, i + 2)]]; for (let k = 0; k < 40; k++) { const t = k / 40; o.push([0, 1].map(q => .5 * (2 * b[q] + (c[q] - a[q]) * t + (2 * a[q] - 5 * b[q] + 4 * c[q] - e[q]) * t * t + (3 * b[q] - a[q] - 3 * c[q] + e[q]) * t ** 3))); } }
    const line: Pt[] = [{ x: o[0][0], y: o[0][1] }]; let left = DS; for (let i = 1; i < o.length; i++) { let [x0, y0] = o[i - 1]; const [x1, y1] = o[i]; let l = Math.hypot(x1 - x0, y1 - y0); while (l >= left) { x0 += (x1 - x0) * left / l; y0 += (y1 - y0) * left / l; l = Math.hypot(x1 - x0, y1 - y0); left = DS; line.push({ x: x0, y: y0 }); } left -= l; }
    const dir = line.map((_, i) => { const u = line[Math.max(0, i - 1)], v = line[Math.min(line.length - 1, i + 1)], l = Math.hypot(v.x - u.x, v.y - u.y) || 1; return [(v.x - u.x) / l, (v.y - u.y) / l]; }), a = r() * 6; let turn = 0;
    return line.map((c, i) => { const [tx, ty] = dir[i], v = dir[Math.min(dir.length - 1, i + 1)]; turn += Math.abs(Math.asin(clamp(tx * v[1] - ty * v[0], -1, 1))); return { ...c, tx, ty, turn, w: (c.y < 262 ? lerp(48, 27, smooth(214, 262, c.y)) : 25 + 3 * Math.sin(i * .09 + a)) + 3 * smooth(line.length - 20, line.length - 8, i) }; });
  };
  const make = (p: Plug): Kept => {
    const r = rnd((p.seed! * 48271 + 11) % 2147483647 || 1), path = curl(r), ns: Knot[] = [], ls: Tie[] = [], m = path.findIndex(p => p.y >= 206), end = path.length - 5, n = Math.floor((end - m) * DS / GAP), spots = Array.from({ length: 5 }, (_, k) => 8 + ((k + .25 + r() * .6) / 5 * (n - 14) | 0)); let lump = 0; const f = r() * 9;
    for (let i = 0; i <= n; i++) { const at = Math.min(end, m + i * GAP / DS), k = Math.floor(at), p = path[k], o = (r() - .5) * 3; if (r() < .09) lump = 5 + r() * 3; lump *= .62; let q = 9 + 1.6 * Math.sin(i * .6 + f) + r() * 1.6 + lump; if (i === 0) q = 7; if (i > n - 9) q = lerp(q, 19, smooth(n - 9, n - 3, i)); if (i === n) q = 14; const x = p.x - p.ty * o, y = p.y + p.tx * o; ns.push({ i, r: q, x, y, vx: 0, vy: 0, fx: 0, fy: 0, k, out: p.y < MOUTH - 14, gone: false, glue: spots.includes(i) ? .75 + r() * .25 : 0, froth: 0, side: r() < .5 ? -1 : 1, d: 0, ax: x, ay: y, ak: k }); }
    for (let i = 0; i < n; i++) ls.push({ th: r() < .16 && i > 6 ? .74 + r() * .1 : .95 + r() * .2, t: 0, s: 0, hurt: 0, cut: false });
    return { path, ns, ls, wet: path.map(() => 0), cuts: 0, soaked: 0 };
  };
  const measure = (ns: Cord) => ({ len: (ns.length - 1) * GAP + 14, area: ns.reduce((a, q) => a + q.r * 2 * GAP, 0) });
  const nearest = (x: number, y: number) => { let b = 1e9, at = MI; for (let i = MI; i < K.path.length; i += 2) { const p = K.path[i], d = (p.x - x) ** 2 + (p.y - y) ** 2; if (d < b) { b = d; at = i; } } return at; };
  const slot = (d: number) => { const L = deep ? 64 : 116, row = L * 2, bend = Math.PI * 14; d = Math.max(0, d); if (d < 34) return [CX, MOUTH - 10 - d]; d -= 34; let y = MOUTH - 44; if (d < L) return [CX + d, y]; d -= L; const n = Math.floor(d / (row + bend)), e = d - n * (row + bend), s = n % 2 ? -1 : 1; y -= n * 28; if (e < bend) { const a = e / 14; return [CX + s * (L + Math.sin(a) * 14), y - 14 + Math.cos(a) * 14]; } return [CX + s * (L - (e - bend)), y - 28]; }; // 口から出た分が、折りたたまれてたまる場所
  const spans = () => { const o: number[][] = [], { ns, ls } = K; for (let i = 0; i < ns.length;) { let z = i; while (z < ls.length && !ls[z].cut) z++; if (!ns[i].gone) o.push([i, z]); i = z + 1; } return o; };
  const linked = () => { for (const [a, z] of spans()) if (held >= a && held <= z) return K.ns.slice(a, z + 1).some(q => !q.out); return false; }; // つまんだ所が、まだ奥とつながっているか
  // 動き
  const breakAt = (i: number) => { const l = K.ls[i], a = K.ns[i], b = K.ns[i + 1]; l.cut = true; K.cuts++; tornAll++; hold = .05; shake = 9; snd.twang(); buzz([12, 24, 12]); crumb((a.x + b.x) / 2, (a.y + b.y) / 2, 10, 150); if (pin && !linked()) { pin = null; held = -1; } say('ちぎれた。続きが奥に残っている', 3); };
  const take = () => { const { ns } = K; // ぜんぶ口の外へ出たものは、手を離すとティッシュへ飛ぶ
    for (const [a, z] of spans()) { if (held >= a && held <= z || ns.slice(a, z + 1).some(q => !q.out)) continue; const p = ns.slice(a, z + 1); for (const q of p) q.gone = true; const cord = p.map(q => ({ r: q.r })), { len, area } = measure(cord), whole = z - a === ns.length - 1, w = Math.min(len, 470); toTray({ kind: 'big', ns: [], sub: { kind: 'wind', cord }, len: w, r: Math.ceil(len / 440) * 17 + 8, sag: 0, area, mm: Math.round(len * MM), whole, long: !whole && len * MM >= 30, grade: whole ? P.size ?? 0 : 0, type: P.kind }, OX + p[0].x * S, p[0].y * S); }
    if (!over && ns.every(q => q.gone)) { over = true; onDone(); }
  };
  const force = (k: number) => T.gripMax * T.far ** (K.path[k].turn / Math.PI) * (tool === 2 || pin ? T.cup : 1) * (pin ? .6 : 1); // 曲がりの奥ほど、手元の力が届きにくい
  const aimAt = (q: Knot): number[] => { const to = pin ?? { x: tip.tx, y: tip.ty }; if (q.out || to.y < MOUTH && q.k < MI + 8) return [to.x, Math.min(to.y, MOUTH - 4), force(MI)]; const p = K.path[clamp(q.k + clamp(aimed - q.k, -22, 22), 0, K.path.length - 1)]; return [p.x, p.y, force(q.k)]; }; // つまんだ所を、穴にそって引く
  const loosened = (q: Knot) => { q.glue = 0; snd.loose(); buzz(12); crumb(q.x, q.y, 7, 90); rings.push({ x: q.x, y: q.y, r: 34, t: 0 }); once('loose', 'ペリッとはがれた', 2); }, ease = (q: Knot | undefined, by: number) => { if (!q || q.gone || q.glue <= 0) return; q.glue -= by; if (q.glue <= 0) loosened(q); };
  const step = (dt: number) => {
    const { ns, ls, path, wet } = K, n = ns.length, far = path.length - 1; tense = 0; for (const q of ns) q.fx = q.fy = 0;
    for (let i = 0; i < n - 1; i++) { const l = ls[i], a = ns[i], b = ns[i + 1]; if (l.cut || a.gone) { l.t = 0; continue; } const dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy) || 1, ux = dx / d, uy = dy / d, vr = (b.vx - a.vx) * ux + (b.vy - a.vy) * uy, f = d > GAP ? T.k * (d - GAP) + T.damp * vr : d < GAP * .85 ? T.k * .4 * (d - GAP * .85) + T.damp * vr : 0; a.fx += ux * f; a.fy += uy * f; b.fx -= ux * f; b.fy -= uy * f; l.t += (Math.max(0, f) - l.t) * .12;
      l.s = l.t / (T.strong * l.th); if (held >= 0) tense = Math.max(tense, l.s); if (l.s > 1) { l.hurt += dt * (T.tearBase + (l.s - 1) * T.tear); if (l.hurt >= 1) { breakAt(i); continue; } } else if (l.s < .85) l.hurt = Math.max(0, l.hurt - dt * T.mend);
      if (i < n - 2 && !ls[i + 1].cut) { const c = ns[i + 2], ex = c.x - a.x, ey = c.y - a.y, e = Math.hypot(ex, ey) || 1; if (e < GAP * 1.6) { const b2 = T.stiff * (GAP * 1.6 - e); a.fx -= ex / e * b2; a.fy -= ey / e * b2; c.fx += ex / e * b2; c.fy += ey / e * b2; } } }
    if (held >= 0) { const q = ns[held], [x, y, f] = aimAt(q); let fx = T.grip * (x - q.x), fy = T.grip * (y - q.y); const m = Math.hypot(fx, fy); if (m > f) { fx *= f / m; fy *= f / m; } q.fx += fx - 30 * q.vx; q.fy += fy - 30 * q.vy; }
    let d = 0; for (let i = n - 1; i >= 0; i--) { const q = ns[i]; if (q.gone) continue; if (!q.out || i < n - 1 && ls[i].cut) d = 0; d += GAP; q.d = d; if (q.out && i !== held) { const [x, y] = slot(d), k = held >= 0 && i > held ? .12 : 1; q.fx += clamp((x - q.x) * 160, -5200, 5200) * k; q.fy += clamp((y - q.y) * 160, -5200, 5200) * k; } }
    for (const q of ns) { if (q.gone) continue;
      if (q.glue > 0) { const ax = q.ax - q.x, ay = q.ay - q.y, m = Math.hypot(ax, ay), f = Math.min(T.glue, m * 6000), pull = f / T.glue; if (m > .01) { q.fx += ax / m * f - q.vx * 40; q.fy += ay / m * f - q.vy * 40; } if (pull > .12) { q.glue -= dt * T.peel * Math.max(.09, pull - .3); if (pull > .8) once('glue', '壁に貼りついている。近くをつまんで引くか、耳かきや液ではがす', 4.5); if (q.glue <= 0) loosened(q); } }
      q.vx += q.fx * dt; q.vy += q.fy * dt; const c = Math.exp(-dt * (q.out ? 11 : held < 0 ? 26 : T.drag)); q.vx *= c; q.vy *= c; const sp = Math.hypot(q.vx, q.vy); if (sp > 1500) { q.vx *= 1500 / sp; q.vy *= 1500 / sp; } q.x += q.vx * dt; q.y += q.vy * dt;
      if (q.out) { if (q.y > MOUTH - 6 && Math.abs(q.x - CX) < 44) { q.out = false; q.k = MI - 3; } else { const o = deep ? 84 : 165; q.x = clamp(q.x, CX - o, CX + o); q.y = clamp(q.y, 30, MOUTH - 7); } continue; }
      for (let u = 0; u < 12; u++) { const p = path[q.k], e = (q.x - p.x) * p.tx + (q.y - p.y) * p.ty; if (e > DS * .6 && q.k < far) q.k++; else if (e < -DS * .6 && q.k > 0) q.k--; else break; }
      if (q.y < MOUTH - 14 && q.k <= MI) { q.out = true; continue; }
      const p = path[q.k], nx = -p.ty, ny = p.tx, o = (q.x - p.x) * nx + (q.y - p.y) * ny, w = Math.max(3, p.w - q.r * .85), pen = Math.abs(o) - w; if (pen > 0) { const s = Math.sign(o), N = T.wall * pen, vn = q.vx * nx + q.vy * ny, by = N * dt + Math.max(0, vn * s) * .6; q.vx -= nx * s * by; q.vy -= ny * s * by; const vt = q.vx * p.tx + q.vy * p.ty, f = Math.min(Math.abs(vt), lerp(T.rub, T.rubWet, wet[q.k]) * (1 + clench) * N * dt) * Math.sign(vt); q.vx -= p.tx * f; q.vy -= p.ty * f; }
      if (q.k >= far - 1) { const z = path[far], e = (q.x - z.x) * p.tx + (q.y - z.y) * p.ty; if (e > 0) { q.x -= p.tx * e; q.y -= p.ty * e; } } }
  };
  const tend = (dt: number) => { // 60Hz で足りるもの
    const { ns, ls, path, wet } = K, a = pin ?? { x: tip.tx, y: tip.ty }; aimed = a.y < MOUTH ? MI - 12 : nearest(a.x, a.y); const goal = pin ? tip.ty < MOUTH ? MI - 12 : nearest(tip.tx, tip.ty) : aimed, inside = tip.ty >= MOUTH - 4, grips = tool === 2 || tool === 3;
    // 道具の先。指へ向かって、穴の中を進む
    if (held >= 0 && !pin) { const q = ns[held]; tip.x = q.x; tip.y = q.y; s = q.out ? MI : q.k; } else { const end = tool === 0 ? MI + 26 : path.length - 1, want = tip.on ? Math.min(end, goal) : MI - 8; if (!inside && s <= MI) { s = MI - 2; tip.x += (tip.tx - tip.x) * Math.min(1, dt * 34); tip.y += (Math.min(tip.ty, MOUTH) - tip.y) * Math.min(1, dt * 34); } else { s = clamp(want, s - T.reachIn / DS * dt, s + T.reachIn / DS * dt); const p = path[Math.round(clamp(s, 0, path.length - 1))], w = p.w - 8, o = clamp((tip.tx - p.x) * -p.ty + (tip.ty - p.y) * p.tx, -w, w) * (Math.abs(want - s) < 12 ? 1 : 0); tip.x = p.x - p.ty * o; tip.y = p.y + p.tx * o; } }
    if (tip.on && grips && held < 0 && (!inside || Math.abs(goal - s) < 4)) { let best = 34 + (tool === 2 && has('wide') ? 22 : 0), at = -1; for (const q of ns) { if (q.gone) continue; const d = Math.hypot(q.x - tip.x, q.y - tip.y) - q.r * .5; if (d < best) { best = d; at = q.i; } } if (at >= 0) { held = at; slipT = 0; wasX = tip.tx; snd.grip(); buzz(8); if (!ns[at].out && path[ns[at].k].turn > 5) once('deep', '奥をつまむと、手前はたるむ。力は入りにくい', 3.5); } }
    const near = (r: number, x = tip.x, y = tip.y) => { let b: Knot | undefined, d = r; for (const q of ns) { if (q.gone || q.glue <= 0) continue; const e = Math.hypot(q.x - x, q.y - y); if (e < d) { d = e; b = q; } } return b; };
    if (held >= 0 && !pin) { const dx = Math.abs(tip.tx - wasX), q = near(70, ns[held].x, ns[held].y); wasX = tip.tx; if (q && dx > 1 && dx < 40) ease(q, dx / T.rock); if (q && tool === 3 && has('spring') && rubV < GEAR.rest && tense > .2) { stillT += dt; if (stillT > GEAR.twitch) { stillT = 0; ns[held].vx += (Math.random() < .5 ? -1 : 1) * 200; snd.kari(.7); buzz(6); ease(q, GEAR.jolt); } } else stillT = 0; } // ゆすると、近くの貼りつきがほぐれる
    if (held >= 0 && !pin && tool === 2 && tense > .85) { slipT += dt; if (slipT > T.slip) { held = -1; tip.on = false; slipT = 0; snd.slip(); say('滑った。ゆるめながら引く', 2.6); } } else slipT = Math.max(0, slipT - dt);
    for (const l of ls) if (!l.cut && l.s > .72 && Math.random() < dt * lerp(1.5, 8, clamp(l.s - .7 + l.hurt, 0, 1))) { snd.whiten(clamp(l.hurt * .8 + (l.s - .7) * .6, 0, 1)); if (l.hurt > .3) { buzz(5); shake = Math.max(shake, l.hurt * 3); } } if (ls.some(l => !l.cut && l.hurt > .35)) once('strain', '白く伸びている。ゆるめれば戻る', 3);
    // 耳かき。貼りついた所をこする
    const v = Math.hypot(tip.tx - tip.lx, tip.ty - tip.ly) / dt, fast = T.fast; tip.lx = tip.tx; tip.ly = tip.ty; rubV += ((tip.on ? Math.min(v, 2200) : 0) - rubV) * Math.min(1, dt * 10); if (tip.on && tool === 1 && has('motor')) rubV = Math.max(rubV, GEAR.motor); pain = Math.max(0, pain - dt * .7); clench = Math.max(0, clench - dt * .7); clenchT += dt; sore = Math.max(0, sore - dt * (tool === 4 && tip.on ? .65 : .2));
    if (tool === 1 && tip.on && inside) { rubD += rubV * dt; const good = smooth(20, 80, rubV) * (1 - smooth(fast * .7, fast * 1.2, rubV) * .8), b = near(44); ease(b, dt * T.scrape * good); if (b && has('fork')) for (const q of ns) if (q !== b && Math.abs(q.i - b.i) < 24) ease(q, dt * T.scrape * good * GEAR.fork); if (rubD > 20) { rubD = 0; if (b) { snd.kari(.8 + Math.random() * .4 + (1 - b.glue) * .2); crumb(tip.x, tip.y, 1, 60); } else snd.kari(.5); } if (rubV > fast) pain += dt * 2; if (pain > 1) { pain = 0; clench = 1; clenchT = 0; sore = 1; winces++; shake = 12; snd.flinch(); buzz([30, 20, 30]); say('ビクッとした。やさしくこする', 2.4); } }
    if (tool === 4 && tip.on && inside) { const b = near(40), at = Math.round(s); if (K.soaked <= 0 && (b || wet[at] < .3)) { if (tank > 0) { sip(); K.soaked = 1; snd.drop(); } else dry(); } const by = Math.min(K.soaked, dt * 1.3); if (by > 0) { K.soaked -= by; ease(b, by); for (let i = Math.max(0, at - 16); i < Math.min(path.length, at + 16); i++) wet[i] = Math.min(1, wet[i] + by * 1.6); } }
    if (tool === 0 && tip.on) { tip.dt -= dt; if (tip.dt <= 0) { tip.dt = .24; if (tank > 0) { sip(); drops.push({ s: Math.max(MI - 6, s), left: T.run, x: tip.x, y: tip.y }); snd.drop(); } else if (hintT <= 0) say('液を使い切った。あとは、つまんで引く', 2.6); } }
    for (const d of drops) { const was = d.s; d.s += 420 * dt / DS; d.left -= 420 * dt; for (let i = Math.max(0, Math.floor(was)); i < Math.min(path.length, d.s); i++) wet[i] = Math.min(1, wet[i] + T.soak); for (const q of ns) if (!q.gone && q.glue > 0 && q.k >= was && q.k < d.s) { if (has('foam')) q.froth = Math.min(GEAR.bubbleMax, q.froth + GEAR.bubble); ease(q, T.melt * (has('foam') ? GEAR.first : 1)); } if (d.left < 0 || d.s >= path.length - 1) d.dead = 1; else { const p = path[Math.floor(d.s)], o = p.w * .75 * (p.tx < 0 ? -1 : 1); d.x = p.x - p.ty * o; d.y = p.y + p.tx * o; } }
    if (drops.length) once('lube', '液がつたって、すべりがよくなった', 2.6); drops = drops.filter(d => !d.dead); for (let i = 0; i < wet.length; i++) if (wet[i] > 0) wet[i] = Math.max(0, wet[i] - dt * T.dryOff); for (const q of ns) if (q.froth > 0) { q.froth -= dt; ease(q, dt * GEAR.froth); if (Math.random() < dt * 9) snd.fizz(); }
    heavy = held >= 0 && tense > .5 && flow < 25 ? heavy + dt : Math.max(0, heavy - dt * .3); if (heavy > 3) { heavy = 0; once('heavy', 'ここからでは重い。奥のほうをつまむと、軽くなる', 4.5); }
    // 口から出ていく速さと、音
    let out = 0, sp = 0, c = 0, lastOut: Knot | undefined; for (const q of ns) if (q.out) { out++; lastOut = q; } else if (!q.gone) { const p = path[q.k]; sp += Math.max(0, -(q.vx * p.tx + q.vy * p.ty)); c++; } flow += ((c ? sp / c : 0) - flow) * Math.min(1, dt * 14); snd.loop('slide', clamp(flow / 170, 0, 1) * .6 * (.55 + .45 * Math.abs(Math.sin(clock * (17 + flow * .05)))), 520 + flow * 1.5); snd.loop('scrape', 0); snd.loop('suck', pin || tool === 2 && tip.on ? .16 : 0, 380 + tense * 500);
    if (out > wasOut && lastOut && lastOut.r > 13.5 && lastOut.r > (ns[lastOut.i - 1]?.r ?? 0)) { snd.poko(lastOut.r + 6, .2); buzz(8); crumb(CX, MOUTH, 3, 110); } wasOut = out;
    if (!K.goso && !c) { K.goso = true; hold = .07; slow = calm ? 0 : .3; snd.goso(); shake = 15; buzz([30, 20, 60]); crumb(CX, MOUTH - 10, 26, 320); rings.push({ x: CX, y: MOUTH, r: 100, t: 0 }); pin = null; say(K.cuts ? 'しっぽまで、ごそっと出た' : 'しっぽまで、1本のまま出た', 4); }
    for (const q of bits) { q.t += dt; q.vy += 620 * dt; q.x += q.vx * dt; q.y += q.vy * dt; if (q.y > MOUTH + 30) { const p = path[nearest(q.x, q.y)]; if (Math.hypot(p.x - q.x, p.y - q.y) > p.w - 4) { q.vx *= -.2; q.vy = 0; q.t += dt * 3; } } } bits = bits.filter(q => q.t < 3.5); for (const r of rings) r.t += dt; rings = rings.filter(r => r.t < .45); shake *= Math.exp(-dt * 9); take();
  };
  // 絵
  const cave = (): Pt[] => { const L: Pt[] = [], R: Pt[] = [], { path } = K, put = (p: Pt, tx: number, ty: number, w: number) => { L.push({ x: p.x + ty * w, y: p.y - tx * w }); R.unshift({ x: p.x - ty * w, y: p.y + tx * w }); }; if (deep) for (let y = -700; y < 150; y += 50) put({ x: CX, y }, 0, 1, 98); for (let i = path.findIndex(p => p.y > (deep ? 150 : MOUTH - 26)); i < path.length; i += 2) { const p = path[i], top = i < MI + 10; put(p, p.tx, p.ty, top ? deep ? lerp(98, p.w, smooth(150, 262, p.y)) : p.w + Math.max(0, MOUTH - p.y) * 1.9 : p.w); }
    const e = path.at(-1)!, a = Math.atan2(e.ty, e.tx), cap = Array.from({ length: 9 }, (_, i) => { const q = a - Math.PI / 2 + (i + .5) / 9 * Math.PI; return { x: e.x + Math.cos(q) * e.w, y: e.y + Math.sin(q) * e.w }; }); return [...L, ...cap, ...R]; };
  const C = ['#e3b25e', '#f8dc9c', '#c48f40', '#a9702f'];
  const cordOn = (p: number[][], R: number[], hurt: (i: number) => number = () => 0) => { // 節の並びを、太さの変わる1本のひもとして描く
    const pale = (c: string, w: number) => (i: number) => { const h = Math.max(hurt(i), hurt(i - 1) * .6); return h > .02 ? mix(c, '#fffaf0', h * w) : c; };
    const run = (k: number, o: number, c: (i: number) => string) => { for (let i = 0; i < p.length; i++) { const col = c(i); g.beginPath(); g.arc(p[i][0], p[i][1], R[i] * k + o, 0, TAU); g.fillStyle = col; g.fill(); if (i === p.length - 1) return; const a = p[i], b = p[i + 1], d = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, nx = -(b[1] - a[1]) / d, ny = (b[0] - a[0]) / d, ra = R[i] * k + o, rb = R[i + 1] * k + o, m = (ra + rb) / 2 * (1 - hurt(i) * .45), mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2; g.beginPath(); g.moveTo(a[0] + nx * ra, a[1] + ny * ra); g.quadraticCurveTo(mx + nx * m, my + ny * m, b[0] + nx * rb, b[1] + ny * rb); g.lineTo(b[0] - nx * rb, b[1] - ny * rb); g.quadraticCurveTo(mx - nx * m, my - ny * m, a[0] - nx * ra, a[1] - ny * ra); g.closePath(); g.fill(); } };
    run(1, 2.4, pale(C[3], .5)); run(1, 0, pale(C[2], .7)); g.save(); g.translate(-1.2, -2.2); run(.8, 0, pale(C[0], .8)); g.restore();
    p.forEach(([x, y], i) => { const q = (i * 7919) % 13, r = R[i]; if (r > 11.5 || q < 3) { g.beginPath(); g.ellipse(x - r * .3, y - r * .42, r * .34, r * .18, -.4, 0, TAU); g.fillStyle = C[1]; g.fill(); } if (q === 5 || q === 9) { g.beginPath(); g.arc(x + r * .25, y + r * .25, 1.9, 0, TAU); g.fillStyle = C[3]; g.fill(); } });
  };
  const drawCord = () => { const { ns, ls, path } = K;
    for (const q of ns) if (!q.gone && q.glue > 0) { const p = path[q.ak], nx = -p.ty * q.side, ny = p.tx * q.side, wx = p.x + nx * (p.w + 3), wy = p.y + ny * (p.w + 3), k = 9 + q.glue * 9; g.beginPath(); g.moveTo(wx - p.tx * k, wy - p.ty * k); g.quadraticCurveTo((wx + q.x) / 2 - p.tx * k * .4, (wy + q.y) / 2 - p.ty * k * .4, q.x - p.tx * k * .6, q.y - p.ty * k * .6); g.lineTo(q.x + p.tx * k * .6, q.y + p.ty * k * .6); g.quadraticCurveTo((wx + q.x) / 2 + p.tx * k * .4, (wy + q.y) / 2 + p.ty * k * .4, wx + p.tx * k, wy + p.ty * k); g.closePath(); g.fillStyle = q.glue > .5 ? '#7a4a32' : '#a86c38'; g.fill(); }
    for (const [a, z] of spans().reverse()) { const p: number[][] = []; for (let i = a; i <= z; i++) { const q = ns[i], u = ns[Math.max(a, i - 1)], v = ns[Math.min(z, i + 1)]; p.push([(u.x + 2 * q.x + v.x) / 4, (u.y + 2 * q.y + v.y) / 4]); } cordOn(p, ns.slice(a, z + 1).map(q => q.r), i => { const l = ls[a + i]; return i < 0 || !l || l.cut ? 0 : clamp(smooth(.6, 1.1, l.s) * .5 + l.hurt * .5, 0, 1); }); }
  };
  const draw = (quiet = false) => { const q = calm ? 0 : shake, F = flesh(), { ns, ls, path, wet } = K, lamp = carry('light'); g.save(); g.translate(OX + (Math.random() - .5) * q, (Math.random() - .5) * q); g.scale(S, S); const pts = cave(); mouthEar(F, pts, deep, clamp(sore * .7 + pain * .4, 0, 1), 700, 58); reel.mark(BODY); drawCord();
    g.save(); poly(pts); g.clip(); const d = g.createLinearGradient(0, 290, 0, 660), dk = lamp ? .35 : 1; d.addColorStop(0, 'rgba(48,32,38,0)'); d.addColorStop(.4, `rgba(48,32,38,${.3 * dk})`); d.addColorStop(1, `rgba(48,32,38,${.62 * dk})`); g.fillStyle = d; g.fillRect(-100, 280, 700, 500); g.lineCap = 'round'; let on = false; g.beginPath(); for (let i = MI; i < path.length; i += 3) { const p = path[i]; if (wet[i] > .12) { if (on) g.lineTo(p.x - p.ty * p.w * .8, p.y + p.tx * p.w * .8); else g.moveTo(p.x - p.ty * p.w * .8, p.y + p.tx * p.w * .8); on = true; } else on = false; } stroke(4, 'rgba(142,227,250,.55)'); g.restore();
    suds(ns.filter(q => q.froth > 0 && !q.gone).map(q => ({ x: q.x, y: q.y, w: 18, k: clamp(q.froth * 2, 0, 1) })));
    if (lamp) { for (const q of ns) if (!q.gone && q.glue > 0) gauge(q.x, q.y, q.r + 9, q.glue, '#ff9d3c'); ls.forEach((l, i) => { if (l.cut || ns[i].gone || l.th > .9) return; const a = ns[i], b = ns[i + 1], x = (a.x + b.x) / 2, y = (a.y + b.y) / 2; g.beginPath(); for (let q = 0; q <= 6; q++) g.lineTo(x + 11 * (q / 3 - 1), y + (q % 2 ? 4 : -4)); stroke(6, 'rgba(92,20,28,.6)'); stroke(2.8, '#ff7a6b'); }); once('see', '透けて見える。輪は貼りついている所、ひびは細い所', 4); }
    if (!quiet) { reel.mark(TOP); drawGrits(bits, drops, rings); if (!told.held && held < 0 && tool > 1 && !calm && !over) { const t = clock * .8 % 1; g.beginPath(); g.arc(ns[0].x, ns[0].y, 10 + t * 26, 0, TAU); stroke(4 * (1 - t), `rgba(255,248,220,${1 - t})`); }
      const arm = (x: number, y: number, k: number) => { const P = [[x, y]]; if (k > MI) { for (let i = k - 8; i > MI + 4; i -= 7) P.push([path[i].x, path[i].y]); if (P.length < 2) P.push([lerp(x, CX, .5), (y + MOUTH) / 2]); P.push([CX + 8, MOUTH - 24], [CX + 80, -240]); } else P.push([x + 14, y - 60], [x + 34, y - 140], [x + 90, y - 460]); return P; };
      if (!over) { const h = held >= 0 ? ns[held] : null; if (pin && h) drawGrip(arm(h.x, h.y, h.out ? -1 : h.k), 1, 8, 1, 0, 2); drawGrip(arm(tip.x, tip.y, h && !pin ? h.out ? -1 : h.k : s > MI ? Math.round(s) : -1), 1, h && !pin ? 4 + h.r * .45 : 8, tip.x < CX ? -1 : 1, clamp(K.soaked, 0, 1), tool); } wince(clenchT, 100, 200); } g.restore(); };
  return { kind: 'wind', T, most(p: Plug): [number, number] { const { len, area } = measure(make(p).ns); return [area, Math.round(len * MM)]; }, open(i: Big, done: () => void) { P = PLUGS[i.plug]; deep = i.plug > 0; onDone = done; i.sec ??= bare({}); K = (i.sec.sub ??= make(P)) as Kept; told = i.sec.told; MI = K.path.findIndex(p => p.y >= MOUTH); s = MI - 6; held = -1; pin = null; over = false; tip = nib(); bits = []; drops = []; rings = []; sore = clench = pain = shake = tense = rubV = rubD = heavy = flow = slipT = stillT = wasOut = acc = 0; clenchT = 9; if (!told.start) { told.start = 1; say('口から出ている端をつまんで、ゆっくり引く', 6); } this.fit(); },
    run(dt: number) { acc += dt; while (acc >= 1 / 480) { acc -= 1 / 480; if (!over) step(1 / 480); } if (!over) tend(dt); else snd.loop('slide', 0); }, draw,
    aim(x: number, y: number) { tip.tx = (x - OX) / S; tip.ty = y / S; }, press() { if (pin && (tool === 2 || tool === 3)) { pin = null; held = -1; } tip.x = tip.lx = tip.tx; tip.ly = tip.ty; tip.y = Math.min(tip.ty, MOUTH); if (!pin || tool !== 2) s = MI - 2; tip.dt = 0; tip.on = true; }, lift() { if (pin) { tip.on = false; return; } if (held >= 0 && tool === 2 && tip.on && linked() && has('hold')) { pin = { x: tip.tx, y: tip.ty }; tip.on = false; told.held = 1; snd.grip(); once('pin', 'はりついた。引いたまま、ほかの道具を使える', 3); return; } if (held >= 0) { held = -1; told.held = 1; } tip.on = false; },
    fit() { S = Math.min(W / 390, (H - 112 * U) / 690); OX = W / 2 - 200 * S; }, anchor: () => ({ x: OX + CX * S, y: (MOUTH + 10) * S, r: 62 * S }), keep() { held = -1; pin = null; },
    state(i: Big) { const k = i.sec!.sub as Kept, left = k.ns.filter(q => !q.out && !q.gone).length / k.ns.length; return { hp: [left, left], top: PLUGS[i.plug].top, len: k.ns.every(q => q.gone) ? 0 : 200 }; },
    laid(i: Piece) { const cord = (i.sub as unknown as { cord: Cord }).cord, w = i.len, gap = 32, rows = Math.max(1, Math.ceil(cord.length * GAP / w)), p: number[][] = []; let u = 0, row = 0, dir = 1; cord.forEach((_, i) => { if (i) u += GAP; if (u > w) { u -= w; row++; dir = -dir; } const e = Math.max(0, Math.abs(u / w - .5) - .44) / .06; p.push([dir > 0 ? u - w / 2 : w / 2 - u, (row - (rows - 1) / 2) * gap + (u > w / 2 ? 1 : -1) * e * e * gap * .5 * (row === 0 && u < w / 2 || row === rows - 1 && u > w / 2 ? 0 : 1) + Math.sin(i * .5) * 2]); }); cordOn(p, cord.map(q => q.r)); }, // 取れたもの。長いので折り返して置く
    get S() { return S; }, get OX() { return OX; }, get ns() { return K.ns; }, get ls() { return K.ls; }, get path() { return K.path; }, get MI() { return MI; }, get cuts() { return K.cuts; }, get pin() { return pin; }, get held() { return held; }, get tense() { return tense; }, get tip() { return tip; }, get over() { return over; }, get pain() { return pain; }, MOUTH, CX };
})();

// 特大の1つ: ゾウの耳。力だけでは抜けない。ゆれに合わせてゆすると、くっつきが1つずつはがれ、ぜんぶはがれたら引き抜ける
const GIANT = {
  sway: 1.15, stuck: 26, loose: 11, ring: .125,       // 横に押す力、ゆれの硬さ（くっついているとき、はがれたとき）、ゆれの収まり
  give: 9, rip: .17, yield: .3, wear: .3, hang: 90, notch: 24, // くっつきが裂け始める伸び、裂ける速さ、引き続けるだけで弱る速さ、ゆすり続けるだけで弱る速さ、持ち上げに逆らう力、1段はがれるごとに持ち上がる高さ
  pull: 900, cup: .92, rubWall: 130, squeeze: 640, drag: 4.2, pop: 620, // 上へ引く力、吸引の強さ（ピンセットを1とする）、壁とのこすれ、口をこえるときのきつさ、重さの抵抗、抜けた勢い
  tire: .62, arm: 190, scrape: .75, melt: .3, soak: .12, fast: 900, // 無理に引いてもげる早さ、道具が届く深さ、耳かきではがれる速さ、1滴で弱る量、1滴ですべる量、耳かきが痛い速さ
  cm: .085,                                         // 1pxのセンチ。ゾウの耳だけは、大きさの目もりがちがう
};
// 手前は小さめで、ゆすり方をつかむもの。奥は本番: ゆれが重く、半分はがれるとずり上がり、太い所は口の手前でためてからこえる。worth は点の倍率
const GIANTS = [
  { ...GIANT, rows: 4, bore: 114, lim: .2, stuck: 30, loose: 13, slide: 0, gate: 0, sill: 0, pop: 520, stop: .07, slow: .28, shake: 18, burst: 26, grade: 1, worth: .9 },
  { ...GIANT, rows: 8, bore: 140, lim: .15, sway: .8, stuck: 15, loose: 7, notch: 18, wear: .45, give: 11, slide: 34, gate: 2.3, sill: 64, pop: 700, stop: .14, slow: .7, shake: 36, burst: 80, grade: 2, worth: .78 },
];
const giant = (() => {
  const MOUTH = 236, CX = 205; let T = GIANTS[0], S = 1, OX = 0;
  type Lump = { L: number; w: number; out: Pt[]; hay: { x: number; y: number; a: number; l: number }[]; spots: { x: number; y: number; r: number; d: number }[]; size: number };
  type Mass = Lump & { x: number; y: number; a: number; vx: number; vy: number; va: number; y0: number };
  type Patch = { side: number; ly: number; slack: number; hp: number; hard: boolean; e: number; k: number; warn: number };
  type Kept = { B: Mass; pts: Patch[]; lube: number; bites: number; soaked: number; gate: number; slid: boolean }; // gate: 太い所が口をこえるまでの、ため。slid: 半分はがれて、ずり上がったか
  let K: Kept = null!, B: Mass = null!, held: Pt | null = null, over = true, deep = false, onDone = () => {}, told: Told = {}, P: Plug;
  let tip = nib(), bits: Grit[] = [], drops: (Pt & { vy: number; side: number; dead?: number })[] = [], rings: (Pt & { r: number; t: number })[] = [], sore = 0, clench = 0, clenchT = 9, pain = 0, shake = 0, strain = 0, rubV = 0, rubD = 0, outT = 0, flap = 0, rumble = 0, acc = 0, wasV = 0, risky = false, pin: Pt | null = null, foam: { p: Patch; t: number; d: number }[] = []; // pin: 手を離しても吸盤が引いている先、foam: 泡
  const once = (k: string, s: string, t?: number) => { if (!told[k]) { told[k] = 1; say(s, t); } }, crumb = (x: number, y: number, n: number, pow: number) => { grits(bits, x, y, n, pow); };
  const make = (p: Plug): Kept => {
    const r = rnd((p.seed! * 48271 + 11) % 2147483647 || 1), L = p.len!, w = p.r / .75, k = r() * 6, out: Pt[] = [], N = 26; for (const side of [1, -1]) for (let i = 0; i <= N; i++) { const v = side > 0 ? i / N : 1 - i / N, h = w * Math.sin(Math.PI * clamp(v ** .92, 0, 1)) ** .42 * (1 + .05 * Math.sin(v * 17 + k + side) + .035 * Math.sin(v * 31 + side * k)); if ((i === 0 || i === N) && side < 0) continue; out.push({ x: side * Math.max(6, h) + (r() - .5) * 5, y: (v - .5) * L + (r() - .5) * 5 }); }
    const y = 296 + L / 2, B: Mass = { L, w, out, x: 0, y, a: (r() - .5) * .02, vx: 0, vy: 0, va: 0, y0: y, hay: Array.from({ length: 7 }, () => ({ x: (r() - .5) * w * 1.5, y: (r() - .5) * L * .8, a: r() * TAU, l: 20 + r() * 26 })), spots: Array.from({ length: 26 }, () => ({ x: (r() - .5) * w * 1.7, y: (r() - .5) * L * .9, r: 2 + r() * 7, d: r() })), size: 1 };
    const pts: Patch[] = []; for (let i = 0; i < T.rows; i++) for (const side of [-1, 1]) if (i < 1 || r() > .12) pts.push({ side, ly: (-.38 + i * .74 / (T.rows - 1) + (r() - .5) * .05) * L, slack: i * T.notch, hp: 1, hard: r() < .28, e: 0, k: .7 + r() * .6, warn: 0 });
    return { B, pts, lube: 0, bites: 0, soaked: 0, gate: 0, slid: false };
  };
  const belly = (v: number) => v <= 0 || v >= 1 ? 0 : B.w * Math.sin(Math.PI * v ** .92) ** .42, girth = (y: number) => belly((y - B.y) / B.L + .5), girthL = (ly: number) => belly(clamp(ly / B.L + .5, .001, .999)); // その高さでの、塊の太さの半分
  const wide = (y: number) => { const near = clamp(1 - Math.abs(y - MOUTH) / 90, 0, 1), base = lerp(T.bore - 32, T.bore, smooth(MOUTH + 4, MOUTH + 100, y)); return near > 0 ? Math.max(base, lerp(base, girth(y) + 5, smooth(0, .5, near))) + K.gate * near * 9 : base; }; // 穴の太さの半分。大きいのが通るとき、口が広がる
  const at = (x: number, y: number): [number, number] => { const c = Math.cos(B.a), s = Math.sin(B.a); return [CX + B.x + x * c - y * s, B.y + x * s + y * c]; }, local = (X: number, Y: number) => { const c = Math.cos(B.a), s = Math.sin(B.a), x = X - CX - B.x, y = Y - B.y; return [x * c + y * s, -x * s + y * c]; };
  const alive = () => K.pts.filter(p => p.hp > 0), edge = (p: Patch) => { const [x, y] = at(p.side * girthL(p.ly) * .93, p.ly); return { x, y, wx: CX + p.side * (wide(clamp(y, MOUTH + 60, 900)) + 4) }; };
  // 動き
  const free = (p: Patch) => { p.hp = 0; if (pin && !alive().length) { pin = null; held = null; } const e = edge(p); hold = p.hard ? .05 : .03; snd.rip2(p.hard); buzz(p.hard ? 28 : 16); shake = Math.max(shake, p.hard ? 11 : 7); crumb((e.x + e.wx) / 2, e.y, p.hard ? 16 : 9, 170); rings.push({ x: e.wx, y: e.y, r: 60, t: 0 }); B.va += p.side * -.12; const n = alive().length; if (!n) { say('ぜんぶはがれた。体重をかけて、引き抜く', 4); snd.groan(1); shake = 14; slow = calm ? 0 : .3; }
    else if (T.slide && !K.slid && n <= K.pts.length / 2) { K.slid = true; B.y0 -= T.slide; B.vy -= 260; hold = .08; snd.goso(); snd.thud(); shake = 20; buzz([40, 20, 60]); for (const s of [-1, 1]) crumb(CX + s * (T.bore - 12), MOUTH + 90, 16, 240); say('ずずっと、丸ごとずり上がった', 3); } else once('first', 'ブチッと1か所はがれた', 2); };
  const weaken = (by: number) => { for (const p of alive().sort((a, b) => a.ly - b.ly).slice(0, 2)) { p.hp -= by; if (p.hp <= 0) free(p); } };
  const bite = () => { // 無理に引くと、つまんだ所だけもげる。吸引は、もげずに外れる
    const [x, y] = at(held!.x, held!.y); strain = 0; tip.on = false; if (tool === 2) { held = null; snd.slip(); buzz(12); shake = 6; weaken(.4); say('外れた。もう一度吸いつけて、ゆする', 3); return; }
    K.bites++; tornAll++; B.size = Math.max(.55, B.size - .06); for (const q of B.out) { const d = Math.hypot(q.x - held!.x, q.y - held!.y); if (d < 62) { const k = (1 - d / 62) * (K.bites > 4 ? 6 : 24), m = Math.hypot(q.x, q.y) || 1; q.x -= q.x / m * k; q.y -= q.y / m * k; } }
    const r = 20 + Math.random() * 8; toTray({ kind: 'big', ns: [], sub: { kind: 'lump', r }, len: r * 2, r, sag: 0, area: Math.PI * r * r | 0, mm: Math.round(r * 2 * MM), whole: false, grade: 0, type: P.kind }, OX + x * S, y * S); snd.crack(); snd.tear(1); shake = 12; buzz([20, 20, 30]); crumb(x, y, 18, 220); held = null; weaken(.55); say('つまんだ所だけ、もげた。まだ壁にくっついている', 3.4);
  };
  const cross = () => { told.half = 1; hold = .12; slow = calm ? 0 : .35; snd.goso(); snd.thud(); snd.rip2(true); shake = 26; flap = 1; buzz([50, 20, 80]); B.vy = -T.pop * .9; for (const s of [-1, 1]) crumb(CX + s * 96, MOUTH, 22, 320); for (const r of [110, 170]) rings.push({ x: CX, y: MOUTH, r, t: 0 }); say('いちばん太い所が、口をこえた', 3); }; // ためきって、口をこえた
  const step = (dt: number) => {
    const { pts, lube } = K, n = alive().length, frac = n / pts.length; let U = 0, ta = 0, hang = 0;
    if (held) { const [x, y] = at(held.x, held.y); U = pin ? clamp((y - pin.y) / 80, 0, GEAR.held) : clamp((y - tip.ty) / 80, -.4, 1) * (tool === 2 ? T.cup : 1); const dx = pin ? 0 : tool === 3 && rubV < GEAR.rest && U > .3 && n && has('spring') ? Math.sign(B.va || 1) * GEAR.shiver : clamp((tip.tx - x) / 75, -1, 1), arm = clamp(-held.y / (B.L / 2), .25, 1.1); ta = dx * T.sway * arm; }
    // 左右のゆれ。くっつきが残っているほど、硬くて早い。ゆれに合わせて押すと、だんだん大きくなる
    const w2 = lerp(T.loose, T.stuck, frac); B.va += (ta - w2 * B.a - (2 * T.ring * Math.sqrt(w2) + (held ? 0 : .5)) * B.va) * dt; B.a += B.va * dt; const lim = T.lim; if (Math.abs(B.a) > lim) { B.a = Math.sign(B.a) * lim; if (Math.abs(B.va) > .25) { snd.thud(); shake = Math.max(shake, 5); buzz(10); } B.va *= -.3; } if (held && n && B.va * wasV < 0 && Math.abs(B.a) > .035) { const k = clamp(Math.abs(B.a) / lim, 0, 1); snd.groan(k * .8); if (k > .55) { buzz(6); for (const p of pts) if (p.hp > 0 && p.warn > .6 && bits.length < 60) { const e = edge(p); crumb(e.wx - p.side * 12, e.y, 2, 70); } } } if (B.va) wasV = B.va; B.x += (B.a * 60 - B.x) * Math.min(1, dt * 8);
    for (const p of pts) { if (p.hp <= 0) { p.e = p.warn = 0; continue; } const X = B.x - B.a * p.ly, sep = Math.max(0, -p.side * X), dy = Math.max(0, B.y0 - B.y - p.slack); hang += dy * T.hang * p.k; p.e = sep + dy * lerp(1.35, .2, frac); const past = p.e - T.give * (p.hard ? 1.35 : 1); p.warn = clamp(past / 8 + .6, 0, 1); if (past > 0) { p.hp -= dt * past * T.rip / (p.hard ? 1.7 : 1); } else if (held && U > .5) p.hp -= dt * T.yield / n; else if (held && Math.abs(ta) > .3) p.hp -= dt * T.wear / n; if (p.hp <= 0) free(p); }
    const out = B.y0 - B.y, squeeze = T.squeeze * Math.exp(-(((B.y - MOUTH - 16) / (B.L * .3)) ** 2)) * (1 - .35 * lube) * (1 - Math.min(.45, Math.abs(B.va) * .5)), lift = Math.max(0, U) * T.pull;
    let f = -lift + hang - Math.min(0, U) * 300; const resist = outT ? 0 : T.rubWall * (1 - .4 * lube) + (n ? 0 : squeeze); if (!held) f += out > 0 && n ? 60 : 0; // くっつきが残っているうちは、手を離すと少しずつ戻る
    B.vy += f * dt; const fr = resist * dt; B.vy = Math.abs(B.vy) <= fr ? 0 : B.vy - Math.sign(B.vy) * fr; B.vy *= Math.exp(-dt * (outT ? 1 : T.drag)); B.y = Math.min(B.y0, B.y + B.vy * dt);
    // いちばん太い所は、口の手前で止まる。引きつづけると口がじわじわ広がって、一気にこえる。離すと、少しずつ戻る
    if (T.gate && !n && !outT && K.gate < 1) { const top = MOUTH + T.sill - K.gate * 22; if (B.y <= top) { B.y = top; B.vy = Math.max(0, B.vy); } if (U > .3 && B.y < top + 8) { K.gate = Math.min(1, K.gate + dt * U * (1 + .35 * lube + Math.min(.5, Math.abs(B.va) * .5)) / T.gate); if (K.gate >= 1) cross(); } else K.gate = Math.max(0, K.gate - dt * .12); } if (B.y === B.y0) B.vy = Math.min(0, B.vy);
    // 引きすぎると、つまんだ所がもげる
    if (held && n && U > .7 && Math.abs(B.vy) < 26) { strain += dt * (U - .55) * lerp(.5, 1.25, frac) * T.tire; if (strain > .45) once('strain', tool === 2 ? '外れそう。ゆるめて、ゆする' : 'つまんだ所が、ちぎれそう。ゆるめて、ゆする', 3); if (strain >= 1) bite(); } else strain = Math.max(0, strain - dt * .8);
    if (strain > .5) risky = true; else if (risky && strain < .15) { risky = false; if (held) { snd.saved(); once('saved', 'もちなおした', 2); } }
  };
  const inBody = (X: number, Y: number) => { const [x, y] = local(X, Y); return Math.abs(y) < B.L / 2 && Math.abs(x) < girthL(y); };
  const lay = () => { const { L, w, out, hay, spots, size } = B, whole = !K.bites, area = L * w * 1.72 * size | 0; toTray({ kind: 'big', ns: [], sub: { kind: 'giant', b: { L, w, out, hay, spots, size } }, len: L, r: w, sag: 0, area, mm: Math.round(L * MM * size), cm: Math.round(L * T.cm * size), whole, grade: whole ? T.grade : 0, worth: T.worth, type: P.kind }, OX + CX * S, Math.max(80, B.y * S)); over = true; onDone(); }; let both = false, idle = 0; // both: 二股で両側をこすっているか、idle: ゆすっているのに、大きくゆれていない秒数
  const tend = (dt: number) => { // 60Hz で足りるもの
    const { pts } = K, grips = tool === 2 || tool === 3; let tx = tip.tx, ty = tip.ty; const w = (y: number) => wide(y) - 7; // 道具の先。塊にはめりこまず、壁とのすき間へは入れる
    if (held && !pin) [tip.x, tip.y] = at(held.x, held.y); else { ty = Math.min(ty, MOUTH + T.arm); if (ty > MOUTH - 10) tx = CX + clamp(tx - CX, -w(ty), w(ty)); if (inBody(tx, ty)) { const s = tx < CX + B.x ? -1 : 1, [lx] = local(tx, ty), topY = B.y - B.L / 2; if (ty - topY < 60 && Math.abs(lx) < B.w * .6) ty = topY - 4; else tx = CX + s * Math.min(w(ty), girth(ty) + 8); } tip.x += (tx - tip.x) * Math.min(1, dt * 30); tip.y += (ty - tip.y) * Math.min(1, dt * 30); }
    if (tip.on && grips && !held && !outT) { let best = tool === 2 && has('wide') ? 84 : 58, b: Pt | null = null; for (const q of B.out) { const [x, y] = at(q.x, q.y); if (y > MOUTH + T.arm - 40 || y < 14) continue; const d = Math.hypot(x - tip.tx, y - tip.ty); if (d < best) { best = d; b = q; } } if (!b && inBody(tip.tx, tip.ty) && tip.ty < MOUTH + T.arm - 40) { const [x, y] = local(tip.tx, tip.ty); b = { x: x * .9, y }; } if (b) { held = { x: b.x * .9, y: b.y * .97 }; strain = 0; snd.grip(); buzz(12); const [x, y] = at(held.x, held.y); crumb(x, y, 4, 70); } }
    const quake = held ? Math.max(...pts.map(p => p.hp > 0 ? p.warn : 0), strain) : 0; if (quake > .45 && Math.random() < dt * lerp(3, 16, quake)) snd.groan(quake); if (held && strain > .4) { shake = Math.max(shake, strain * 4); if (Math.random() < dt * 14) snd.whiten(strain); }
    // 耳かき
    const v = Math.hypot(tip.tx - tip.lx, tip.ty - tip.ly) / dt, fast = T.fast; tip.lx = tip.tx; tip.ly = tip.ty; rubV += ((tip.on ? Math.min(v, 2200) : 0) - rubV) * Math.min(1, dt * 10); if (tip.on && tool === 1 && has('motor')) rubV = Math.max(rubV, GEAR.motor); pain = Math.max(0, pain - dt * .7); clench = Math.max(0, clench - dt * .7); clenchT += dt; sore = Math.max(0, sore - dt * (tool === 4 && tip.on ? .65 : .2));
    if (held && !pin && rubV > 150 && Math.abs(B.a) < .07 && alive().length) { idle += dt; if (idle > 5) once('beat', 'ゆれが返ってくるのに合わせて押すと、大きくゆれる', 4); }
    both = tool === 1 && tip.on && tip.ty > MOUTH + 10 && Math.abs(tip.tx - CX - B.x) < B.w * .5 && has('fork'); if (both) { tip.x = CX + B.x; tip.y = Math.min(tip.ty, MOUTH + T.arm); } // 二股: まん中に当てると、両側を同時にこする
    if (tool === 1 && tip.on && tip.y > MOUTH) { rubD += rubV * dt; const good = smooth(20, 80, rubV) * (1 - smooth(fast * .7, fast * 1.2, rubV) * .8), side = tip.x < CX ? -1 : 1; let b: Patch | null = null; for (const k of both ? [-1, 1] : [side]) { let c: Patch | null = null, d = 60; for (const p of alive()) if (p.side === k) { const q = Math.abs(edge(p).y - tip.y); if (q < d) { d = q; c = p; } } if (c) { b = c; c.hp -= dt * T.scrape * good * (both ? GEAR.fork : 1) / (c.hard ? 1.7 : 1); if (c.hp <= 0) free(c); } } if (rubD > 22) { rubD = 0; snd.kari(b ? .55 + Math.random() * .25 : .4); if (b) crumb(tip.x, tip.y, 2, 80); } if (!b && tip.ty > MOUTH + T.arm) once('arm', '奥は、耳かきでは届かない。塊をゆすって持ち上げる', 3.6); if (rubV > fast) pain += dt * 2; if (pain > 1) { pain = 0; clench = 1; clenchT = 0; sore = 1; winces++; flap = 1; shake = 18; snd.flinch(); buzz([40, 20, 40]); say('ゾウがびっくりした。やさしくこする', 2.6); } }
    if (tool === 4 && tip.on && tip.y > MOUTH + 6) { const side = tip.x < CX ? -1 : 1; let b: Patch | null = null, d = 64; for (const p of alive()) if (p.side === side) { const q = Math.abs(edge(p).y - tip.y); if (q < d) { d = q; b = p; } } // 綿棒。ふれた1か所だけに、しっかりしみこませる
      if (b) { if (K.soaked <= 0) { if (tank > 0) { sip(); K.soaked = 1; snd.drop(); } else dry(); } const by = Math.min(K.soaked, dt * 1.3); if (by > 0) { K.soaked -= by; K.lube = Math.min(1, K.lube + by * T.soak); b.hp -= by * T.melt * 1.8 / (b.hard ? 1.2 : 1); if (Math.random() < dt * 9) snd.fizz(); if (b.hp <= 0) free(b); } } }
    if (tool === 0 && tip.on && !outT) { tip.dt -= dt; if (tip.dt <= 0) { tip.dt = .24; if (tank > 0) { sip(); drops.push({ x: tip.x, y: tip.y + 8, vy: 60, side: tip.x < CX ? -1 : 1 }); snd.drop(); } else if (hintT <= 0) say('液を使い切った。あとは、ゆすって抜く', 2.6); } }
    for (const d of drops) { d.vy += 1100 * dt; d.y += d.vy * dt; if (d.y > MOUTH + 20) d.x += (CX + d.side * (wide(d.y) - 8) - d.x) * Math.min(1, dt * 14); const p = alive().filter(p => p.side === d.side).map(p => ({ p, y: edge(p).y })).sort((a, b) => a.y - b.y)[0]; if (p && d.y > p.y - 8) { d.dead = 1; K.lube = Math.min(1, K.lube + T.soak); p.p.hp -= T.melt * (has('foam') ? GEAR.first : 1) / (p.p.hard ? 1.5 : 1); if (has('foam')) { const q = foam.find(q => q.p === p.p); if (q) q.d = Math.min(GEAR.bubbleMax + q.t, q.d + GEAR.bubble); else foam.push({ p: p.p, t: 0, d: GEAR.bubble }); } snd.fizz(); for (let i = 0; i < 3; i++) bits.push({ x: d.x, y: d.y, vx: (Math.random() - .5) * 120, vy: -80, r: 2, a: 0, t: 4.2, c: '#a9ecff' }); if (p.p.hp <= 0) free(p.p); else once('lube', '液がしみて、くっつきが弱くなった', 2.4); } if (d.y > 720) { d.dead = 1; K.lube = Math.min(1, K.lube + T.soak); } } drops = drops.filter(d => !d.dead); K.lube = Math.max(0, K.lube - dt * .012);
    for (const f of foam) { f.t += dt; const wideR = 60 + f.t * 36; for (const p of alive()) if (p.side === f.p.side && Math.abs(p.ly - f.p.ly) < wideR) { p.hp -= dt * GEAR.froth * .55 / (p.hard ? 1.5 : 1); if (p.hp <= 0) free(p); } if (Math.random() < dt * 9) snd.fizz(); } foam = foam.filter(f => f.t < f.d); // 泡は、待つほど上下に広がる
    rumble += (Math.abs(B.vy) + Math.abs(B.va) * 60 - rumble) * Math.min(1, dt * 12); snd.loop('slide', outT ? 0 : clamp(rumble / 210, 0, 1) * .6 * (.55 + .45 * Math.abs(Math.sin(clock * 14))), 260 + rumble * 1.2); snd.loop('scrape', 0); snd.loop('suck', pin || tool === 2 && tip.on ? .16 : 0, 380 + strain * 500); if (!outT && Math.abs(B.vy) > 40) { shake = Math.max(shake, Math.min(5, Math.abs(B.vy) / 50)); if (Math.random() < dt * 12) crumb(CX + (Math.random() < .5 ? -1 : 1) * 92, MOUTH + 6, 1, 90); }
    if (T.gate && !alive().length && !outT && K.gate < 1 && held && B.y < MOUTH + T.sill + 8) { once('gate', 'いちばん太い所が、口につかえた。そのまま引く', 3); shake = Math.max(shake, 2 + K.gate * 9); if (Math.random() < dt * lerp(5, 18, K.gate)) { snd.groan(K.gate); buzz(5 + K.gate * 12 | 0); crumb(CX + (Math.random() < .5 ? -1 : 1) * 96, MOUTH, 1 + K.gate * 3 | 0, 60 + K.gate * 120); } }
    if (!T.gate && !alive().length && !told.half && B.y < MOUTH + 24) { told.half = 1; snd.goso(); shake = 16; buzz([30, 20, 50]); B.vy -= T.pop * .5; say('いちばん太い所が、口をこえた', 3); }
    if (!outT && !alive().length && B.y + B.L / 2 < MOUTH + 26) { outT = .001; hold = T.stop; slow = calm ? 0 : T.slow; snd.goso(); if (T.gate) snd.boom(); else snd.thud(); shake = calm ? 0 : T.shake; flap = 1; buzz([50, 30, T.gate ? 160 : 80]); crumb(CX, MOUTH, T.burst, 420); for (const r of T.gate ? [90, 150, 220, 300] : [90, 150]) rings.push({ x: CX, y: MOUTH, r, t: 0 }); B.vy = -T.pop; held = null; tip.on = false; say(K.bites ? 'ずごっと抜けた' : 'ずごっと、まるごと抜けた', 4); }
    for (const q of bits) { q.t += dt; q.vy += 620 * dt; q.x += q.vx * dt; q.y += q.vy * dt; if (q.y > MOUTH + 10 && Math.abs(q.x - CX) > wide(q.y) - 3) { q.x = CX + Math.sign(q.x - CX) * (wide(q.y) - 3); q.vx *= -.3; } } bits = bits.filter(q => q.t < 5 && q.y < 760); for (const r of rings) r.t += dt; rings = rings.filter(r => r.t < .45); shake *= Math.exp(-dt * 7); flap *= Math.exp(-dt * 1.4);
    if (outT) { outT += dt; if (outT > .8) lay(); }
  };
  // 絵
  const cave = (): Pt[] => { const L: Pt[] = [], R: Pt[] = []; for (let y = deep ? -700 : MOUTH - 22; y <= 820; y += y < 120 ? 30 : 8) { const w = deep ? lerp(T.bore + 4, wide(y), smooth(120, 226, y)) : wide(y) + (y < MOUTH ? (MOUTH - y) * 1.6 : 0); L.push({ x: CX - w, y }); R.unshift({ x: CX + w, y }); } return [...L, ...R]; };
  const drawEar = (F: Flesh) => {
    g.lineCap = g.lineJoin = 'round'; const pts = cave(), land = () => { g.beginPath(); if (deep) { g.rect(-1600, -2600, 3600, 4400); return; } g.moveTo(-1600, 262); g.bezierCurveTo(-300, 246, -120, 236, 30, 212); g.quadraticCurveTo(74, 200, 92, 224); g.lineTo(CX - 60, 300); g.lineTo(CX + 60, 300); g.lineTo(318, 224); g.quadraticCurveTo(336, 200, 380, 212); g.bezierCurveTo(520, 236, 700, 250, 2000, 262); g.lineTo(2000, 1500); g.lineTo(-1600, 1500); g.closePath(); }, fold = F.fold ?? F.edge;
    if (!deep) { g.fillStyle = F.hair; g.fillRect(-1600, -2600, 3600, 3200); for (let i = -12; i < 16; i++) { const x = -200 + i * 92; g.beginPath(); g.moveTo(x + 240, -300); g.bezierCurveTo(x + 120, -60, x, 120, x - 90, 420); stroke(30, 'rgba(255,226,206,.07)'); }
      const f = calm ? 0 : Math.sin(clock * 22) * flap * 26, shell = (d: number, c: string) => { g.beginPath(); g.moveTo(40 + d, 330); g.bezierCurveTo(-150 + d + f, 300, -210 + d + f, 60, -90 + d + f, -40 + d); g.bezierCurveTo(20, -110 + d, 330, -120 + d, 470 - d - f, -50 + d); g.bezierCurveTo(610 - d - f, 40, 560 - d - f, 300, 370 - d, 330); g.closePath(); g.fillStyle = c; g.fill(); }; shell(-6, F.edge); shell(0, F.rim); shell(24, F.ear); // 大きな耳
      for (const s of [-1, 1]) for (let i = 0; i < 4; i++) { g.beginPath(); g.moveTo(CX + s * (150 + i * 34), 20 + i * 22); g.quadraticCurveTo(CX + s * (185 + i * 38 + f * .1), 110 + i * 16, CX + s * (160 + i * 40), 190 + i * 8); g.save(); g.globalAlpha *= .45; stroke(3, F.edge); g.restore(); }
      const q = g.createRadialGradient(CX, 220, 20, CX, 180, 200); q.addColorStop(0, F.bowl[0]); q.addColorStop(.6, F.bowl[1]); q.addColorStop(1, F.bowl[2]); g.beginPath(); g.moveTo(20, 330); g.bezierCurveTo(0, 130, 80, 24, CX, 22); g.bezierCurveTo(330, 24, 410, 130, 390, 330); g.closePath(); g.fillStyle = q; g.fill(); stroke(7, fold); }
    g.save(); land(); const face = g.createLinearGradient(0, 200, 0, 720); face.addColorStop(0, F.face[0]); face.addColorStop(1, F.face[1]); g.fillStyle = face; g.fill(); g.clip(); land(); stroke(20, F.rim); for (let i = 0; i < 9; i++) for (const s of [-1, 1]) { const y = 300 + i * 52, x = CX + s * (176 + (i * 37) % 90); g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + s * 26, y + 9, x + s * 58, y - 3); g.save(); g.globalAlpha *= .5; stroke(3, F.edge); g.restore(); } poly(pts); stroke(62, F.line); poly(pts); stroke(26, mix(F.lining, '#ff8f88', clamp(sore * .7 + pain * .4, 0, 1))); g.restore();
    const hole = g.createLinearGradient(0, deep ? -300 : 214, 0, 740); hole.addColorStop(0, `rgba(${F.hole[0]},${deep ? 1 : 0})`); hole.addColorStop(.08, `rgba(${F.hole[0]},${deep ? 1 : .8})`); hole.addColorStop(.35, F.hole[1]); hole.addColorStop(.7, F.hole[2]); hole.addColorStop(1, F.hole[3]); poly(pts); g.fillStyle = hole; g.fill(); return pts;
  };
  const drawBody = (b: Lump) => { // 塊そのもの。まん中を原点にして描く
    loopPath(b.out); stroke(8, '#7d5020'); g.fillStyle = '#c98f42'; g.fill(); const { L, w } = b, was = g.globalAlpha; g.save(); loopPath(b.out); g.clip(); for (const [dx, c, a] of [[w * .55, '#a26c2c', .8], [-w * .2, '#dda957', 1], [-w * .42, '#ecc479', .9]] as [number, string, number][]) { g.globalAlpha = was * a; g.beginPath(); g.ellipse(dx, 0, w * (dx > 0 ? .75 : dx < -w * .3 ? .26 : .62), L * .49, 0, 0, TAU); g.fillStyle = c; g.fill(); } g.globalAlpha = was;
    for (let i = 0; i < 9; i++) { const y = (-.42 + i * .105) * L; g.beginPath(); g.moveTo(-w * 1.1, y + 8); g.quadraticCurveTo(-w * .2, y - 12 + (i % 3) * 8, w * 1.1, y + 10); stroke(i % 2 ? 3 : 5, 'rgba(125,80,32,.33)'); }
    g.globalAlpha = was * .75; for (const s of b.spots) { g.beginPath(); g.ellipse(s.x, s.y, s.r * 1.3, s.r, s.d * 3, 0, TAU); g.fillStyle = s.d < .5 ? '#8f5d25' : '#f3d596'; g.fill(); } g.globalAlpha = was; g.restore();
    g.lineCap = 'round'; for (const h of b.hay) { g.beginPath(); g.moveTo(h.x, h.y); g.quadraticCurveTo(h.x + Math.cos(h.a) * h.l * .5 + 4, h.y + Math.sin(h.a) * h.l * .5, h.x + Math.cos(h.a) * h.l, h.y + Math.sin(h.a) * h.l); stroke(6, '#6f6a2a'); stroke(3.2, '#cfc46a'); } // わらが混ざっている
  };
  const drawMass = () => {
    for (const p of K.pts) if (p.hp > 0) { const e = edge(p), k = (p.hard ? 25 : 18) * (.5 + .5 * p.hp), st = clamp(p.e / 16, 0, 1), m = k * (1 - st * .55), mx = (e.x + e.wx) / 2, wy = e.y + (B.y0 - B.y) * .5, c = mix(p.hard ? '#6b3f2a' : '#9c6428', '#fff3dc', clamp((p.warn - .5) * 1.1, 0, .75)); g.beginPath(); g.moveTo(e.wx, wy - k); g.quadraticCurveTo(mx, (wy + e.y) / 2 - m * .6, e.x, e.y - k); g.lineTo(e.x, e.y + k); g.quadraticCurveTo(mx, (wy + e.y) / 2 + m * .6, e.wx, wy + k); g.closePath(); g.fillStyle = c; g.fill(); stroke(2.5, 'rgba(80,46,24,.5)'); }
    if (over) return; g.save(); g.translate(CX + B.x, B.y); g.rotate(B.a); drawBody(B); if (held && strain > .15) { g.beginPath(); g.arc(held.x, held.y, 34, 0, TAU); g.fillStyle = `rgba(255,246,226,${Math.min(1, strain) * .7})`; g.fill(); } g.restore();
  };
  const draw = (quiet = false) => { const q = calm ? 0 : shake, F = HIDE; g.save(); g.translate(OX + (Math.random() - .5) * q, (Math.random() - .5) * q); g.scale(S, S); const pts = drawEar(F); reel.mark(BODY); if (outT) { drawDark(pts, F); drawMass(); } else { drawMass(); drawDark(pts, F); if (carry('light')) see(); }
    suds(foam.map(f => { const e = edge(f.p); return { x: (e.x + e.wx) / 2, y: e.y, w: 22 + f.t * 4, k: Math.min(1, f.t * 3) * clamp((f.d - f.t) * 2, 0, 1) }; }));
    if (!quiet) { reel.mark(TOP); drawGrits(bits, drops, rings); const { x, y } = tip, s = x < CX ? -1 : 1, inn = y > MOUTH && (!held || !!pin), P = inn ? [[x, y], [x, lerp(y, MOUTH, .5)], [CX + s * 78, MOUTH - 20], [CX + s * 60 + 40, -240]] : [[x, y], [x + 14, y - 60], [x + 34, y - 140], [x + 90, y - 460]]; if (!over && !outT) { if (both) { for (const k of [-1, 1]) { const ex = CX + k * (wide(y) - 14); drawGrip([[ex, y], [ex, lerp(y, MOUTH, .6)], [CX + k * 78, MOUTH - 20], [CX + 30, -240]], 1.6, 0, k, 0, 1); } } else drawGrip(P, 1.6, held && !pin ? 11 : 17, s, clamp(K.soaked, 0, 1), tool); if (pin && held) { const [hx, hy] = at(held.x, held.y); drawGrip([[hx, hy], [hx - 14, hy - 60], [hx - 34, hy - 140], [hx - 90, hy - 460]], 1.6, 0, 1, 0, 2); } } wince(clenchT, 96, 190); } g.restore(); };
  const see = () => { for (const p of alive()) { const e = edge(p); gauge((e.x + e.wx) / 2 - p.side * 8, e.y, p.hard ? 13 : 10, p.hp, p.warn > .6 ? '#fff6dc' : p.hard ? '#ff7a6b' : '#ffe08a'); } once('see', '透けて見える。輪は、まだくっついている所。赤いのは頑固', 4); }; // 耳のライト
  const drawDark = (pts: Pt[], F: Flesh) => { const k = carry('light') ? .3 : 1; g.save(); poly(pts); g.clip(); const d = g.createLinearGradient(0, 330, 0, 700); d.addColorStop(0, 'rgba(45,32,38,0)'); d.addColorStop(.5, `rgba(45,32,38,${.45 * k})`); d.addColorStop(1, `rgba(45,32,38,${.93 * k})`); g.fillStyle = d; g.fillRect(-100, 320, 700, 560); g.restore(); for (const s of [-1, 1]) { const w = wide(MOUTH + 6); g.beginPath(); g.ellipse(CX + s * (w + 13), MOUTH + 4, 14, 24, s * .4, 0, TAU); g.fillStyle = mix(F.lip, '#ff8f88', clamp(sore * .7, 0, 1)); g.fill(); g.beginPath(); g.ellipse(CX + s * (w + 10), MOUTH - 4, 5, 9, s * .4, 0, TAU); g.fillStyle = 'rgba(255,240,236,.6)'; g.fill(); } };
  return { kind: 'giant', worth: (p: Plug) => GIANTS[p.giant! - 1].worth, get T() { return T; }, open(i: Big, done: () => void) { P = PLUGS[i.plug]; T = GIANTS[P.giant! - 1]; deep = i.plug > 0; onDone = done; i.sec ??= bare({}); K = (i.sec.sub ??= make(P)) as Kept; B = K.B; told = i.sec.told; held = null; pin = null; foam = []; both = false; idle = 0; over = false; tip = nib(); tip.ty = tip.y = 170; bits = []; drops = []; rings = []; sore = clench = pain = shake = strain = rubV = rubD = outT = flap = rumble = 0; clenchT = 9; if (!told.start) { told.start = 1; say(T.gate ? 'とんでもなく大きい。ゆれも重い' : '大きいのがつまっている。つまんで、ゆすってみる', 6); } this.fit(); },
    run(dt: number) { acc += dt; while (acc >= 1 / 240) { acc -= 1 / 240; if (!over) step(1 / 240); } if (!over) tend(dt); else snd.loop('slide', 0); }, draw,
    aim(x: number, y: number) { tip.tx = (x - OX) / S; tip.ty = y / S; }, press() { if (pin && (tool === 2 || tool === 3)) { pin = null; held = null; } tip.lx = tip.tx; tip.ly = tip.ty; tip.dt = 0; tip.on = !outT && !over; }, lift() { if (held && !pin && tool === 2 && tip.on && alive().length && has('hold')) { pin = { x: tip.tx, y: tip.ty }; snd.grip(); once('pin', 'はりついた。引いたまま、ほかの道具を使える', 3); } if (!pin) held = null; tip.on = false; },
    fit() { S = Math.min(W / 390, (H - 112 * U) / 690); OX = W / 2 - CX * S + Math.max(0, 102 * U - (W / 2 - Math.max(128, T.bore) * S)); }, anchor: () => ({ x: OX + CX * S, y: 330 * S, r: 96 * S }), keep() { held = null; pin = null; B.vx = B.vy = B.va = 0; },
    state(i: Big) { const k = i.sec!.sub as Kept, left = (s: number) => { const q = k.pts.filter(p => p.side === s); return q.reduce((a, p) => a + Math.max(0, p.hp), 0) / (q.length || 1); }; return { hp: [left(-1), left(1)], top: PLUGS[i.plug].top, len: over && K === k ? 0 : 200 }; },
    laid(i: Piece) { const s = i.sub as unknown as { kind: string; r: number; b: Lump }; if (s.kind === 'lump') { const r = s.r; g.beginPath(); g.arc(0, 0, r, 0, TAU); stroke(4, '#7d5020'); g.fillStyle = '#d29a4a'; g.fill(); g.beginPath(); g.ellipse(-r * .3, -r * .35, r * .35, r * .2, -.4, 0, TAU); g.fillStyle = '#ecc479'; g.fill(); } else { g.save(); g.rotate(-TAU / 4); drawBody(s.b); g.restore(); } },
    get S() { return S; }, get OX() { return OX; }, get tense() { return strain; }, get pain() { return pain; }, get tip() { return tip; }, get over() { return over; }, get body() { return B; }, get patches() { return K.pts; }, get left() { return alive().length; }, get gate() { return K.gate; }, get held() { return held; }, get pin() { return pin; }, get bites() { return K.bites; }, get outT() { return outT; }, get lube() { return K.lube; }, at, edge, wide, MOUTH, CX };
})();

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
let soaked = 0; // 綿棒が吸った液
let peg: Pt | null = null, froth: { i: number; side: number; t: number; d: number }[] = [], both = false; // peg: 手を離しても吸盤が引いている先、froth: 泡、both: 二股で両側をこすっているか
let sway = 0, jolt = 0; // ばねのピンセット: 次にゆれるまで、ゆれている度合い
let off = { x: 0, y: 0 }; // はりついた吸盤を持ち直したときの、指とのずれ
let tongs = false; // ピンセットで頭をつまんでいるか
let puffV = 0, camOut: number | null = null, pops = 0, pain = 0, clenchT = 9, fv = 0, mv = 0, eff = 0, rubT = 0, tip: { x: number; y: number; tx: number; ty: number; lx: number; ly: number; on: boolean; dt?: number } = { x: 195, y: 190, tx: 195, ty: 190, lx: 195, ly: 190, on: false }, rod: { y: number; side: number; tr: number; ly: number; over?: boolean; near?: boolean } = { y: 200, side: -1, tr: 0, ly: 190 }, onDone = () => {};
const make = (p: Plug, id: number): Section => { // はじめて開いたときに、節とつなぎとくっつきを作る
  const r = rnd(71 + id * 13), side = p.mat;
  const node = p.w.map((w, i) => {
    const y = p.top + i * GAP, own = side && i < side[0].length, sk = own ? [0, 1].map((k): Stuff => ({ d: 'dry', p: 'puff' } as Record<string, Stuff>)[side[k][i]] ?? 'goo') : undefined; return { sk, ws: own ? [0, 0] : undefined, kind: sk ? sk.includes('dry') ? 'dry' : sk.includes('puff') ? 'puff' : 'goo' : '', tone: p.tone, hump: p.humps?.find(k => k[0] === i)?.[1] ?? 0, w0: w, body: p.body?.[i], knobs: p.knobs?.filter(k => k[0] === i).map(k => k.slice(1)), arc: p.arc?.[i], rim: p.body && [-1, 1].map(d => Math.max(...p.body![i].map(([, o, b]) => d * o + b), ...p.knobs!.filter(k => k[0] === i).map(([, , o, q]) => d * o + q))), roll: p.roll, rough: p.rough, gloss: p.gloss, x: cx(y), y, y0: y, vx: 0, vy: 0, w, wet: 0, off: 0, open: [0, 0], gone: false,
      bump: [r(), r(), r(), r()].map(v => v * 2 - 1), mark: Array.from({ length: 7 }, () => ({ u: r() * 1.7 - .85, v: r() - .5, r: 2 + r() * 5, a: r() * TAU, k: r() })) } as WaxNode;
  });
  const link = p.w.slice(1).map((_, i) => ({ rest: GAP, base: GAP, bend: 0, str: side || p.bend ? T.flat : i === 2 ? .86 : i === 10 ? .92 : 1, tired: 0, cut: false, crack: 0, z: r() * 2 - 1 }));
  const stick = p.stick.map(([i, side, strong]) => ({ i, side, strong: !!strong, goo: K2(node[i], side) === 'goo', hp: 1, seed: r(), load: 0, y0: node[i].y0, dug: false }));
  if (p.bend) link.forEach((l, i) => { l.base = l.rest = Math.hypot(node[i + 1].x - node[i].x, GAP); });
  return { node, link, stick, humps: (p.humps ?? []).map(([i, side]) => ({ i, side, y: p.ledge![side < 0 ? 0 : 1], bend: 0, done: false, why: '' as Why })), tornN: 0, lit: p.top + 40, told: {} };
};
const open = (i: Big, done: () => void) => { // 途中で上からに戻ったものは、戻ったときのまま開く
  alt = own = null; soaked = 0; const p = PLUGS[i.plug]; if (p.chain || p.wind || p.giant) { stage(i, done); own = p.chain ? chain : p.wind ? wind : giant; own.open(i, () => { phase = 'end'; done(); }); ({ node, told } = i.sec!); return; }
  if (p.twins) { stage(i, done); twin.open(i); alt = twin; return; }
  T = times({ ...SIDE, ...p.tune }, 'side'); soaked = 0; P = PLUGS[i.plug]; HW = canalOf(P); END = HW.at(-1)![0]; fit(); deep = i.plug > 0; last = i.plug === PLUGS.length - 1; N = P.w.length; BELLY = P.belly[0]; REACH = P.reach; mat = !!P.mat; bent = !!P.bend; lean = 0; caught = null; peg = null; froth = []; both = false; onDone = done; i.sec ??= make(P, i.plug); ({ node, link, stick, humps, tornN, lit, told } = i.sec); if (humps.length && !mat && !told.bump) { told.bump = 1; say('黒いこぶは固い。通るすき間がないと、出っぱりに引っかかる', 5); }
  bits = []; drops = []; sparks = []; rings = []; goo = []; reds = []; grab = -1; tension = slipT = shake = outT = cork = glow = puff = puffV = pain = sore = clench = fv = eff = rubT = 0; clenchT = 9; camOut = null; popped = false; phase = 'play';
  const h = headOf(); cam = h < 0 ? 0 : Math.min(0, node[h].y - 180); tip = { x: 195, y: 190, tx: 195, ty: 190, lx: 195, ly: 190, on: false }; rod = { y: 200, side: -1, tr: 0, ly: 190 };
};
const stage = (i: Big, done: () => void) => { // 節とばねで動かない大物のために、穴と道具だけを用意する
  T = times({ ...SIDE, ...PLUGS[i.plug].tune }, 'side'); P = PLUGS[i.plug]; HW = canalOf(P); END = HW.at(-1)![0]; fit(); deep = i.plug > 0; last = i.plug === PLUGS.length - 1; N = 0; BELLY = 0; REACH = P.reach; mat = false; bent = !!P.bend; lean = 0; caught = null; peg = null; froth = []; both = false; onDone = done; node = []; link = []; stick = []; humps = [];
  bits = []; drops = []; sparks = []; rings = []; goo = []; reds = []; grab = -1; tension = slipT = shake = outT = cork = glow = puff = puffV = pain = sore = clench = fv = eff = rubT = cam = 0; clenchT = 9; camOut = null; popped = false; phase = 'play'; tongs = false; lit = END; tornN = 0; told = i.sec?.told ?? {}; tip = { x: 195, y: 190, tx: 195, ty: 190, lx: 195, ly: 190, on: false }; rod = { y: 200, side: -1, tr: 0, ly: 190 };
};
const keep = (i: Big) => own ? own.keep() : alt ? alt.keep(i) : Object.assign(i.sec!, { tornN, lit, told });
const state = (i: Big) => { const pl = PLUGS[i.plug]; if (pl.chain) return chain.state(i); if (pl.wind) return wind.state(i); if (pl.giant) return giant.state(i); if (i.sec?.halves) return twin.state(i); // 上からの絵に映すための、いまの様子。左右それぞれ残っているくっつきの割合、頭の深さ、長さ
  const s = i.sec!, h = s.node.findIndex(n => !n.gone), left = (k: number) => { const a = s.stick.filter(q => q.side === (k ? 1 : -1)); return a.reduce((t, q) => t + (s.node[q.i].gone ? 0 : q.hp), 0) / a.length; }; return { hp: [left(0), left(1)], top: h < 0 ? END : s.node[h].y, len: h < 0 ? 0 : s.node.at(-1)!.y - s.node[h].y };
};
const thirsty = (s: string) => { if (!kit().includes(0)) { say('ねばる所が残っている。つまんで、のばして切る', 3.4); return; } if (tank <= 0) { dry(); return; } say(s, 3.4); nudge = 0; nudgeT = 3.4; };
const reach = () => { const h = headOf(); return bent ? P.reach : told.far ? END - 40 : tornN && h > 0 ? Math.max(REACH, Math.min(END - 40, node[h].y + 200)) : REACH; }; // 手前が取れると、奥まで届く。液がなくて引いても抜けないときは、つきあたりまで届くようにして、詰まらせない
const headOf = () => node.findIndex(n => !n.gone);
const tailOf = (i: number) => { while (i < N - 1 && !link[i].cut) i++; return i; };
const frontier = (side: number) => { // その側で、上から最初に残っているくっつき
  let best: WaxStick | null = null; for (const s of stick) if (s.side === side && s.hp > 0 && !node[s.i].gone && (!best || s.i < best.i)) best = s; return best;
};
const fat = (n: WaxNode, side = 0): number => !n.sk ? 0 : side ? K2(n, side) === 'puff' ? W2(n, side) : 0 : Math.max(fat(n, -1), fat(n, 1)); // ふくらみ具合（0〜1）
const plugged = (side: number) => { const h = headOf(); if (h >= 0) for (let i = h; i < N; i++) if (fat(node[i], side) > .4) return i; return -1; }; // その側で、すき間をふさいでいる所
const swell = (dt: number) => { // 液を吸った所が太り、となりの皮を壁から押しはがす。しぼむとき、中がすかすかになる
  for (let i = 0; i < N; i++) { const n = node[i]; if (!n.sk?.includes('puff')) continue; let sum = 0;
    for (const k of [0, 1]) { if (n.sk[k] !== 'puff') continue; const was = n.ws![k]; n.ws![k] = Math.max(0, was - T.ebb * dt); sum += n.ws![k]; if (was <= 0) continue; for (const j of [i - 1, i]) if (link[j] && !link[j].cut) hurt(j, (was - n.ws![k]) * T.tire / 2);
      if (n.ws![k] > .3 && !n.gone) for (const s of stick) if (s.side === (k ? 1 : -1) && s.hp > 0 && Math.abs(s.i - i) < 3 && !node[s.i].gone) { s.hp -= dt * T.shove * n.ws![k] * (s.goo ? .15 : s.strong ? .5 : 1); if (s.hp <= 0) { freeStick(s, true); if (!told.shove && hintT <= 0) { told.shove = 1; say('ふくらんで、となりの皮がはがれた', 2.6); } } } }
    const to = n.w0 * T.swell * Math.max(sum / 2, Math.max(...n.ws!.map((w, k) => n.sk![k] === 'puff' ? w : 0)) * .8), d = (to - (n.fat ?? 0)) * Math.min(1, dt * 5); n.fat = (n.fat ?? 0) + d; n.w += d;
  }
};
const widthAt = (n: WaxNode) => n.w - (bent ? T.shave : 2.5) * (n.open[0] + n.open[1]);
const dugAt = (i: number, side: number) => { let s: WaxStick | null = null; for (const k of stick) if (k.side === side && (k.i >= i ? !s || s.i < i || k.i < s.i : !s || s.i < k.i)) s = k; return !!s?.dug; }; // 曲がり角: その節の、その側の皮を、耳かきで削ってあるか

const crumb = (x: number, y: number, n: number, pow: number, wet = 0) => { for (let i = 0; i < n && bits.length < 140; i++) { const a = Math.random() * TAU, v = pow * (.3 + Math.random()); bits.push({ x: x + Math.cos(a) * 4, y: y + Math.sin(a) * 4, vx: Math.cos(a) * v, vy: Math.sin(a) * v - pow * .4, r: 1.4 + Math.random() * 3.6, a: a, s: (Math.random() - .5) * 12, t: 0, wet, k: Math.random() }); } };
const spark = (x: number, y: number, n: number, pow: number, c = '#fff3cf') => { for (let i = 0; i < n; i++) { const a = Math.random() * TAU, v = pow * (.3 + Math.random()); sparks.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, t: 0, d: .5 + Math.random() * .7, r: 2 + Math.random() * 4, c }); } };
const edge = (i: number, side: number) => { const n = node[i]; return { x: n.x + side * widthAt(n) * (n.rim?.[side < 0 ? 0 : 1] ?? 1), y: n.y }; };

const freeStick = (s: WaxStick, pulled: boolean) => {
  s.hp = 0; const y = node[s.i].y, wy = bent ? y : node[s.i].y0, w = s.side * half(wy) + cx(wy);
  crumb(w, y, s.strong ? 12 : 5, s.strong ? 130 : 70, node[s.i].wet); node[s.i].vx -= s.side * (s.strong ? 90 : 45);
  if (pulled) snd.snap(Math.max(-3, 12 - stick.filter(k => k.hp > 0).length)); else snd.peel(s.strong);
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
// 引っかかる所をゆるめる。耳かきは角をかいて丸くし、ピンセットは小さくゆすって遊びを作る。半分ずつで、どちらも上限がある。塊は割れないので、まるごとのまま
const EASE = { file: 1.5, rock: 1.4, gentle: [25, 90], rough: [520, 950], by: .25, give: .12, slim: 8, near: 30 }; // かく、ゆするのにかかる秒数、ちょうどよい速さ、強すぎる速さ、黒いこぶが曲がりにくくなる分、耐えられる量が増える分、知恵の輪のこぶが引っこむ分、とどく近さ
type Knob = { file?: number; rock?: number; full?: boolean }; const easeOf = (k: Knob) => ((k.file ?? 0) + (k.rock ?? 0)) / 2;
const easing = (k: Knob, dt: number, v: number, x: number, y: number) => { // 戻り値: 強すぎた分（0〜1）。強くやると、ゆるまずに傷む
  const pick = tool === 1, was = (pick ? k.file : k.rock) ?? 0, hard = smooth(EASE.rough[0], EASE.rough[1], v), good = smooth(EASE.gentle[0], EASE.gentle[1], v) * (1 - hard), now = Math.min(1, was + dt * good / (pick ? EASE.file : EASE.rock)); if (pick) k.file = now; else k.rock = now;
  if (hard > .2) { if (Math.random() < dt * 12) { snd.zari(); crumb(x, y, 2, 80); } if (hintT <= 0) say('強すぎて、欠けそう。もっとやさしく', 2.4); return hard; }
  if (now > was && Math.random() < dt * 11) { if (pick) { snd.kari(.7 + now * .7); crumb(x, y, 1, 45); } else { snd.creak(now * .45); snd.tick(.6 + now); } spark(x, y, 1, 60, '#ffe9a8'); buzz(4); }
  if (was < 1 && now >= 1) { const all = easeOf(k) >= 1; k.full = all; snd.saved(); buzz(12); spark(x, y, all ? 12 : 6, 120, '#ffe9a8'); say(all ? 'いっぱいまでゆるんだ。あとは、引き方しだい' : pick ? '角が丸くなった。かくのは、ここまで' : '遊びができた。ゆするのは、ここまで', 3); } return 0;
};
const roomFor = (k: Hump) => node[k.i].open[k.side < 0 ? 1 : 0], squash = (k: Hump, to: number) => (1 - T.ease * smooth(.35, .75, -to * k.side) * roomFor(k)) * (1 - EASE.by * easeOf(k)) * (1 - T.ease * smooth(...T.soften as [number, number], node[k.i].wet)); // こぶが当たったときに曲げられる量。to: 引く向き
const brace = (k: Hump, l: WaxLink) => lerp(T.hold, T.thin + EASE.give * easeOf(k), node[k.i].open[0] * node[k.i].open[1]) * lerp(.55, 1, clamp(l.str / T.flat, 0, 1)); // それに耐えられる量
const tug = (): Pt => ({ x: tip.tx + off.x, y: tip.ty + off.y }); // 指が引いている先
const corner = (dt: number) => {
  const want = grab >= 0 ? clamp(((peg ?? tug()).x - cx(node[grab].y)) / T.lean, -1, 1) : 0; lean += (want - lean) * Math.min(1, dt * 12); caught = null;
  for (const k of humps) {
    const n = node[k.i], d = n.y - k.y, at = k.i < Math.min(15, N - 3) ? k.i : k.i - 1, l = link[at]; if (k.done) continue;
    if (d < -14) { k.done = true; l.bend = 0; if (grab >= 0 && loaded(k)) { snd.over(); spark(n.x + k.side * n.w, n.y, 6, 120, '#ffe9a8'); buzz(14); } continue; }
    let over = 0;
    if (d < 14 && loaded(k)) {
      const [o0, o1] = n.open, room = k.side < 0 ? o1 : o0, both = o0 * o1, S = squash(k, lean);
      over = S - brace(k, l); if (over > 0) { n.stop = true; k.why = both > .5 ? 'thin' : room < .5 ? 'room' : 'lean'; if (grab >= 0 && (!caught || k.bend > (caught as Hump).bend)) caught = k; k.bend += dt * lerp(.6, 1, S) * smooth(.2, .9, tension) / T.snapT; }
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
    const n = node[grab], to = peg ?? tug(); let fx = T.cupK * (to.x - n.x) - 1.7 * n.vx, fy = T.cupK * (to.y - n.y) - 1.7 * n.vy, m = Math.hypot(fx, fy), cap = lerp(T.cupCap, T.cupCapWet, n.wet) * (tongs ? T.tongs : 1), most = peg ? cap * GEAR.held : cap;
    if (m > most) { fx *= most / m; fy *= most / m; m = Math.min(m, peg ? most : m); }
    F = { fx, fy }; tension = clamp(-fy / cap, 0, 1);
    const speed = Math.abs(n.vy);
    slipT = m >= cap && speed < 30 && !tongs ? slipT + dt : Math.max(0, slipT - dt * 2);
    if (slipT > T.cupSlip) { grab = -1; off = { x: 0, y: 0 }; slipT = 0; tip.on = false; F = null; snd.slip(); if (!bent && tank <= 0 && !told.far && [-1, 1].some(d => { const f = frontier(d); return f && node[f.i].y > reach(); })) { told.far = 1; say('滑った。奥のくっつきを、耳かきでこすってみる', 3.4); } else if (stick.some(s => s.goo && s.hp > 0 && s.i >= headOf())) thirsty('滑った。ねばる所を、液で溶かす'); else say(node.some(q => !q.gone && fat(q) > .35) ? '滑った。ふくらんだ所が、つっかえている' : '滑った。くっつきを減らしてから引く', 3); }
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
    if (bent && !s.goo) { // 皮は壁をこすりながら、塊と一緒に滑る。液では溶けるが、隙間はできない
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
    const sq = Math.max(0, widthAt(n) * lerp(1, .93, n.fat ? 0 : n.wet) - half(n.y) - tight(n.y)) * T.squeeze * (1 - .72 * (n.fat ? 0 : n.wet)) * (held ? grip : 2), stop = sq * dt / m;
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

const knobAt = (f: WaxStick | null, lim: number) => { let b: Hump | null = null, d = EASE.near; if (!bent) return b; for (const k of humps) { const n = node[k.i], q = Math.abs(n.y - rod.y); if (k.done || n.gone || k.side !== rod.side || q > d || f && f.i <= k.i + 1 && lim - rod.y <= 44) continue; d = q; b = k; } return b as Hump | null; }; // 道具の先がとどいている黒いこぶ。手前のくっつきが残っていると、とどかない
const loosen = (k: Hump, dt: number, v: number) => { const n = node[k.i], x = n.x + k.side * n.w * .9, bad = easing(k, dt, v, x, n.y); touched = true; n.ease = easeOf(k); if (tool === 3) n.vx += Math.sign(tip.tx - tip.x) * dt * 260; if (bad > 0 && k.i < N - 1 && !link[k.i].cut) hurt(k.i, dt * bad * T.rubCrack); };
const pinch = (dt: number, f: WaxStick | null, lim: number, v: number) => { // ピンセット: くっつきを1つずつ外す。ねばる所は、のばして切る。黒いこぶは、まわりのくっつきを外したあと、いちばん手前の1つだけつまみ取れる
  const k = humps.find(k => !k.done && !node[k.i].gone), y = rod.y, near = knobAt(f, lim); touched = true;
  if (near && v > EASE.gentle[0] && !((k?.pinch ?? 0) > .3)) { loosen(near, dt, v); return; }
  if (k && !told.pluck && k.side === rod.side && Math.abs(node[k.i].y - y) < 34 && !(f && f.i <= k.i + 1 && lim - y <= 44)) { if (node[k.i].wet < T.pluckWet) { if (hintT <= 0) say('固くて、もげない。小さくゆすると、少しゆるむ', 3); return; } k.pinch = (k.pinch ?? 0) + dt / T.pluck; if (Math.random() < dt * 9) { snd.creak(k.pinch); crumb(tip.x, y, 1, 50); } if (k.pinch >= 1) { const n = node[k.i]; told.pluck = 1; k.done = true; n.hump = 0; crumb(n.x + k.side * n.w, n.y, 14, 130); snd.over(); snd.peel(true); buzz(18); say('こぶがもげた。つまみ取れるのは、これだけ', 3); } return; }
  if (!f || lim - y > 44) return; f.hp -= dt * (f.goo ? T.pinchGoo : T.pinch) * (1 + W2(node[f.i], f.side)); const wx = cx(y) + rod.side * (half(y) - 5);
  if (f.goo) { if (Math.random() < dt * 5) { snd.necha(); goo.push({ x0: wx, y0: node[f.i].y, t: 0 }); } if (f.i < N - 1 && !link[f.i].cut) hurt(f.i, dt * T.pinchTear * (1 - W2(node[f.i], f.side))); } else if (Math.random() < dt * 9) snd.tick(.8);
  if (f.hp <= 0) { f.dug = true; freeStick(f, false); }
};
const swab = (dt: number) => { // 綿棒: 乾いた所のぬれを吸い、ねばる所と黒いこぶだけをぬらす。ふくんだ液がなくなると、液の残りから1滴ふくむ
  const k = rod.side < 0 ? 0 : 1, f = frontier(rod.side); let did = 0; sore = Math.max(0, sore - dt * SWAB.calm); touched = true;
  const by = node.map((n, i) => ({ n, i })).filter(({ n, i }) => !n.gone && (Math.abs(n.y - rod.y) <= SWAB.near || f?.i === i && n.y - rod.y < 60)), add = (n: WaxNode, v: number) => { if (n.ws) { n.ws[k] += v; n.wet = (n.ws[0] + n.ws[1]) / 2; } else n.wet += v; };
  const thirst = by.filter(({ n, i }) => W2(n, rod.side) < SWAB.full && (n.hump === rod.side || (n.sk ? n.sk[k] === 'goo' : !mat && !bent && f?.i === i))), damp = by.filter(({ n }) => n.sk ? n.sk[k] === 'dry' : bent && !n.hump);
  for (const { n } of damp) { const was = W2(n, rod.side), v = Math.min(was, dt * SWAB.draw * (.35 + was)); add(n, -v); soaked = Math.min(SWAB.load * 3, soaked + v); did += v; }
  if (thirst.length && soaked <= 0) { if (tank > 0) { sip(); soaked = SWAB.load; snd.drop(); } else dry(); }
  if (soaked > 0) for (const { n } of thirst) { const v = Math.min(soaked, dt * SWAB.give / thirst.length); add(n, v); soaked -= v; did += v; }
  if (did > dt * .02 && Math.random() < dt * 9) { snd.fizz(); spark(tip.x, rod.y, 2, 34, '#a9ecff'); }
};
const split = (dt: number) => { // 二股の耳かき: 塊をまたいで、両側のくっつきを同時にこする。片側だけ残したいときは、いつもどおり壁ぎわへ寄せる
  both = true; touched = true; eff = smooth(...T.gentle as [number, number], fv) * lerp(1, T.roughEff, smooth(...T.rough as [number, number], fv)) * (1 - sore * .3); let hit = false;
  for (const d of [-1, 1]) { const s = frontier(d); if (!s) continue; const n = node[s.i], sw = W2(n, d), y = n.y - rod.y; if (y < -GEAR.forkUp || y > GEAR.forkDown || n.y > reach()) continue; hit = true;
    const tacky = s.goo ? 1 - smooth(.15, .5, sw) : 0; s.hp -= dt * eff * GEAR.fork * (s.strong ? T.scrapeStrong : T.scrape) * (1 + sw * 1.4) * lerp(1, tornN ? T.gooTorn : T.gooRub, tacky);
    if (rod.tr > 17) { const x = cx(n.y) + d * (half(n.y) - 5); if (tacky >= .5) { if (Math.random() < .5) goo.push({ x0: x, y0: n.y, t: 0 }); snd.necha(); } else { spark(x, n.y - 6, 2, 95, '#ffe9a8'); crumb(x, n.y - 6, 1, 50, n.wet); } }
    if (s.hp <= 0) { s.dug = true; freeStick(s, false); } }
  if (rod.tr > 17) { rod.tr = 0; if (hit) snd.kari(.85); } return hit ? .35 : 0;
};
const bubble = (dt: number) => { // 泡の液: 落ちた所にとどまり、上下へ広がりながら、しみ続ける。乾いた所はよける
  for (const f of froth) { f.t += dt; const r = 1 + Math.min(2, Math.floor(f.t)), k = f.side < 0 ? 0 : 1; for (let o = -r; o <= r; o++) { const n = node[f.i + o]; if (!n || n.gone) continue; const v = dt * T.drop * GEAR.froth * (Math.abs(o) === r ? .5 : 1); if (!n.sk) n.wet += v; else if (n.sk[k] === 'goo') n.ws![k] += v; } if (Math.random() < dt * 9) snd.fizz(); }
  froth = froth.filter(f => f.t < f.d && !node[f.i].gone);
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
  if (mat) swell(dt);
  if (mat) for (let i = 0; i < N; i++) { // 粘る所どうしは、下へも左右へもしみる。乾いた所へは広がらない
    const n = node[i], m = node[i + 1]; if (!n.sk) continue; for (const k of [0, 1]) { if (n.sk![k] === 'puff') continue; if (n.sk![k] === 'dry') { n.ws![k] = Math.max(0, n.ws![k] - T.dryOff * dt); continue; } if (m?.sk && !link[i].cut && m.sk[k] === 'goo') { const f = (n.ws![k] - m.ws![k]) * T.seep * 2.4 * dt; n.ws![k] -= f * .6; m.ws![k] += f; } }
    if (n.sk![0] === 'goo' && n.sk![1] === 'goo') { const f = (n.ws![0] - n.ws![1]) * T.cross * dt; n.ws![0] -= f; n.ws![1] += f; }
    n.ws = n.ws!.map(v => clamp(v, 0, 1)); n.wet = (n.ws![0] + n.ws![1]) / 2;
  } else if (!bent) for (let i = N - 2; i >= 0; i--) if (!link[i].cut) { const f = (node[i].wet - node[i + 1].wet) * T.seep * dt; if (f > 0) { node[i].wet -= f * .35; node[i + 1].wet += f; } }
  if (peg && caught) { letGo(); say('こぶに当たって、吸盤が外れた', 3); } // 折れる前に、自分で外れる
  bubble(dt); jolt *= Math.exp(-dt * 9);
  if (tongs && grab >= 0 && !outT && tension > .15 && fv < GEAR.rest && has('spring')) { sway += dt; if (sway > GEAR.twitch) { sway = 0; jolt = 1; snd.kari(.7); buzz(6); node[grab].vx += (flip = -flip) * 60; for (const d of [-1, 1]) { const f = frontier(d); if (!f || f.i > tailOf(grab)) continue; f.hp -= GEAR.jolt * (f.strong || f.goo ? .4 : 1); const e = edge(f.i, d); crumb(e.x, e.y, 1, 45); if (f.hp <= 0) { f.dug = true; freeStick(f, false); } } } } else sway = 0; // ばねのピンセット: 頭をつまんで止めると、塊がゆれて、手前のくっつきから少しずつゆるむ
  for (const n of node) { n.wet = clamp(n.wet, 0, 1); if (!n.gone && n.wet > .15 && n.y > 240 && Math.random() < dt * n.wet * 1.6) { sparks.push({ x: n.x + (Math.random() * 2 - 1) * n.w * .9, y: n.y, vx: 0, vy: -26, t: 0, d: .6, r: 1.5 + Math.random() * 2.5, bub: 1 }); if (Math.random() < .5) snd.fizz(); } }
  // 道具
  const want = { x: tip.tx, y: tip.ty }, hy = head < 0 ? END - 14 : node[head].y - 16, inX = Math.abs(want.x - cx(MOUTH)) < 110;
  let scr = 0;
  if (mat && head >= 0) for (let i = head; i < N; i++) for (const k of [0, 1]) { // 乾いた所は、ぬれると崩れる
    const n = node[i]; if (!n.sk) continue; const v = n.ws![k] - T.crumbleAt; if (n.gone || n.sk![k] !== 'dry' || v <= 0) continue; const l = i < N - 1 && !link[i].cut ? i : i - 1; if (l >= 0 && !link[l].cut) hurt(l, dt * T.crumble * (.3 + v)); n.w = Math.max(n.w0 * .82, n.w - dt * 4 * v);
    if (Math.random() < dt * 7) { crumb(n.x + (k ? 1 : -1) * n.w * .8, n.y, 2, 45); if (Math.random() < .6) snd.horo(); } if (hintT <= 0 && !told.wet) { told.wet = 1; say('乾いた所が、液で崩れてきた', 2.6); }
  }
  for (const k of goo) k.t += dt; goo = goo.filter(k => k.t < .3);
  // 指の速さを「力」の代わりに使う
  clenchT += dt; clench = clenchT < .08 ? clenchT / .08 : 1 - smooth(.4, .85, clenchT); sore = Math.max(0, sore - dt * .14); reds = reds.filter(k => (k.a -= dt * .16) > 0);
  const raw = tip.on ? Math.abs(tip.ty - rod.ly) / dt * S / near() : 0; const go = tip.on ? Math.hypot(tip.tx - tip.lx, tip.ty - tip.ly) / dt * S / near() : 0; tip.lx = tip.tx; tip.ly = tip.ty; mv += (Math.min(go, 2400) - mv) * Math.min(1, dt * 9); rod.ly = tip.ty; fv += (Math.min(raw, 2400) - fv) * Math.min(1, dt * 9); if (tip.on && tool === 1 && has('motor')) { fv = Math.max(fv, GEAR.motor); mv = Math.max(mv, GEAR.motor); } let hurting = false; eff = 0; both = false;
  if (tool === 1 || tool === 4 || tool === 3 && (grab < 0 || peg) && !tongs) {
    const far = reach();
    const f0 = frontier(rod.side), gate = Math.max(bent ? MOUTH - 14 : -1e9, f0 ? Math.min(hy, node[f0.i].y - 54) : hy); // ここより下は、壁と塊の隙間
    const deep = want.y > gate && head >= 0 && (bent || node[head].y > MOUTH - 10); let ty = Math.min(want.y, END - 14);
    const side = want.x < cx(clamp(want.y, 250, END)) ? -1 : 1;
    if (side === rod.side || rod.y <= gate + 6 || !tip.on) rod.over = false; else if (deep && Math.abs(want.x - cx(clamp(want.y, 250, END))) > (bent ? 40 : 26)) rod.over = true; // 反対側へは、いったん上まで戻って入り直す
    if (rod.over) ty = gate - 2; else if (rod.y <= gate + 6) rod.side = side;
    const f = frontier(rod.side); let lim = Infinity;
    if (deep || rod.y > gate) { lim = Math.min(far, f ? node[f.i].y - 9 : far); if (f && head > f.i) lim = END; const b = plugged(rod.side); if (b >= 0 && node[b].y - 15 < lim) { lim = node[b].y - 15; if (tip.on && ty > lim + 20 && hintT <= 0) say('ふくらんで、すき間がふさがっている', 2.4); } }
    if (clenchT < T.shut) lim = Math.min(lim, gate - 14); // 縮んでいるあいだは入れない
    const over = ty - lim; ty = Math.min(ty, lim); rod.y += clamp(ty - rod.y, -6000 * dt, 6000 * dt);
    const inn = tip.on && deep && rod.y > gate + 6 && clenchT >= T.shut, hw = half(rod.y), dist = (want.x - cx(rod.y)) * rod.side, fork = inn && tool === 1 && dist < hw * .45 && has('fork'), onWax = inn && !fork && dist < hw * (bent ? .15 : .42), intoWall = inn ? clamp((dist - hw - T.digFrom - (bent ? 18 : 0)) / 24, 0, 1) : 0; // 曲がった穴では、指のずれを大目に見る
    const quick = clamp((fv - T.painFrom) / 400, 0, 1.6), knob = inn && tool === 1 ? knobAt(f, lim) : null;
    if (inn && !onWax && !knob && tool !== 4 && (quick > 0 || intoWall > 0)) { hurting = true; pain += dt * (quick * T.pain + intoWall * T.dig * smooth(10, 60, fv)); }
    if (inn) rod.tr += fv * dt;
    if (fork) { scr = split(dt); }
    else if (tool === 4) { if (inn) swab(dt); } else if (tool === 3) { if (inn) { fv = 0; pinch(dt, f, lim, mv); } } else if (knob) { loosen(knob, dt, mv); scr = mv > EASE.gentle[0] && (knob.file ?? 0) < 1 ? .25 : 0; } else if (onWax && fv > 40) { // 塊そのものをこすると、削れて崩れやすくなる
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
    const inC = smooth(236, 262, rod.y), lane = fork ? 0 : onWax ? Math.max(dist, hw * .1) : hw - 6 + intoWall * 15, gx = rod.y > gate + 4 && head >= 0 ? cx(rod.y) + rod.side * lane : cx(rod.y) + clamp(want.x - cx(rod.y), -hw + 9, hw - 9);
    tip.x += (lerp(want.x, gx, inC) - tip.x) * Math.min(1, dt * 30); tip.y = rod.y;
  } else if (grab < 0 || peg && tool !== 2) {
    const ty = inX && head >= 0 && node[head].y > 200 ? Math.min(want.y, hy) : Math.min(want.y, END - 14), inC = smooth(236, 262, ty), hw = half(ty) - 14;
    tip.x += (lerp(want.x, cx(ty) + clamp(want.x - cx(ty), -hw, hw), inC) - tip.x) * Math.min(1, dt * 34); tip.y += (ty - tip.y) * Math.min(1, dt * 34);
  } else { tip.x = node[grab].x; tip.y = node[grab].y - 16; }
  if (!hurting) pain = Math.max(0, pain - dt * T.calmDown);
  snd.loop('scrape', tool === 1 ? scr * .3 : 0, eff > .6 ? 2700 : 800);
  if (tool === 0 && tip.on && phase === 'play' && tank <= 0) dry(); else if (tool === 0 && tip.on && phase === 'play') { tip.dt = (tip.dt ?? 0) - dt; if (tip.dt <= 0) { tip.dt = .2; drops.push({ x: tip.x, y: tip.y + 8, vy: 40, run: 0 }); sip(); } }
  if ((tool === 2 || tongs) && tip.on && grab < 0 && head >= 0 && phase === 'play' && Math.hypot(tip.x - node[head].x, tip.y - node[head].y + 16) < 34) { grab = head; off = { x: 0, y: 0 }; slipT = 0; cork = 0; { const b = P.belly.find(b => b >= head && b <= tailOf(head) && node[b].y >= NECK); popped = !bent && b === undefined; if (b !== undefined) BELLY = b; } if (bent && !told.lean) { told.lean = 1; say('左右にずらすと、引く向きが変わる', 3.4); } snd.grip(); spark(node[head].x, node[head].y - 10, 5, 60); buzz(8); }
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
      const f = frontier(d.run), goal = f && !node[f.i].gone ? node[f.i].y - 6 : node[tailOf(head < 0 ? 0 : head)].y; d.y += 330 * dt; if (mat) while (d.at! < N && node[d.at!].y < Math.min(d.y, goal)) { const n = node[d.at!++], k = d.run < 0 ? 0 : 1; if (!n.gone && n.sk?.[k] === 'dry') n.ws![k] += T.drop * T.pass; if (!n.gone && n.sk?.[k] === 'puff' && n.ws![k] < T.full) { n.ws![k] += T.drink; d.dead = 1; snd.necha(); if (!told.puff) { told.puff = 1; say('液を吸って、ふくらんだ', 3); } break; } } if (d.dead) continue; d.x = cx(d.y) + d.run * (half(d.y) - 4);
      if (d.y >= goal || head < 0) { d.dead = 1; if (head >= 0) { const at = f ? f.i : tailOf(head), foam = has('foam'), D = T.drop * (foam ? GEAR.first : 1); if (foam) { const q = froth.find(q => q.side === d.run && Math.abs(q.i - at) < 2); if (q) q.d = Math.min(GEAR.bubbleMax + q.t, q.d + GEAR.bubble); else froth.push({ i: at, side: d.run, t: 0, d: GEAR.bubble }); } for (const [o, a] of [[-2, .25], [-1, .55], [0, 1], [1, .7], [2, .4], [3, .2]]) { const n = node[at + o]; if (!n || n.gone) continue; if (!n.sk) n.wet += D * a; else { const k = d.run < 0 ? 0 : 1; if (n.sk![k] === 'goo') n.ws![k] += D * a; else if (n.sk![k] === 'puff') n.ws![k] += T.drink * a; else if (o >= 0) n.ws![k] += D * a * (o ? T.splash * (node[at].sk?.[k] === 'goo' ? .5 : 1) : T.soak); } } } }
    }
  }
  drops = drops.filter(d => !d.dead);
  // 取り出し
  if (grab >= 0) {
    const z = tailOf(grab); let low = -1e9; for (let i = grab; i <= z; i++) low = Math.max(low, node[i].y + 6);
   
    if (low < MOUTH - 14) { if (!outT) { outT = .001; snd.out(); const n = node[z]; spark(n.x, n.y, 14, 190); rings.push({ x: cx(MOUTH), y: MOUTH, t: 0, d: .5, r: 90 }); if (headOfRest(z) < 0) say(tornN ? 'ぜんぶ取れた' : 'まるごと抜けた', 3); else say('抜けた。まだ奥に残っている', 3); }
      outT += dt; if (outT > 1.7) letGo(); }
  }
  motes(dt); shake *= Math.exp(-dt * 9); glow *= Math.exp(-dt * 1.6);
  puffV += ((grab >= 0 && !popped && node[BELLY].y < NECK + 62 ? tension * 5 : 0) * 420 - puff * 420 - puffV * 9) * dt; puff += puffV * dt;
  // カメラと明かり
  let ct = 0; if (grab >= 0) ct = outT ? (camOut ??= cam - 30) : Math.min(0, node[grab].y - 250); else if (head >= 0) ct = Math.min(0, node[head].y - 180);
  const want2 = phase === 'play' ? ct : 64; cam += (want2 - cam) * Math.min(1, dt * (grab >= 0 ? 7 : 4)); 
  const deepest = head < 0 ? END + 60 : node[head].y > MOUTH ? Math.max(frontier(-1) ? node[frontier(-1)!.i].y0 : reach(), frontier(1) ? node[frontier(1)!.i].y0 : reach()) + (mat ? 74 : 44) : END;
  if (bent || carry('light')) lit = END - 82; else lit += (Math.min(deepest, head < 0 ? END + 80 : END - 82) - lit) * Math.min(1, dt * 3);
};
const motes = (dt: number) => { // 粉、光、輪
  for (const b of bits) { b.t += dt; b.vy += 620 * dt; b.x += b.vx * dt; b.y += b.vy * dt; b.a += b.s * dt; b.vx *= .985;
    if (b.y > 236) { const h = half(b.y) - 3, c = cx(b.y); if (Math.abs(b.x - c) > h) { if (b.y < 262 && Math.abs(b.x - c) > h + 24) { b.y = 236; b.vy *= -.25; b.vx *= .6; b.s *= .5; } else { b.x = c + Math.sign(b.x - c) * h; b.vx *= -.3; } } if (b.y > END - 2 - b.k * 12) { b.y = END - 2 - b.k * 12; b.vy *= -.2; b.vx *= .7; b.s = 0; } }
    if (tool === 2 && tip.on && grab < 0) { const dx = tip.x - b.x, dy = tip.y - b.y, d = Math.hypot(dx, dy); if (d < 80) { b.vx += dx / d * 3600 * dt; b.vy += dy / d * 3600 * dt; if (d < 14) { b.t = 99; snd.tick(1.5); } } } }
  bits = bits.filter(b => b.t < 5);
  for (const s of sparks) { s.t += dt; s.x += s.vx * dt; s.y += s.vy * dt; s.vx *= .95; if (!s.bub) s.vy = s.vy * .95 + 60 * dt; } sparks = sparks.filter(s => s.t < s.d);
  for (const r of rings) r.t += dt; rings = rings.filter(r => r.t < r.d);
};
const headOfRest = (z: number) => { for (let i = z + 1; i < N; i++) if (!node[i].gone) return i; return -1; };
const letGo = () => {
  if (grab < 0) return; const a = grab, z = tailOf(a); if (!peg || tool === 2) tip.on = false; grab = -1; peg = null; off = { x: 0, y: 0 };
  camOut = null; if (!outT) return; outT = 0;
  let len = 0; for (let i = a; i < z; i++) len += link[i].rest; const ns: PieceNode[] = [];
  for (let i = a; i <= z; i++) { ns.push({ ...node[i], step: i < z ? link[i].rest : 0, link: link[i] }); node[i].gone = true; }
  const c = ns[ns.length >> 1]; const lo = Math.min(...ns.map(n => (n.arc ?? 0) - n.w)), hi = Math.max(...ns.map(n => (n.arc ?? 0) + n.w)), size = sizeOf(ns.map(n => ({ ...n, w: n.w - (n.fat ?? 0) }))), whole = a === 0 && z === N - 1;
  toTray({ kind: 'big', ns, len: len + 14, r: (hi - lo) / 2, sag: (lo + hi) / 2, area: size.area, mm: Math.round(size.len * MM), whole, grade: whole ? P.size ?? 0 : 0, type: P.kind }, OX + c.x * S, (c.y - cam) * S); if (headOf() < 0) { phase = 'end'; onDone(); }
};

// 断面の絵。上からの耳と同じ色で、大きな面だけで描く
let S = 1, OX = 0;
const near0 = () => near(), near = () => Math.min(W / 390, (H - 112 * U) / 738), fit = () => { S = Math.min(W / 390, (H - 112 * U) / (END + 16)); OX = W / 2 - 195 * S; }; // near: ふつうの大きさのときの倍率。長い大物では、つきあたりまで見えるように引く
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
  const hot = clamp(sore * .5 + clench * .3, 0, 1), skin = (c: string) => mix(tint(c), '#ff9a92', hot * .5); g.lineCap = 'round'; g.lineJoin = 'round'; if (!deep) {
  g.fillStyle = LEVELS[level - 1].look.hair; g.fillRect(-1600, -2600, 3600, 3200); for (let i = -12; i < 16; i++) { const x = -300 + i * 92; g.beginPath(); g.moveTo(x + 340, -1700); g.bezierCurveTo(x + 160, -900, x - 20, -300, x - 160, 420); stroke(30, 'rgba(255,226,206,.07)'); } // 髪
  const shell = (d: number, c: string) => { g.beginPath(); g.moveTo(-6 + d, 330); g.bezierCurveTo(-26 + d, 236 - d * .3, -14 + d, 142 + d * .5, 46 + d * .7, 124 + d * .75); g.bezierCurveTo(84 + d * .4, 112 + d * .9, 96, 72 + d, 176, 62 + d); g.bezierCurveTo(292 - d * .4, 48 + d, 400 - d, 92 + d * .8, 404 - d, 206); g.lineTo(404 - d, 330); g.closePath(); g.fillStyle = c; g.fill(); };
  shell(-5, skin('#e9ac91')); shell(0, skin('#ffe0cc')); shell(30, skin('#fbbfa3')); // 耳の奥半分。左が耳たぶ、右が耳の上
  g.beginPath(); g.moveTo(74, 206); g.bezierCurveTo(84, 142, 150, 128, 214, 128); g.bezierCurveTo(276, 128, 312, 142, 324, 184); stroke(26, skin('#ffe0cc'));
  const bowl = g.createRadialGradient(195, 246, 10, 195, 226, 116); bowl.addColorStop(0, deepTint('#8a625c')); bowl.addColorStop(.62, deepTint('#c08a78')); bowl.addColorStop(1, skin('#f0b096')); g.beginPath(); g.moveTo(78, 330); g.bezierCurveTo(74, 206, 126, 158, 200, 156); g.bezierCurveTo(276, 154, 318, 196, 322, 330); g.closePath(); g.fillStyle = bowl; g.fill();
  if (glow > .02) { const q = g.createRadialGradient(195, 230, 10, 195, 200, 190); q.addColorStop(0, `rgba(255,236,190,${glow * .5})`); q.addColorStop(1, 'rgba(255,236,190,0)'); g.fillStyle = q; g.fillRect(0, 10, 390, 260); } }
  g.save(); ground(); const face = g.createLinearGradient(0, 180, 0, 900); face.addColorStop(0, skin('#fcc3a7')); face.addColorStop(1, skin('#eda58c')); g.fillStyle = face; g.fill(); g.clip(); // 切り口
  const pts = cavity(); ground(); stroke(22, skin('#ffe0cc'));
  for (const [w, c] of [[190, 'rgba(255,222,200,.22)'], [110, 'rgba(255,224,204,.34)']] as [number, string][]) { loopPath(pts); stroke(w, c); } loopPath(pts); stroke(26, mix(tint('#fff0e2'), '#ff8f88', clamp(sore * .75 + pain * .25, 0, 1) * .8));
  const blush = (y: number, side: number, a: number, r: number) => { const x = cx(y) + side * (half(y) + 6), q = g.createRadialGradient(x, y, 3, x, y, r); q.addColorStop(0, `rgba(255,96,100,${a})`); q.addColorStop(.45, `rgba(255,112,112,${a * .55})`); q.addColorStop(1, 'rgba(255,112,112,0)'); g.fillStyle = q; g.fillRect(x - r, y - r, r * 2, r * 2); };
  for (const k of reds) blush(k.y, k.side, k.a * .8, 82); if (caught && tension > .2) blush(caught.y, caught.side, .25 + caught.bend * .6, 46 + caught.bend * 30); if (pain > .02) blush(rod.y, rod.side, clamp(pain * 1.1, 0, 1), 34 + pain * 52); g.restore();
  if (deep) { const up = g.createLinearGradient(0, -420, 0, 240); up.addColorStop(0, deepTint('#d9a08a')); up.addColorStop(1, deepTint('#a8786a')); loopPath(pts); g.fillStyle = up; g.fill(); }
  const hole = g.createLinearGradient(0, 214, 0, END); hole.addColorStop(0, deep ? 'rgba(168,120,106,0)' : 'rgba(150,104,94,0)'); hole.addColorStop(.1, deepTint('#a8786a')); hole.addColorStop(.45, deepTint('#74514e')); hole.addColorStop(1, deepTint('#4d383d')); loopPath(pts); g.fillStyle = hole; g.fill();
  g.save(); loopPath(pts); g.clip(); // 筒の丸み。右の壁が光を受け、左は陰になる
  for (const d of [-1, 1]) for (const [o, w, c] of (d < 0 ? [[2, 34, 'rgba(46,28,34,.2)'], [0, 14, 'rgba(46,28,34,.2)']] : [[8, 30, 'rgba(255,214,186,.13)'], [2, 12, 'rgba(255,224,200,.2)']]) as [number, number, string][]) { const q: Pt[] = []; for (let y = deep ? -1100 : 246; y <= END + 10; y += y < 200 ? 30 : 12) q.push({ x: cx(y) + d * ((y < 230 ? tube(y) : half(y)) - o), y }); g.lineCap = 'butt'; g.beginPath(); curve(q); stroke(w, c); }
  if (!last) { g.restore(); return; } const e = clamp((lit - END + 82) / 120, 0, 1), c = cx(END); g.beginPath(); g.ellipse(c, END + 14, half(END) + 6, 18, 0, 0, TAU); g.fillStyle = deepTint('#d3a596'); g.globalAlpha = .3 + .5 * e; g.fill(); g.globalAlpha = 1; g.restore(); // つきあたり
};

const SKIN: Record<string, string[][]> = { // [地, 明るい面, 陰, ふち]。それぞれ乾いているとき、ぬれているとき
  puff: [['#e8dccb', '#9fd3d0'], ['#fbf4e6', '#dcf5f0'], ['#c4b096', '#5fa6a8'], ['#8d7657', '#3f7f85']], // ふくらむ所。穴だらけで、吸うと水色にすける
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
    C.forEach((c, j) => { const p = ns[c.i]; for (const m of p.mark) { if (m.k < (K2(p, m.u > 0 ? -1 : 1) === 'puff' ? .3 : p.sk ? .84 : .94)) continue; const sd = m.u > 0 ? -1 : 1, kind = K2(p, sd); if (kind === 'goo') continue; if (kind === 'puff') { g.beginPath(); g.ellipse(c.x + c.nx * c.w * m.u * .8 + c.tx * GAP * m.v, c.y + c.ny * c.w * m.u * .8 + c.ty * GAP * m.v, 2.5 + m.r * .7, 2 + m.r * .55, m.a, 0, TAU); g.globalAlpha = .75; g.fillStyle = SKIN.puff[W2(p, sd) > .3 ? 1 : 2][W2(p, sd) > .3 ? 1 : 0]; g.fill(); g.globalAlpha = 1; continue; } // 明るい面を少しだけ散らす。ぬれると艶
      const x = c.x + c.nx * c.w * m.u * .8 + c.tx * GAP * m.v, y = c.y + c.ny * c.w * m.u * .8 + c.ty * GAP * m.v, r = (3 + m.r) * (.8 + c.w / 70); g.save(); g.translate(x, y); g.rotate(m.a); g.beginPath(); g.moveTo(-r, -r * .3); g.lineTo(-r * .2, -r * .7); g.lineTo(r, -r * .2); g.lineTo(r * .5, r * .6); g.lineTo(-r * .6, r * .5); g.closePath(); g.globalAlpha = .4 * (1 - W2(p, sd) * .7); g.fillStyle = SKIN[kind || p.tone][1][0]; g.fill(); g.restore(); g.globalAlpha = 1; } });
    for (const [v, sd] of ns[0].sk ? [[.6, -1], [-.34, 1]] : [[.6, -1]]) { let run: Pt[] = [], sum = 0; const flush = () => { if (run.length > 2) { g.beginPath(); curve(run); g.lineCap = 'round'; stroke(lerp(2.5, 6.5, clamp(C[C.length >> 1].w / 60, 0, 1)), `rgba(255,241,200,${sum / run.length * .7})`); } run = []; sum = 0; }; // ねばる所と、ぬれた所のつや。途切れさせず1本で引く
      C.forEach((c, j) => { const p = ns[c.i], kind = K2(p, sd), wv = W2(p, sd), sh = kind === 'goo' ? .62 + wv * .38 : kind ? 0 : wv; if (sh > .1 && j < C.length - 1) { run.push({ x: c.x + c.nx * c.w * v, y: c.y + c.ny * c.w * v }); sum += sh; if (c.i % 7 === 5 && run.length > 3) flush(); } else flush(); }); flush(); }
    // ひび
    for (let j = 0; j < C.length - 1; j++) { const c = C[j], d = C[j + 1], l = links[c.i]; if (!l || l.cut) continue; const k = Math.max(l.crack / 3, l.tired, l.bend); if (k <= 0) continue; const mx = (c.x + d.x) / 2, my = (c.y + d.y) / 2, w = (c.w + d.w) / 2; g.beginPath(); for (let q = 0; q <= 6; q++) { const u = -1 + q / 6 * 2 * clamp(.35 + k * .7, 0, 1), o = (q % 2 ? 5 : -4) * (1 + l.z * .4); const X = mx + c.nx * w * u + c.tx * o, Y = my + c.ny * w * u + c.ty * o; q ? g.lineTo(X, Y) : g.moveTo(X, Y); } g.lineWidth = 1.4 + k * 1.4; g.lineJoin = 'round'; g.strokeStyle = '#a06a2e'; g.stroke(); }
    g.restore(); }
  ns.forEach((p, i) => { if (!p.hump) return; const c = at(i, 0, 1), sd = p.hump, soft = smooth(...T.soften as [number, number], p.wet), slack = p.ease ?? 0, tan = (a: string, b: string) => slack && soft < 1 ? mix(a, b, lerp(slack * .45, 1, soft)) : mix(a, b, soft), [tx, ty] = raw(i), x = c.x + ty * sd * (c.w - 5), y = c.y - tx * sd * (c.w - 5); // 黒いこぶ。ふやけると飴色になる
    g.save(); g.translate(x, y); g.beginPath(); for (let k = 0; k < 9; k++) { const a = k / 9 * TAU, r = (14 - slack * 3) * (1 + (k * 5 % 9 / 9 - .45) * .16 * (1 - soft) * (1 - slack)); g[k ? 'lineTo' : 'moveTo'](Math.cos(a) * r * .92, Math.sin(a) * r); } g.closePath(); g.lineJoin = 'round'; stroke(5, tan('#38231f', '#9c5f22')); g.fillStyle = tan('#5b3a30', '#d58a34'); g.fill(); g.beginPath(); g.arc(0, 0, 8, 3.5, 4.6); g.lineCap = 'round'; stroke(3 + slack * 2, tan('#a07a68', '#f6cd84')); g.restore(); });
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
const drawSee = () => { // 耳のライト: 塊が透けて、残っているくっつき、割れやすい所、こぶが通れるかが見える
  g.lineCap = g.lineJoin = 'round';
  for (let i = 0; i < N - 1; i++) { const l = link[i], a = node[i], b = node[i + 1]; if (l.cut || a.gone || a.y < MOUTH) continue; const wet = (a.wet + b.wet) / 2, k = Math.max(smooth(.85, .4, l.str / (mat || bent ? T.flat : 1)), smooth(.5, 1, l.pull ?? 0), l.bend, bent ? smooth(.35, .8, wet) * .7 : 0); if (k < .08) continue; // ひび: いま割れやすい所
    const w = (widthAt(a) + widthAt(b)) / 2 * .82, x = (a.x + b.x) / 2, y = (a.y + b.y) / 2; g.beginPath(); for (let q = 0; q <= 6; q++) g.lineTo(x + w * (q / 3 - 1), y + (q % 2 ? 5 : -5)); stroke(7, `rgba(92,20,28,${k * .6})`); stroke(3.2, `rgba(255,120,104,${k})`); }
  for (const s of stick) { const n = node[s.i]; if (s.hp <= 0 || n.gone) continue; const e = edge(s.i, s.side), r = s.strong ? 9 : 7, x = e.x - s.side * 3; g.beginPath(); g.arc(x, e.y, r, 0, TAU); stroke(6, 'rgba(48,26,34,.75)'); g.beginPath(); g.arc(x, e.y, r, -TAU / 4, -TAU / 4 + TAU * clamp(s.hp, .04, 1)); stroke(3.4, s.goo ? '#ff9d3c' : s.strong ? '#ff7a6b' : '#ffe08a'); } // 輪: くっつき。外れるほど短くなる
  for (const k of humps) { const n = node[k.i]; if (k.done || n.gone) continue; const ok = !loaded(k) || squash(k, grab >= 0 ? lean : -k.side) <= brace(k, link[k.i < Math.min(15, N - 3) ? k.i : k.i - 1]), u = node[Math.max(0, k.i - 1)], v = node[Math.min(N - 1, k.i + 1)], m = Math.hypot(v.x - u.x, v.y - u.y) || 1, w = k.side * (widthAt(n) - 5), x = n.x + (v.y - u.y) / m * w, y = n.y - (v.x - u.x) / m * w, wy = k.y, wx = cx(wy) + k.side * (half(wy) + 4); g.beginPath(); g.arc(x, y, 19, 0, TAU); stroke(7, 'rgba(48,26,34,.7)'); stroke(4, ok ? '#7fe6d2' : '#ff7a6b'); g.beginPath(); g.moveTo(wx, wy - 9); g.lineTo(wx - k.side * 13, wy); g.lineTo(wx, wy + 9); g.closePath(); g.fillStyle = '#ffe08a'; g.fill(); } // こぶの輪: いまの隙間で通れるか。引いているあいだは、いまの向きで。三角: 当たる出っぱり
  if (!told.see) { told.see = 1; say(humps.length ? '透けて見える。こぶの輪が青緑なら、通せる' : '透けて見える。輪はくっつき、ひびは割れやすい所', 4); }
};
const stem = (x: number, y: number) => { // 道具の柄。穴の口を通って上へ
  if (bent && y > MOUTH + 40) { const o = x - cx(y), P = [{ x, y }]; for (let q = y - 36; q > MOUTH + 14; q -= 36) P.push({ x: cx(q) + o * lerp(.95, .75, clamp((y - q) / 200, 0, 1)), y: q }); const m = cx(MOUTH) + o * .5; return [...P, { x: m, y: MOUTH }, { x: m + 26, y: MOUTH - 260 }, { x: m + 70, y: MOUTH - 900 }]; } // 曲がった穴にそって曲がる
  const mx = clamp(lerp(x, 195, .35), cx(MOUTH) - 46, cx(MOUTH) + 46); return y > MOUTH ? [{ x, y }, { x: lerp(x, cx(y - 50), .75), y: Math.max(y - 60, MOUTH + 6) }, { x: mx, y: MOUTH }, { x: mx + 26, y: MOUTH - 260 }, { x: mx + 70, y: MOUTH - 900 }] : [{ x, y }, { x: x + 10, y: y - 100 }, { x: x + 34, y: y - 300 }, { x: x + 90, y: y - 900 }];
};
const drawHeld = () => { // 手を離しても引いている吸盤
  const q = { ...tip }, t = tool; tip.x = node[grab].x; tip.y = node[grab].y - 16; tool = 2; drawTool(); tip.x = q.x; tip.y = q.y; tool = t;
};
const drawFroth = () => { for (const f of froth) { const n = node[f.i], k = Math.min(1, f.t * 3) * clamp((f.d - f.t) * 2, 0, 1), r = 1 + Math.min(2, f.t); for (let j = 0; j < 14; j++) { const y = n.y + (j / 13 - .5) * GAP * 2 * r, a = half(y), w = 4 + (j * 7 % 5) + (calm ? 0 : Math.sin(clock * 5 + j * 2.1)), x = cx(y) + f.side * (a - 4 - j * 5 % 9); g.beginPath(); g.arc(x, y, Math.max(.5, w * k), 0, TAU); g.fillStyle = 'rgba(236,251,255,.82)'; g.fill(); stroke(1.2, 'rgba(120,190,212,.7)'); } } };
const drawTool = () => {
  if (tool === 1 && has('motor') && tip.on && !calm) { g.save(); g.translate(Math.sin(clock * 95) * 1.3, Math.cos(clock * 81) * 1.1); drawPick(); g.restore(); } else drawPick();
};
const drawPick = () => {
  if (both) { g.lineCap = 'round'; g.lineJoin = 'round'; for (const d of [-1, 1]) { const x = cx(tip.y) + d * (half(tip.y) - 8), P = stem(x, tip.y); for (const [w, c] of [[8, '#8a5a2a'], [5, '#ecc680']] as [number, string][]) { g.beginPath(); curve(P); stroke(w, c); } g.beginPath(); g.ellipse(x, tip.y, 6, 8, 0, 0, TAU); g.fillStyle = '#f3cd85'; g.fill(); stroke(2.4, '#8a5a2a'); } return; }
  const { x, y } = tip, P = stem(x, y); if (tool === 3) { const gap = grab >= 0 || tip.on ? 5 : 8; g.lineCap = 'round'; g.lineJoin = 'round'; for (const [d, c] of [[1, '#8fc7c9'], [-1, '#cdeeea']] as [number, string][]) for (const [w, col] of [[9, '#3a6f78'], [5.5, c]] as [number, string][]) { g.beginPath(); curve(P.map((p, k) => ({ x: p.x + d * (k ? gap + 2 : gap), y: p.y + (k ? 0 : grab >= 0 ? 16 : 5) }))); stroke(w, col); } return; } g.lineCap = 'round'; g.lineJoin = 'round'; const line = (w: number, c: string, o = 0) => { g.beginPath(); curve(P.map(p => ({ x: p.x + o, y: p.y }))); g.lineWidth = w; g.strokeStyle = c; g.stroke(); };
  if (tool === 1) {
    const d = alt || y > (node[Math.max(0, headOf())].y - 16) ? rod.side : -1; line(9, '#8a5a2a'); line(6, '#ecc680'); line(2, '#fbe5b4', -1);
    g.save(); g.translate(x, y); g.beginPath(); g.moveTo(-3, -16); g.quadraticCurveTo(-3, -2, d * 5, 5); g.quadraticCurveTo(d * 11, 7, d * 8, 0); g.quadraticCurveTo(4, -4, 4, -16); g.closePath(); g.lineWidth = 3; g.strokeStyle = '#8a5a2a'; g.stroke(); g.fillStyle = '#f3cd85'; g.fill(); g.restore();
  } else if (tool === 0) {
    line(20, 'rgba(8,50,64,.55)'); line(15, 'rgba(205,240,247,.45)'); line(9, 'rgba(76,190,224,.85)'); line(3, 'rgba(255,255,255,.75)', -5);
    g.beginPath(); g.moveTo(x - 7, y - 14); g.lineTo(x - 2.5, y + 5); g.lineTo(x + 2.5, y + 5); g.lineTo(x + 7, y - 14); g.closePath(); g.fillStyle = '#d6f3f8'; g.fill(); g.lineWidth = 1.5; g.strokeStyle = '#2b7f95'; g.stroke();
    if (tip.on && tank > 0) { g.beginPath(); g.arc(x, y + 9, 2 + 3 * (1 - (tip.dt ?? 0) / .2), 0, TAU); g.fillStyle = '#7fdcf5'; g.fill(); }
  } else if (tool === 4) { // 綿棒。吸うほど、先が水の色になる
    line(7, '#6f9aa0'); line(4.5, '#e8f6f4'); g.beginPath(); g.ellipse(x, y - 7, 8, 14, 0, 0, TAU); g.fillStyle = mix('#fffdf8', '#a9dcec', clamp(soaked / SWAB.load, 0, 1)); g.fill(); stroke(2.4, '#a9b9b8');
  } else {
    if (grab >= 0) { P[0] = { x, y }; const k = tension * 5; P[1].x += Math.sin(clock * 60) * k * .4; }
    line(17, '#1c5a60'); line(12, '#3fbdb6'); line(3, '#a9f0e6', -3); const w = grab >= 0 ? 23 + tension * 3 : 18, h = grab >= 0 ? 15 - tension * 4 : 17;
    g.beginPath(); g.moveTo(x - 7, y - h - 5); g.quadraticCurveTo(x - 9, y - 6, x - w, y + 6); g.quadraticCurveTo(x, y + 13, x + w, y + 6); g.quadraticCurveTo(x + 9, y - 6, x + 7, y - h - 5); g.closePath(); g.lineWidth = 4; g.strokeStyle = '#1c5a60'; g.stroke(); g.fillStyle = '#ff9468'; g.fill(); g.beginPath(); g.moveTo(x - w * .6, y + 2); g.quadraticCurveTo(x - 6, y - 5, x - 4, y - h); g.lineWidth = 3; g.strokeStyle = '#ffd0b0'; g.stroke();
    if (tip.on && grab < 0) for (let i = 0; i < 3; i++) { const t = (clock * 1.8 + i / 3) % 1; g.beginPath(); g.ellipse(x, y + 10 + (1 - t) * 24, 10 + (1 - t) * 14, 4, 0, 0, TAU); g.lineWidth = 2; g.strokeStyle = `rgba(190,250,240,${t * .7})`; g.stroke(); }
  }
};
const drawLean = () => { // 曲がり角: いま引いている向き
  if (!bent || grab < 0 || outT) return; const x = node[grab].x, y = node[grab].y - 16; g.lineCap = 'round'; g.lineJoin = 'round';
  for (const d of [-1, 1]) { const on = smooth(.2, .75, lean * d), X = x + d * (50 + on * 10); for (const [w, c] of [[11, `rgba(60,16,30,${.35 + on * .5})`], [6, `rgba(255,243,223,${.38 + on * .62})`]] as [number, string][]) { g.beginPath(); g.moveTo(X - d * 6, y - 11); g.lineTo(X + d * 5, y); g.lineTo(X - d * 6, y + 11); stroke(w, c); } }
};
const drawGuide = () => { // 最初の一手だけ、触る場所を示す
  if (grab >= 0) return; let p: Pt | null = null; const h = headOf(); if (h < 0) return;
  if (tool & 1 && !touched) { const a = frontier(-1), b = frontier(1), s = a && (!b || a.i < b.i) ? a : b; if (s) p = { x: cx(node[s.i].y) + s.side * (half(node[s.i].y) - 6), y: node[s.i].y }; } else if (!(tool & 1) && !tip.on) p = { x: node[h].x, y: node[h].y - 14 };
  if (!p || tip.on) return; const t = (clock * .8) % 1; g.beginPath(); g.arc(p.x, p.y, 10 + t * 24, 0, TAU); g.lineWidth = 4 * (1 - t); g.strokeStyle = `rgba(255,248,220,${1 - t})`; g.stroke();
};
const drawFx = () => {
  for (const b of bits) { g.save(); g.translate(b.x, b.y); g.rotate(b.a); g.globalAlpha = clamp((5 - b.t) * 1.2, 0, 1); g.fillStyle = b.wet > .4 ? '#d57f1c' : b.k > .5 ? '#f3cf86' : '#c98a35'; g.beginPath(); g.moveTo(-b.r, -b.r * .5); g.lineTo(b.r * .3, -b.r); g.lineTo(b.r, b.r * .2); g.lineTo(-b.r * .2, b.r); g.closePath(); g.fill(); g.restore(); }
  for (const d of drops) { const l = d.run ? 9 : 6; g.beginPath(); g.moveTo(d.x, d.y - l - 5); g.quadraticCurveTo(d.x + 7, d.y + 2, d.x, d.y + 5); g.quadraticCurveTo(d.x - 7, d.y + 2, d.x, d.y - l - 5); g.fillStyle = '#8ee3fa'; g.fill(); }
  for (const s of sparks) { const k = 1 - s.t / s.d; g.beginPath(); if (s.bub) { g.arc(s.x, s.y, s.r * (1.3 - k * .3), 0, TAU); g.lineWidth = 1.4; g.strokeStyle = `rgba(214,246,255,${k})`; g.stroke(); } else { const r = s.r * k * 1.6; g.moveTo(s.x, s.y - r); g.quadraticCurveTo(s.x, s.y, s.x + r, s.y); g.quadraticCurveTo(s.x, s.y, s.x, s.y + r); g.quadraticCurveTo(s.x, s.y, s.x - r, s.y); g.quadraticCurveTo(s.x, s.y, s.x, s.y - r); g.fillStyle = s.c!; g.fill(); } }
  if (clenchT < .75) { const k = Math.min(1, clenchT / .1), a = 1 - smooth(.5, .75, clenchT); g.save(); g.globalAlpha = a; g.translate(rod.side < 0 ? 86 : 312, 168 - clenchT * 14); g.rotate(rod.side * .14); g.scale(.6 + k * .45, .6 + k * .45); g.font = `400 34px ${BIG}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round'; g.lineWidth = 9; g.strokeStyle = '#a8404c'; g.strokeText('ビクッ', 0, 0); g.fillStyle = '#fff3df'; g.fillText('ビクッ', 0, 0); g.restore(); }
  for (const r of rings) { if (r.t < 0) continue; const k = r.t / r.d; g.beginPath(); g.arc(r.x, r.y, r.r * (1 - (1 - k) ** 3), 0, TAU); g.lineWidth = 12 * (1 - k); g.strokeStyle = `rgba(255,243,207,${(1 - k) * .8})`; g.stroke(); }
};
const draw = (quiet = false) => { if (own) { own.draw(quiet); return; } if (alt) { alt.draw(quiet); return; } // quiet: 切り替わりの途中。道具は描かない
  g.save(); const q = calm ? 0 : shake + (grab >= 0 && tension > .5 ? (tension - .5) * 3 : 0); g.translate(OX + (Math.random() - .5) * q, (Math.random() - .5) * q); g.scale(S, S); g.translate(0, -cam);
  drawEar(); reel.mark(BODY); const pieces = []; for (let i = 0; i < N;) { const z = tailOf(i); if (!node[i].gone) pieces.push([i, z]); i = z + 1; }
  drawStick(false); for (const [a, z] of pieces.reverse()) drawWax(node.slice(a, z + 1), link.slice(a, z + 1)); drawStick(true);
  for (const k of goo) { g.lineCap = 'round'; for (const o of [-6, 1, 7]) { g.beginPath(); g.moveTo(k.x0, k.y0 + o); g.quadraticCurveTo((k.x0 + tip.x) / 2, (k.y0 + tip.y) / 2 + 12 + o, tip.x, tip.y + o * .3); stroke(3.4 * (1 - k.t / .3), '#e09a3c'); } }
  if (carry('light')) drawSee(); else drawDark(); if (!quiet) { reel.mark(TOP); drawGuide(); if (tool & 1) drawTool(); drawFroth(); drawFx(); if (peg && grab >= 0) drawHeld(); if (!(tool & 1) && !(peg && tool === 2)) drawTool(); drawLean(); } g.restore();
};
const laid = (ns: PieceNode[], len: number, sag = 0) => { let x = -len / 2 + 7; return ns.map((n, i) => { const o = { ...n, lay: 1, x, y: Math.sin(i * .45 + ns[0].bump[0]) * 6 + sag }; x += n.step; return o; }); }; // 取れたものを横に寝かせる
// 知恵の輪: かみ合った2つ。上下にだけ動き、こぶどうしは穴の広い所でしかすれ違えない。当たったまま引き続けると、こぶの所で割れる
const twin = (() => {
  let hs: Half[] = [], held: Half | null = null, jam: { y: number; k: number } | null = null, near = -1; // jam: 当たっている深さ、near: いちばん近い頭
  const body = (h: Half) => h.t.map((t, i) => { const k = h.teeth.find(k => k.i === i); if (!k) return t; const s = smooth(.2, .9, k.soft); return t - 27 * s - EASE.slim * easeOf(k) * (1 - s); }), low = (h: Half) => h.y + (h.t.length - 1) * GAP, live = () => hs.filter(h => !h.gone);
  const stuck = (h: Half) => h.skin.some(s => s.hp > 0), bare = (y: number) => { let i = 1; while (i < HW.length - 1 && y > HW[i][0]) i++; return y <= HW[0][0] ? HW[0][1] : lerp(HW[i - 1][1], HW[i][1], smooth(HW[i - 1][0], HW[i][0], y)); };
  const hit = (h: Half) => { for (const o of live()) if (o !== h) { if (o.side !== h.side) { const y = clash(HW, h.y, body(h), o.y, body(o)); if (y >= 0) return { o, y }; } else if (h.y < o.y ? low(h) > o.y - 20 : low(o) > h.y - 20) return { o, y: h.y < o.y ? low(h) : h.y }; } return low(h) > END - 16 ? { o: null, y: END } : null; };
  const nudge = (h: Half, by: number): { o: Half | null; y: number } | null => { const was = h.y; h.y += by; const c = hit(h); if (!c) return null; const o = c.o; if (o && !stuck(o)) { const w = o.y; o.y += by; if (!hit(o) && !hit(h)) { h.y -= by * (1 - T.tow); o.y -= by * (1 - T.tow); if (!hit(o) && !hit(h)) return null; h.y = was + by; o.y = w + by; return null; } o.y = w; } h.y = was; return c; }; // 当たっても、もう片方が動けるなら、連れて動く
  const settle = () => { for (const h of hs) if (!h.gone) { const t = body(h); h.ns.forEach((n, i) => { const w = t[i] / 2, y = h.y + i * GAP; n.y = y; n.w = Math.max(6, w); n.x = cx(Math.max(y, 240)) + h.side * (Math.min(84, bare(Math.max(y, 262))) - w - 7) + (held === h && jam ? Math.sin(clock * 50 + i) * tension * 1.2 : 0); const k = h.teeth.find(k => k.i === i); n.wet = k?.soft ?? 0; n.ease = k ? easeOf(k) : 0; }); } };
  const crackUp = (h: Half, q: Half['teeth'][number]) => { // こぶの所で2つに割れる
    const at = clamp(q.i, 1, h.t.length - 3), n = h.ns[q.i]; tornN++; tornAll++; crumb(n.x, n.y, 18, 170); snd.tear(0); snd.crack(); shake = 10; buzz([12, 30, 12]); held = null; jam = null; tip.on = false; h.t[q.i] -= 26; h.teeth = h.teeth.filter(k => k !== q); h.cut = true;
    if (h.t.length > 4) { const b: Half = { ...h, y: h.y + (at + 1) * GAP, ns: h.ns.slice(at + 1), t: h.t.slice(at + 1), teeth: h.teeth.filter(k => k.i > at).map(k => ({ ...k, i: k.i - at - 1 })), skin: h.skin.filter(k => k.i > at).map(k => ({ ...k, i: k.i - at - 1 })) }; h.ns = h.ns.slice(0, at + 1); h.t = h.t.slice(0, at + 1); h.teeth = h.teeth.filter(k => k.i <= at); h.skin = h.skin.filter(k => k.i <= at); hs.push(b); }
    say('こぶの所で割れた。残りも同じように抜ける', 3);
  };
  // 逃げ道: 長いこと引っかけたまま動かしたり、かいたりしていると、当たっている所が少しずつ削れて、すき間が広がる。すぐには始まらない。削れたら、まるごとではなくなる
  let sec: Section = null!, dust = 0; const wear = (y: number, by: number, only?: Half) => {
    sec.grind = (sec.grind ?? 0) + by; const amt = by * T.wearBy * smooth(T.wearAt[0], T.wearAt[1], sec.grind); if (amt <= 0) return; let cut = 0;
    for (const h of only ? [only] : live()) for (let i = 0; i < h.t.length; i++) { if (Math.abs(h.y + i * GAP - y) > 40 || h.t[i] <= T.slim) continue; const was = h.t[i]; h.t[i] = Math.max(T.slim, was - amt); cut += was - h.t[i]; h.worn = (h.worn ?? 0) + was - h.t[i]; if (h.worn > 5) h.cut = true; const k = h.teeth.find(k => k.i === i); if (k && h.t[i] < 50) { h.teeth = h.teeth.filter(q => q !== k); foam = foam.filter(f => f.k !== k); snd.crack(); buzz(12); shake = Math.max(shake, 5); crumb(h.ns[i].x, h.ns[i].y, 12, 120); say('こぶが、すり減って丸くなった', 2.6); } }
    if (cut > 0 && (dust += by) > .11) { dust = 0; snd.kari(.45 + Math.random() * .3); buzz(4); crumb(cx(y), y, 2, 70); if (!told.worn) { told.worn = 1; say('角が、少しずつ削れてきた。すき間が広がっていく', 4); } }
  };
  const toothAt = () => { let b: { h: Half; k: Half['teeth'][number] } | null = null, d = EASE.near; for (const h of live()) if (h.side === rod.side) for (const k of h.teeth) { const q = Math.abs(h.y + k.i * GAP - rod.y); if (q < d) { d = q; b = { h, k }; } } return b as { h: Half; k: Half['teeth'][number] } | null; }; // 道具の先がとどいているこぶ
  const skinOf = (side: number) => { let b: { h: Half; s: Half['skin'][number]; y: number } | null = null; for (const h of live()) if (h.side === side) for (const s of h.skin) if (s.hp > 0) { const y = h.y + s.i * GAP; if (!b || y < b.y) b = { h, s, y }; } return b; };
  const pointed = () => { let b = -1, d = 40; for (const h of live()) { const q = Math.hypot(tip.tx - h.ns[0].x, tip.ty - h.y + 16); if (q < d && !live().some(o => o !== h && o.side === h.side && o.y < h.y)) { d = q; b = hs.indexOf(h); } } return b; }; let aimed = false, pin: number | null = null, foam: { k: Half['teeth'][number]; h: Half; t: number; d: number }[] = [], stillT = 0; // pin: 手を離しても吸盤が引いている高さ、foam: 泡。pointed: 指の所にある頭。同じ側の手前に残りがあれば、つまめない。aimed: 指を置いた直後
  const letGo = () => { if (held && !outT && has('hold') && (pin !== null || tool === 2 && tip.on)) { if (pin === null) { pin = tip.ty; snd.grip(); if (!told.pin) { told.pin = 1; say('はりついた。引いたまま、ほかの道具を使える', 3); } } return; } pin = null; const h = held; held = null; jam = null; tension = 0; if (!h || !outT) { return; } outT = 0; camOut = null; h.gone = true; const w = h.ns.length, ns = h.ns.map((n, i) => ({ ...n, arc: 0, step: i < w - 1 ? GAP : 0, link: { rest: GAP, base: GAP, bend: 0, str: 1, tired: 0, cut: false, crack: 0, z: 0 } })) as PieceNode[]; ns.forEach(n => { n.x = 0; }); const size = sizeOf(ns);
    const c = h.ns[w >> 1], whole = !h.cut; toTray({ kind: 'big', ns, len: (w - 1) * GAP + 14, r: 36, sag: 0, area: size.area, mm: Math.round(size.len * MM), whole, grade: 0, type: P.kind, worth: 5 }, OX + c.x * S, (c.y - cam) * S); if (!live().length) { phase = 'end'; onDone(); } };
  const run = (dt: number) => {
    // ビクッと縮む、こする
    clenchT += dt; clench = clenchT < .08 ? clenchT / .08 : 1 - smooth(.4, .85, clenchT); sore = Math.max(0, sore - dt * .14); reds = reds.filter(k => (k.a -= dt * .16) > 0); const raw = tip.on ? Math.abs(tip.ty - rod.ly) / dt * S / near0() : 0; rod.ly = tip.ty; fv += (Math.min(raw, 2400) - fv) * Math.min(1, dt * 9); if (tip.on && tool === 1 && has('motor')) fv = Math.max(fv, GEAR.motor); const go = tip.on ? Math.hypot(tip.tx - tip.lx, tip.ty - tip.ly) / dt * S / near0() : 0; tip.lx = tip.tx; tip.ly = tip.ty; mv += (Math.min(go, 2400) - mv) * Math.min(1, dt * 9); if (tip.on && tool === 1 && has('motor')) mv = Math.max(mv, GEAR.motor); both = false; let scr = 0; eff = 0; jam = null;
    if (tool === 1 || tool === 3 && !held && near < 0) {
      const w = tip.tx < cx(clamp(tip.ty, 250, END)) ? -1 : 1; if (rod.y < MOUTH + 6 || !tip.on) rod.side = w; const f = skinOf(rod.side), lim = clenchT < T.shut ? MOUTH - 10 : Math.min(END - 20, f ? f.y - 8 : END - 20), ty = w !== rod.side && rod.y > MOUTH + 6 && Math.abs(tip.tx - cx(rod.y)) > 30 ? MOUTH : Math.min(tip.ty, lim); rod.y += clamp(ty - rod.y, -6000 * dt, 6000 * dt); const inn = tip.on && rod.y > MOUTH + 4; if (inn) rod.tr += fv * dt;
      const tooth = inn && !(f && lim - rod.y < 46) ? toothAt() : null; if (inn && !tooth && fv > T.painFrom) { pain += dt * Math.min(1.6, (fv - T.painFrom) / 400) * T.pain; } else pain = Math.max(0, pain - dt * T.calmDown);
      if (inn && f && lim - rod.y < 46) { eff = tool === 3 ? .55 : smooth(...T.gentle as [number, number], fv) * lerp(1, T.roughEff, smooth(...T.rough as [number, number], fv)); const fork = tool === 1 && has('fork') && Math.abs(tip.tx - cx(rod.y)) < half(rod.y) * .45, f2 = fork ? skinOf(-rod.side) : null; both = fork; f.s.hp -= dt * eff * (fork ? GEAR.fork : 1) * (f.s.strong ? T.scrapeStrong : T.scrape) * 1.1; if (f2 && Math.abs(f2.y - rod.y) < GEAR.forkDown) { f2.s.hp = Math.max(0, f2.s.hp - dt * eff * GEAR.fork * (f2.s.strong ? T.scrapeStrong : T.scrape) * 1.1); if (f2.s.hp === 0) { crumb(cx(f2.y) - rod.side * (half(f2.y) - 5), f2.y, 6, 90); snd.peel(f2.s.strong); } } touched = true; scr = eff > .6 ? .35 : clamp(fv / 900, 0, 1); const wx = cx(f.y) + rod.side * (half(f.y) - 5);
        if (rod.tr > 17) { rod.tr = 0; if (eff > .5) { snd.kari(1 + (1 - f.s.hp) * .5); spark(wx, f.y - 6, 2, 95, '#ffe9a8'); crumb(wx, f.y - 6, 1, 50); } else snd.zari(); } if (f.s.hp <= 0) { f.s.hp = 0; crumb(wx, f.y, f.s.strong ? 12 : 6, 90); snd.peel(f.s.strong); shake = 3; buzz(10); if (!stuck(f.h)) { say('こっちは、動くようになった', 2.4); rings.push({ x: f.h.ns[0].x, y: f.h.y, t: 0, d: .4, r: 40 }); } } }
      if (tooth && mv > EASE.gentle[0]) { const { h, k } = tooth, n = h.ns[k.i], y = h.y + k.i * GAP, bad = easing(k, dt, mv, n.x - h.side * n.w * .8, y); touched = true; if (tool === 1 && !bad && (k.file ?? 0) < 1) scr = .25; if (bad) { k.crack += dt * bad * 3 / T.jamT; if (Math.random() < dt * 9) snd.creak(clamp(k.crack, 0, 1)); shake = Math.max(shake, 3); if (k.crack >= 1) { crackUp(h, k); clenchT = 9; } } }
      if (inn && !f && !tooth && tool === 1 && fv > 60) { const h = live().find(h => h.side === rod.side && rod.y > h.y - 20 && rod.y < low(h) + 20); if (h && h.y < rod.y + 20 && live().length > 1) wear(rod.y, dt * .6, h); }
      if (pain >= 1) { clenchT = 0; pain = 0; winces++; sore = Math.min(1, sore + .5); shake = 12; buzz([30, 20, 30]); snd.flinch(); reds.push({ y: rod.y, side: rod.side, a: 1 }); say('ビクッとした。やさしくこする', 2.4); }
      const inC = smooth(236, 262, rod.y), hold = tooth && tip.on ? tooth.h.ns[tooth.k.i] : null; tip.x += (lerp(tip.tx, hold ? hold.x - rod.side * hold.w * .85 + clamp(tip.tx - hold.x + rod.side * hold.w, -7, 7) : cx(rod.y) + rod.side * (half(rod.y) - 5), inC) - tip.x) * Math.min(1, dt * 30); tip.y = rod.y;
    } else if (held && pin === null) { tip.x = held.ns[0].x; tip.y = held.y - 16; } else {
      let ty = Math.min(tip.ty, END - 14); const sd = tip.tx < cx(clamp(ty, 250, END)) ? -1 : 1; for (const h of live()) if (h.side === sd && tip.y < h.y) ty = Math.min(ty, h.y - 16); const hw = half(Math.max(ty, 250)) - 12, x = ty > 250 ? cx(ty) + clamp(tip.tx - cx(ty), -hw, hw) : tip.tx; tip.x += (x - tip.x) * Math.min(1, dt * 34); tip.y += (ty - tip.y) * Math.min(1, dt * 34); }
    snd.loop('scrape', tool === 1 ? scr * .3 : 0, eff > .6 ? 2700 : 800);
    // つかむ、動かす
    near = -1; if (!held && tool === 2) for (const h of live()) if (Math.hypot(tip.x - h.ns[0].x, (tip.y - h.y + 16) * .8) < (has('wide') ? 52 : 34)) near = hs.indexOf(h);
    if (!held && tool === 3 && !(tip.on && !aimed)) { near = pointed(); aimed = false; } // ピンセットは、指を置いた所に頭があればつまむ。なければ壁側を外す
    if (near >= 0 && tip.on && phase === 'play') { held = hs[near]; near = -1; slipT = 0; snd.grip(); spark(held.ns[0].x, held.y - 10, 5, 60); buzz(8); if (!told.push && !stuck(held)) { told.push = 1; say('上へ引ける。下へ押しもどすこともできる', 3.2); } }
    if (held && tool === 3 && fv < GEAR.rest && tension > .15 && has('spring') && stuck(held)) { stillT += dt; if (stillT > GEAR.twitch) { stillT = 0; const q = held.skin.find(q => q.hp > 0)!; q.hp = Math.max(0, q.hp - GEAR.jolt * (q.strong ? .4 : 1)); snd.kari(.7); buzz(6); shake = 2; crumb(cx(held.y + q.i * GAP) + held.side * (half(held.y + q.i * GAP) - 5), held.y + q.i * GAP, 1, 45); if (q.hp === 0) snd.peel(q.strong); } } else stillT = 0; // ばねのピンセット
    if (held) { const h = held, want = (pin ?? tip.ty) + 16 - h.y, pull = clamp(Math.abs(want) / 80, 0, pin === null ? 1 : .5); tension += (0 - tension) * Math.min(1, dt * 10);
      if (stuck(h)) { tension = pull; h.y -= 0; if (pull > .8) slipT += dt; if (slipT > T.cupSlip) { held = null; tip.on = false; slipT = 0; snd.slip(); say('滑った。壁とのくっつきが残っている', 3); } }
      else { let go = clamp(want * 9, -T.haul, T.haul) * dt * (outT ? 1.6 : 1), c: ReturnType<typeof nudge> = null; while (Math.abs(go) > .01 && !c) { const st = clamp(go, -2, 2); c = nudge(h, st); go -= st; }
        if (c && Math.abs(want) > 14) { tension = pull; jam = { y: c.y, k: 0 }; if (c.o) { if (c.o.side !== h.side && pull > .3) wear(c.y, dt * pull); let q: Half['teeth'][number] | null = null, qh = h, m = 60; for (const o of [h, c.o]) for (const k of o.teeth) { const d = Math.abs(o.y + k.i * GAP - c.y) + (o === h ? 0 : 8) + k.soft * 30; if (d < m) { m = d; q = k; qh = o; } }
            if (q && pull > .55) { q.crack += dt / T.jamT * pull; jam.k = q.crack; if (Math.random() < dt * lerp(5, 17, q.crack)) { snd.creak(clamp(q.crack, 0, 1)); buzz(4 + q.crack * 14 | 0); shake = Math.max(shake, q.crack * 5); if (q.crack > .5) crumb(qh.ns[q.i].x - qh.side * qh.ns[q.i].w, c.y, 1, 60); } if (q.crack > .5 ? !told.creak : !told.jam && hintT <= 0) { told[q.crack > .5 ? 'creak' : 'jam'] = 1; say(q.crack > .5 ? 'ミシミシいっている。いま離せば割れない' : 'こぶどうしが、引っかかっている', 3); } if (q.crack >= 1) crackUp(qh, q); }
            else if (!q && pull > .8 && hintT <= 0) say('2ついっしょには、口を通らない', 2.6); } } }
      if (held && low(h) < MOUTH - 14) { if (!outT) { outT = .001; hold = .06; slow = calm ? 0 : .22; snd.pop(.8, 0); snd.out(); const n = h.ns.at(-1)!; spark(n.x, n.y, 16, 240); rings.push({ x: cx(MOUTH), y: MOUTH, t: 0, d: .5, r: 110 }); glow = 1; shake = 8; buzz([28, 20, 45]); say(live().length > 1 ? '外れた。もう1つ残っている' : 'ぜんぶ取れた', 3); } outT += dt; if (outT > 1.4) letGo(); } }
    for (const h of hs) for (const k of h.teeth) if (!jam || !held) { const was = k.crack; k.crack = Math.max(0, was - dt * .25); if (was > .4 && k.crack <= .4) snd.saved(); }
    const sp = held ? Math.abs(held.y - (lastY ?? held.y)) / Math.max(dt, .001) : 0; lastY = held ? held.y : null; snd.loop('suck', pin !== null || tool === 2 && tip.on ? .16 + tension * .12 : 0, 380 + tension * 620); snd.loop('slide', clamp(sp / 500, 0, 1) * .75, 420 + sp * 1.3);
    // 綿棒。ふれたこぶだけをふやかす。どのこぶでも選べる
    if (tool === 4 && tip.on) for (const h of live()) for (const k of h.teeth) if (k.soft < 1 && Math.hypot(tip.x - h.ns[k.i].x, tip.y - h.y - k.i * GAP) < h.ns[k.i].w + 30) { if (soaked <= 0) { if (tank > 0) { sip(); soaked = SWAB.load; snd.drop(); } else dry(); } const v = Math.min(soaked, dt * SWAB.give); if (v > 0) { const was = k.soft; soaked -= v; k.soft = Math.min(1, was + v * T.sop / T.drop); if (Math.random() < dt * 9) { snd.fizz(); spark(tip.x, tip.y, 2, 34, '#a9ecff'); } if (was < .75 && k.soft >= .75) { snd.necha(); say('こぶが、ふやけて縮んだ', 2.6); } } break; }
    // 液。垂らした側の、いちばん手前のこぶへ落ちる
    if (tool === 0 && tip.on && phase === 'play') { if (tank <= 0) dry(); else { tip.dt = (tip.dt ?? 0) - dt; if (tip.dt <= 0) { tip.dt = .2; drops.push({ x: tip.x, y: tip.y + 8, vy: 40, run: tip.x < cx(250) ? -1 : 1 }); sip(); snd.drop(); } } }
    for (const d of drops) { d.vy += 1100 * dt; d.y += d.vy * dt; if (d.y > 250) d.x += (cx(d.y) + d.run * 8 - d.x) * Math.min(1, dt * 14); let b: { h: Half; k: Half['teeth'][number]; y: number } | null = null; for (const h of live()) if (h.side === d.run) for (const k of h.teeth) { const y = h.y + k.i * GAP; if (k.soft < .95 && y > MOUTH && (!b || y < b.y)) b = { h, k, y }; }
      if (b && d.y > b.y - 12) { d.dead = 1; const was = b.k.soft; b.k.soft = Math.min(1, was + T.sop * (has('foam') ? GEAR.first : 1)); if (has('foam')) { const { k, h } = b, q = foam.find(q => q.k === k); if (q) q.d = Math.min(GEAR.bubbleMax + q.t, q.d + GEAR.bubble); else foam.push({ k, h, t: 0, d: GEAR.bubble }); } snd.fizz(); spark(d.x, d.y, 3, 40, '#a9ecff'); if (was < .75 && b.k.soft >= .75) { snd.necha(); say('こぶが、ふやけて縮んだ', 2.6); } } if (d.y > END - 12) { d.dead = 1; spark(d.x, END - 12, 3, 40, '#a9ecff'); } } drops = drops.filter(d => !d.dead);
    for (const f of foam) { f.t += dt; const was = f.k.soft; f.k.soft = Math.min(1, was + dt * GEAR.froth * .6); if (Math.random() < dt * 9) snd.fizz(); if (was < .75 && f.k.soft >= .75) { snd.necha(); say('こぶが、ふやけて縮んだ', 2.6); } } foam = foam.filter(f => f.t < f.d && !f.h.gone);
    settle(); motes(dt); shake *= Math.exp(-dt * 9); glow *= Math.exp(-dt * 1.6); const ct = held ? outT ? (camOut ??= cam - 30) : Math.min(0, held.y - 230) : Math.min(0, top() - 180); cam += (ct - cam) * Math.min(1, dt * (held ? 7 : 4)); 
  };
  let lastY: number | null = null; const top = () => Math.min(...live().map(h => h.y), 420);
  const see = () => { const l = live(); for (const h of l) { for (const s of h.skin) if (s.hp > 0) { const y = h.y + s.i * GAP; gauge(cx(y) + h.side * (half(y) - 8), y, s.strong ? 9 : 7, s.hp, s.strong ? '#ff7a6b' : '#ffe08a'); } // 耳のライト: くっつきの残りと、こぶの硬さ、向かいのこぶに近いか
      for (const k of h.teeth) { const n = h.ns[k.i], y = h.y + k.i * GAP, near = l.some(o => o.side !== h.side && o.teeth.some(q => q.soft < .75 && Math.abs(o.y + q.i * GAP - y) < 62)); gauge(n.x - h.side * n.w * .55, y, 15, 1 - k.soft, k.soft >= .75 ? '#8ee3fa' : near ? '#ff7a6b' : '#7fe6d2'); } } if (!told.see) { told.see = 1; say('透けて見える。こぶの輪が赤いのは、向かいのこぶが近い所', 4); } };
  const draw = (quiet: boolean) => { g.save(); const q = calm ? 0 : shake + (held && tension > .5 ? (tension - .5) * 3 : 0); g.translate(OX + (Math.random() - .5) * q, (Math.random() - .5) * q); g.scale(S, S); g.translate(0, -cam); drawEar(); reel.mark(BODY);
    for (const h of live()) { for (const s of h.skin) if (s.hp > 0) { const y = h.y + s.i * GAP, wx = cx(y) + h.side * (half(y) + 3), ex = wx - h.side * 20, k = (s.strong ? 19 : 11) * (.45 + .55 * s.hp); g.beginPath(); g.moveTo(wx, y - k); g.quadraticCurveTo((wx + ex) / 2, y - k * .35, ex, y - k * .7); g.lineTo(ex, y + k * .7); g.quadraticCurveTo((wx + ex) / 2, y + k * .35, wx, y + k); g.closePath(); g.fillStyle = s.strong ? '#7a4a32' : '#b87b35'; g.fill(); } }
    for (const h of live()) drawWax(h.ns, h.ns.slice(1).map((_, i) => ({ rest: GAP, base: GAP, bend: 0, str: 1, tired: 0, cut: false, z: .4, crack: 3 * clamp(h.teeth.find(k => k.i === i)?.crack ?? 0, 0, 1) })));
    for (const h of live()) for (const k of h.teeth) { const v = easeOf(k), n = h.ns[k.i]; if (v <= 0) continue; const x = n.x - h.side * (n.w - 9), r = 8 + v * 9; g.beginPath(); g.moveTo(x, n.y - r); g.quadraticCurveTo(x - h.side * 7 * v, n.y, x, n.y + r); g.lineCap = 'round'; stroke(3 + v * 3, `rgba(255,236,178,${.3 + v * .55})`); } // かいて丸くなった所のつや
    if (carry('light')) see(); else drawDark(); if (!quiet) { reel.mark(TOP); if (jam && tension > .4) { g.beginPath(); g.arc(cx(jam.y), jam.y, 20 + 6 * Math.sin(clock * 20), 0, TAU); stroke(4, `rgba(255,120,100,${.25 + jam.k * .6})`); } suds(foam.map(f => { const y = f.h.y + f.k.i * GAP; return { x: cx(y), y, w: 34, k: Math.min(1, f.t * 3) * clamp((f.d - f.t) * 2, 0, 1) }; })); if (tool & 1) drawTool(); drawFx(); if (pin !== null && held) { const q = { ...tip }, t = tool; tip.x = held.ns[0].x; tip.y = held.y - 16; tool = 2; drawTool(); tip.x = q.x; tip.y = q.y; tool = t; } if (!(tool & 1) && !(pin !== null && tool === 2)) drawTool(); } g.restore(); };
  return { run, draw, letGo, top, press() { if (pin !== null && tool !== 2 && tool !== 3) return; pin = null; held = null; near = -1; aimed = true; }, get pin() { return pin; }, get halves() { return hs; }, get held() { return held; }, get jam() { return jam; }, skinOf, body,
    open(i: Big) { held = null; pin = null; foam = []; jam = null; near = -1; lastY = null; i.sec ??= { node: [], link: [], stick: [], humps: [], tornN: 0, lit: END, told, halves: P.twins!.map((q, k) => { const r = rnd(17 + (P.seed ?? 1) * 31 + k); return { k, side: q.side, y: q.top, t: [...q.t], teeth: q.teeth.map(i => ({ i, soft: 0, crack: 0 })), skin: q.skin.map(([i, s]) => ({ i, hp: 1, strong: !!s })), cut: false, gone: false, ns: q.t.map(t => ({ kind: '', tone: k ? 'c' : 'e', w0: t / 2, x: 195, y: 0, y0: 0, vx: 0, vy: 0, fx: 0, fy: 0, w: t / 2, wet: 0, off: 0, open: [0, 0], gone: false, rough: .7, gloss: k ? .6 : 0, bump: [r(), r(), r(), r()].map(v => v * 2 - 1), mark: Array.from({ length: 5 }, () => ({ u: r() * 1.7 - .85, v: r() - .5, r: 2 + r() * 5, a: r() * TAU, k: r() })) }) as WaxNode) }; }) }; if (!told.start) { told.start = 1; say('2つがかみ合っている。壁からはがして、どちらを動かすか見る', 5); } sec = i.sec; hs = i.sec.halves!; node = i.sec.node; tornN = i.sec.tornN; settle(); cam = Math.min(0, top() - 180); },
    keep(i: Big) { Object.assign(i.sec!, { tornN, told, halves: hs }); }, state(i: Big) { const a = i.sec!.halves!, l = a.filter(h => !h.gone), left = (s: number) => { const q = a.filter(h => h.side === s).flatMap(h => h.skin.map(k => h.gone ? 0 : k.hp)); return q.reduce((x, y) => x + y, 0) / (q.length || 1); }; return { hp: [left(-1), left(1)], top: l.length ? Math.max(P.top, Math.min(...l.map(h => h.y))) : END, len: l.length ? 200 : 0 }; } };
})();
let own: typeof chain | typeof wind | typeof giant | null = null; // 引き出す大物（chain、wind、giant）を開いているとき
let alt: typeof twin | null = null; // 節とばねで動かない大物を開いているとき、その動きと絵
let acc = 0;
return {
  open, keep, state, make, get twin() { return alt; }, get own() { return own?.kind ?? ''; }, drawWax, laid, fit() { fit(); own?.fit(); }, draw, letGo, drawLaid: (i: Piece) => i.sub ? (i.sub.kind === 'chain' ? chain : i.sub.kind === 'wind' ? wind : giant).laid(i) : reel.memo(i, () => drawWax(laid(i.ns, i.len, i.sag), i.ns.map(n => ({ ...n.link, pull: 0 })))),
  run(dt: number) { if (own) { own.run(dt); return; } if (alt) { alt.run(dt); return; } acc += dt; while (acc >= 1 / 240) { acc -= 1 / 240; if (phase === 'play') step(1 / 240); if (hold > 0) { acc = 0; break; } } slowStep(dt); },
  aim(x: number, y: number) { if (own) { own.aim(x, y); return; } tip.tx = (x - OX) / S; tip.ty = y / S + cam; }, press() { if (own) { own.press(); return; } if (!alt && peg && tool === 2) { const n = node[grab]; if (Math.hypot(tip.tx - n.x, tip.ty - n.y + 16) < 70) { off = { x: peg.x - tip.tx, y: peg.y - tip.ty }; peg = null; snd.grip(); } else letGo(); } tip.on = true; tip.dt = bent ? .15 : 0; if (alt) { alt.press(); return; } const h = node[headOf()]; tongs = !peg && tool === 3 && !!h && Math.abs(tip.tx - h.x) < 32 && Math.hypot(tip.tx - h.x, tip.ty - h.y + 16) < 46; }, lift() { if (own) { own.lift(); return; } if (alt) { alt.letGo(); tip.on = false; return; } tip.on = false; if (grab < 0 || peg && tool !== 2) return; if (!peg && tool === 2 && !outT && !caught && has('hold')) { peg = tug(); off = { x: 0, y: 0 }; snd.grip(); say('はりついた。引いたまま、ほかの道具を使える', 3); } else letGo(); }, up: 58,
  swap() { if (own) { own.lift(); return; } if (alt) alt.letGo(); else if (grab >= 0 && !peg) letGo(); tip.on = false; tip.x = 195; tip.y = rod.y = Math.min(200, 200 + cam); },
  anchor(i: Big) { if (own) return own.anchor(); if (alt) return { x: W / 2, y: (alt.top() - cam) * S, r: P.r * S }; const h = i.sec!.node.findIndex(n => !n.gone), n = i.sec!.node[Math.min(N - 1, Math.max(0, h) + 1)]; return { x: OX + cx(n.y0) * S, y: (n.y0 - Math.min(0, i.sec!.node[Math.max(0, h)].y0 - 180)) * S, r: P.w[2] * S }; }, // 切り替わりで、上からの大物と重ねる所
  get torn() { return tornN; }, get bent() { return bent; }, get humps() { return humps; }, get lean() { return lean; }, get caught() { return caught; }, get node() { return node; }, get link() { return link; }, get stick() { return stick; }, get grab() { return grab; }, get peg() { return peg; }, get froth() { return froth; }, get cam() { return cam; }, get S() { return own ? own.S : S; }, get OX() { return own ? own.OX : OX; }, get outT() { return outT; }, get tension() { return own ? own.tense : tension; }, get tongs() { return tongs; }, get rod() { return rod; }, get cork() { return cork; }, get popped() { return popped; }, get pops() { return pops; }, get fv() { return fv; }, get pain() { return own ? own.pain : pain; }, get tip() { return tip; }, get phase() { return phase; }, frontier, cx, half, headOf, reach, W2, get T() { return T; },
};
})();

// ── 上から: 暗い穴を奥へ進み、小さいものを取り、大物にふれる ─────────────────
// 座標: x は右、y は下、z は耳の奥へ。耳の表面が z=0。のぞく目（cam）が穴の中心にそって奥へ動く
const above = (() => {
const T = ABOVE, END = 1850, F = 420, SEE = 400, DEEP = .85; // END: つきあたり、SEE: 目から先を描く長さ、DEEP: 断面の長さを、ここでの長さに直す
let puff = 0, sore = 0, clench = 0; // 大きいのが抜けるとき壁がふくらむ量、赤み、ビクッと縮んだ量
const radius = (z: number) => { const { rib } = LEVELS[level - 1].look; // 奥行き z での穴の太さ。ゆるく太ったり細ったりしながら続く
  if (z <= 0) return 122; return lerp(122, 105 + rib[0] * Math.cos(z / rib[1]), smooth(0, 100, z)) - 24 * smooth(END - 150, END, z) - (sore * 2 + clench * 13 - puff) * smooth(0, 40, z);
};
const wave = (a: number) => 1 + .03 * Math.sin(2 * a + .7) + .012 * Math.sin(3 * a + 1);
const wall = (a: number, z: number) => radius(z) * wave(a), axis = (z: number): [number, number] => { if (z <= 0) return [0, 0]; const { bend } = LEVELS[level - 1].look; return [bend[0] * (1 - Math.cos(z / 190)), bend[1] * (1 - Math.cos(z / 250))]; }; // ゆるく曲がりながら奥へ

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
  const r = rnd(97); uid = 0; items = [...rule().flakes.map(([a, z, q]) => make('flake', a, z, q, r)), ...(rule().sheets ?? []).map(q => make('sheet', q.a, q.z, 40, r, { spec: q.films, cap: q.cap, wrap: q.wrap, seed: Math.random() * 1e8 | 0, ...(q.cap && { z: PLUGS.at(-1)!.z - 1, z0: PLUGS.at(-1)!.z - 1, a: PLUGS.at(-1)!.a, r: PLUGS.at(-1)!.r }) })), ...PLUGS.map((p, i) => make('big', p.a, p.z, p.r, r, { plug: i, len: (p.w.length - 1) * 24 * DEEP }))]; bits = []; drops = []; sparks = []; rings = []; reds = []; told = {}; on = null; trip = null; look(0);
  pain = sore = clench = fv = eff = tr = puff = shake = glow = bright = veil = spillT = dwellT = fresh = walk = peekT = 0; clenchT = 9; zoom = calm ? 1 : .5; touched = walked = false; lamp = { x: 0, y: 0, z: -30, k: .5 };
  dam.start();
  tip = { sx: OX + 46 * S, sy: OY + 158 * S, tx: 0, ty: 0, x: 40, y: 150, z: -46, on: false } as typeof tip; tip.tx = tip.lx = tip.sx; tip.ty = tip.ly = tip.sy;
};
const tellOnce = (k: string, s: string, use = -1) => { if (told[k] && clock - told[k] < 9) return; told[k] = clock; say(s, 3.4); nudge = use; nudgeT = use >= 0 ? 3.4 : 0; };
const rest = () => items.filter(i => i.where === 'wall'), held = () => items.filter(i => i.where === 'spoon') as Flake[], bigs = () => items.filter(i => i.kind === 'big' && i.where === 'wall') as Big[];
const next = () => bigs().sort((a, b) => a.z0 - b.z0)[0] ?? null, limit = () => { const b = next(); return b ? b.z - T.stop : END - 330; }; // 大物の手前までしか進めない
const near = (i: Item) => { const d = i.z - cam.z; return d > -235 && d < (i.kind === 'big' || i.kind === 'sheet' && i.cap ? T.stop + 10 : T.light); }, reachable = () => rest().filter(i => near(i) && !i.stuck); // 明かりの中にあって、さわれるもの。大物は、すぐ前まで来たらさわれる

// 動き
const crumb = (x: number, y: number, z: number, n: number, pow: number, wet = 0) => { for (let i = 0; i < n && bits.length < 110; i++) { const a = Math.random() * TAU, v = pow * (.3 + Math.random() * .8); bits.push({ x: x + Math.cos(a) * 4, y: y + Math.sin(a) * 4, z, vx: Math.cos(a) * v - (x - cam.x) * .3, vy: Math.sin(a) * v - (y - cam.y) * .3, vz: -pow * (1 + Math.random() * 1.6), r: 1.2 + Math.random() * 2.2, a, s: (Math.random() - .5) * 12, t: 0, wet, k: Math.random() }); } };
const spark = (x: number, y: number, z: number, n: number, pow: number, c = '#fff3cf') => { for (let i = 0; i < n; i++) { const a = Math.random() * TAU, v = pow * (.3 + Math.random()); sparks.push({ x, y, z, vx: Math.cos(a) * v, vy: Math.sin(a) * v, t: 0, d: .4 + Math.random() * .6, r: 2 + Math.random() * 4, c }); } };
const ring = (x: number, y: number, z: number, r: number, d = .4, c?: string) => rings.push({ x, y, z, t: 0, d, r, c });
const spot = (a: number, z: number, inn = 8): [number, number, number] => { const [x, y] = axis(z), r = wall(a, z) - inn; return [x + Math.cos(a) * r, y + Math.sin(a) * r, z]; };
const depthOf = (i: Item) => lerp(i.z0, i.z, smooth(0, 1, i.fall));
const place = (i: Item) => { if (i.kind === 'sheet' && i.wrap !== undefined) return spot(i.a, Math.max(i.z + 18, cam.z + 30), 2); const z = depthOf(i); return spot(i.a, z, i.kind === 'big' || i.kind === 'sheet' && i.cap ? Math.min(radius(z) - 3, i.r + 6) : i.kind === 'sheet' ? 2 : i.r * (.42 + .3 * i.lift) + (i.heap ?? 0)); }; // 大物は穴をほとんどふさぎ、片側に寄っている
const seen = (i: Item) => { const q = at3(...place(i)); return { ...q, r: i.r * q.s }; }; // 画面での位置と大きさ
const front = (i: Big | Sheet) => { if (i.kind === 'big' || i.wrap === undefined) return seen(i); const [x, y] = axis(i.z), q = at3(x, y, i.z); return { ...q, r: radius(i.z) * q.s }; }; // 切り替わりで、近くの絵と重ねる所。ひと回りを覆うものは、穴のまん中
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
const deliver = (i: Flake, x: number, y: number) => { if (dam.on) { dam.give([i], x, y); return; } i.where = 'gone'; const z = cam.z - 30, q = back(x, y, z); ring(...q, z, 30 + i.r * 2, .4); spark(...q, z, 6, 120); buzz(8); toTray(i, x, y); snd.snap(Math.min(14, tray.length + fly.length)); touched = true; hintT = 0; }; // 外へ出せた
const load = (i: Item) => i.r > 16 ? 3 : 1, scoop = (i: Item) => { if (tool !== 4 && held().reduce((a, i) => a + load(i), 0) + load(i) > (dam.on ? DAM.room * 3 : T.room)) { tellOnce('full', '先に、乗っているものを外へ出す'); return; } i.where = 'spoon'; i.pop = 0; snd.kari(i.r > 16 ? 1 : 1.4); buzz(8); };
const wear = (i: Item, v: number) => { i.hp[0] = i.hp[1] = Math.max(0, i.hp[0] - v * Math.min(1, (13 / i.r) ** 2)); if (i.hp[0] <= 0 && !i.loose) { i.loose = true; i.wobV += 9; snd.peel(i.r > 16); } return i.hp[0] <= 0; };

// せき止められた耳。大物が2つ並んで、小さいものをせき止めている。どちらを抜くかで、崩れ方と、残りの抜きやすさが変わる。そのあと、遊ぶたびに違うことが1つ起きる
const dam = (() => {
  let fate = 0, out = 0, todo: { t: number; f: () => void }[] = [], from = [0, 0], giveT = 0, suckT = 0, dropT = 0, itch = 0, boomT = 9, roll = 0, sum: { n: number; v: number; q: { x: number; y: number; t: number; s: string } } | null = null; const queue: Flake[] = [], turnTo = new Map<Big, number>();
  const isOn = () => !!LEVELS[level - 1].dam, front = () => LEVELS[level - 1].dam === 1, flakes = () => rest().filter((i): i is Flake => i.kind === 'flake'), pile = () => isOn() ? flakes().filter(i => i.loose && !i.stuck && i.z - cam.z < T.light).length : 0;
  const pour = (l: Flake[]) => l.forEach((i, k) => { // 奥から手前へ、順に転がり出てくる
    const at = cam.z + 16 + (k * 37 % 58) + Math.random() * 8; i.stuck = false; i.loose = true; i.lift = 1; i.hp = [0, 0]; i.z0 = Math.max(depthOf(i), at + 110) + Math.random() * 60; i.z = at; i.a = TAU / 4 + ((k * .618 + .5) % 1 - .5) * (2.8 - (k / 11 | 0) * .75); i.heap = (k / 11 | 0) * 17; if (i.heap) i.z -= i.z - cam.z > 40 ? 14 : 0; i.fall = -.9 - k * .085 - Math.random() * .1;
    todo.push({ t: .55 + k * .033 + Math.random() * .05, f: () => { i.wobV += 14; (k % 3 ? snd.poro : snd.zari)(); if (k % 4 === 0) { buzz(12); shake = Math.max(shake, 5); } crumb(...place(i), 2, 60); } });
  });
  const slide = (l: Flake[], s: string) => { if (!l.length) return; snd.goso(); shake = Math.max(shake, 9); buzz([30, 30, 60]); pour(l); say(s, 3); };
  const more = (n: number, z: number) => Array.from({ length: n }, (_, k) => { const i = make('flake', 0, z, k % 5 === 1 ? 21 + Math.random() * 5 : 9 + Math.random() * 6, Math.random, { found: true, stuck: true }) as Flake; items.push(i); born.push(points(i)); return i; });
  const loosen = (i: Big) => { i.hp = [0, i.hp[1]]; if (i.sec) for (const q of i.sec.stick) { if (q.side < 0) q.hp = 0; } else PLUGS[i.plug] = { ...PLUGS[i.plug], stick: PLUGS[i.plug].stick.filter(q => q[1] > 0) }; i.wobV += 22; }; // 片側のくっつきが、はずれる
  const sneeze = () => { boomT = 0; itch = 0; shake = 20; buzz([80, 40, 120]); snd.boom(); const l = flakes().filter((i, k) => i.stuck ? k % 2 : i.loose); for (const i of l) { const q = seen(i); crumb(...place(i), 2, 160); i.where = 'gone'; queue.push(i); from = [q.x, q.y]; } for (const b of bigs()) if (b.z < cam.z + 200) loosen(b); say(l.length ? 'くしゃみで、まとめて吹き飛んだ' : 'くしゃみで、ゆるんだ', 3); };
  const events = [
    () => { itch = DAM.itch; say('むずむずしてきた', 2); snd.groan(.3); todo.push({ t: DAM.itch, f: sneeze }); },
    () => { const b = bigs().find(b => b.plug === 2), o = bigs().find(b => b.plug !== 2); if (!b) return; roll = 1.1; snd.groan(.6); say('奥の大きいのが、せり出してきた', 3); b.z0 = depthOf(b); b.z = cam.z + 87; b.r = Math.min(b.r, 52); b.fall = -.6; b.a = o ? (turnTo.get(o) ?? o.a) + Math.PI : b.a; todo.push({ t: .7, f: () => { snd.goso(); shake = 14; buzz([40, 30, 60]); b.wobV += 18; } }); },
    () => { roll = 1.6; snd.groan(.5); say('まだ、奥で音がする', 2); todo.push({ t: 1.5, f: () => slide(more(DAM.more, cam.z + 200), 'もっと大きいのが、崩れてきた') }); },
  ];
  return {
    get on() { return isOn(); }, get front() { return front(); }, get fate() { return fate; }, set fate(v: number) { fate = v; }, queue, pile,
    start() { todo = []; queue.length = 0; turnTo.clear(); out = itch = roll = giveT = suckT = dropT = 0; boomT = 9; sum = null; if (!front()) return; fate = Math.random() * events.length | 0; for (let k = 0; k < DAM.jam; k++) items.push(make('flake', k * 2.4, 96 + (k * 7) % 16, k % 5 === 2 ? 17 + Math.random() * 5 : 9 + Math.random() * 6, Math.random, { stuck: true, found: true, heap: k < 22 ? 0 : 20 + (k * 13) % 62 })); },
    gone(i: Big) { // 大物が抜けた
      if (!isOn()) return; peekT = 0; if (!front()) { slide(more(DAM.behind, i.z + 60), '後ろにたまっていたものが、どさっと出てきた'); return; } out++; const stuck = flakes().filter(q => q.stuck), left = bigs().filter(b => b !== i);
      if (out === 1) { const o = left.find(b => b.plug < 2)!; if (i.plug === 0) slide(stuck.slice(-30), 'せき止められていたものが、どさっと出てきた'); else { slide(stuck.slice(-13), '支えがなくなって、もう1つがずり落ちてきた'); if (o) { turnTo.set(o, 1.1); loosen(o); } } todo.push({ t: 3.2, f: events[fate] }); }
      else if (left.length) { slide(stuck, 'せきが切れた'); loosen(left[0]); } else slide([...stuck, ...more(9, i.z + 60)], '後ろにいたものも、いっしょに出てきた');
    },
    give(l: Flake[], x: number, y: number) { for (const i of l) { i.where = 'gone'; queue.push(i); } from = [x, y]; const z = cam.z - 30, q = back(x, y, z); ring(...q, z, 34 + l.length * 5, .4); spark(...q, z, 4 + l.length, 140); touched = true; hintT = 0; buzz(l.length > 5 ? [14, 20, 22] : 8); }, // まとめて外へ出す。1つずつ、続けてティッシュへ落ちる
    sweep(dt: number) { // なでた所にある、はがれたものを、全部すくう
      const l = held(); dropT -= dt; if (l.length && fv > T.spill && dropT <= 0) { dropT = .14; sink(l.at(-1)!, 14); snd.poro(); }
      if (fv > 14) for (const i of reachable()) if (i.kind === 'flake' && i.loose && i.fall >= .8 && held().length < DAM.room) { const q = seen(i); if (Math.hypot(tip.sx - q.x, tip.sy - q.y) < q.r + DAM.reach * S) { scoop(i); i.wobV += 8; } }
    },
    vacuum(dt: number) { // はがれたものは、近い順に、続けて吸いこまれる
      suckT -= dt; const l = reachable().filter((i): i is Flake => i.kind === 'flake' && i.loose && i.fall >= .8).map(i => { const q = seen(i); return { i, d: Math.hypot(tip.sx - q.x, tip.sy - q.y) - q.r }; }).filter(q => q.d < DAM.suck * S).sort((a, b) => a.d - b.d); if (!l.length) return false;
      for (const q of l) q.i.wobV += (Math.random() - .5) * 5; if (suckT <= 0) { suckT = .055; this.give([l[0].i], tip.sx, tip.sy); } return true;
    },
    clump(h: Flake) { if (!isOn() || !h.loose) return; const p = seen(h); let area = h.r ** 2, n = 0; for (const i of flakes()) if (i !== h && i.loose && !i.stuck && i.fall >= .8 && h.r < 30 && n < 3) { const q = seen(i); if (Math.hypot(q.x - p.x, q.y - p.y) > p.r + q.r + 10 * S) continue; area += i.r ** 2; i.where = 'gone'; n++; h.r = Math.min(34, Math.sqrt(area)); } if (n) { h.wobV += 16; snd.necha(); } }, // 液でぬらすと、近くのものがくっついて、かたまりになる
    run(dt: number) {
      if (!isOn()) return; boomT += dt; itch = Math.max(0, itch - dt); roll = Math.max(0, roll - dt); if (itch > 0) { shake = Math.max(shake, 2 + (DAM.itch - itch) * 5); if (Math.random() < dt * 14) { snd.horo(); crumb(...spot(Math.random() * TAU, cam.z + 60), 1, 40); } } if (roll > 0) shake = Math.max(shake, 3);
      if (!turn && phase === 'play') { for (const q of todo) q.t -= dt; const go = todo.filter(q => q.t <= 0); todo = todo.filter(q => q.t > 0); for (const q of go) q.f(); }
      const layer = (pile() / 11 | 0) * 17; for (const i of flakes()) if (!i.stuck && i.heap) i.heap += (Math.min(i.heap, layer) - i.heap) * Math.min(1, dt * 6); // 下がなくなったら、山が沈む
      for (const [b, a] of turnTo) { b.a += (a - b.a) * Math.min(1, dt * 5); if (Math.abs(a - b.a) < .01) turnTo.delete(b); }
      giveT -= dt; if (queue.length && giveT <= 0) { giveT = .045; const i = queue.shift()!, v = points(i); if (!sum || sum.q.t > .8) { sum = { n: 0, v: 0, q: { x: clamp(from[0], 70, W - 70), y: Math.max(from[1] - 60 * U, 190), t: 0, s: '' } }; gains.push(sum.q); } sum.n++; sum.v += v; sum.q.s = sum.n > 1 ? `${sum.n}個　+${yen(sum.v)}` : `+${yen(v)}`; sum.q.t = Math.min(sum.q.t, .12); toTray(i, from[0], from[1], true); snd.snap(Math.min(14, sum.n)); }
    },
    draw() { if (!isOn() || boomT > .95) return; const k = Math.min(1, boomT / .1), a = 1 - smooth(.6, .95, boomT); g.save(); g.globalAlpha = a; g.translate(OX, OY - 150 * S - boomT * 16); g.rotate(-.06); g.scale(.6 + k * .5, .6 + k * .5); g.font = `400 ${38 * U}px ${BIG}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round'; g.lineWidth = 10; g.strokeStyle = '#3f5566'; g.strokeText('はくしょん！', 0, 0); g.fillStyle = '#fff3df'; g.fillText('はくしょん！', 0, 0); g.restore(); },
  };
})();

const contact = (reachPx: number, x = tip.sx, y = tip.sy) => { // 道具の先がふれているもの。手前にあるものが先
  let best: { i: Item; d: number; z: number } | null = null; for (const i of reachable()) { if (i.fall < .8 || i.kind === 'sheet' && i.z - cam.z < -120) continue; if (i.kind === 'sheet' && i.wrap !== undefined) { const z = wallAt(x, y); if (!held().length && z > i.z - 4 && (i.wrap === 2 || z < i.z + tube.length(i)) && (!best || z + 60 < best.z)) best = { i, d: 0, z: z + 60 }; continue; } const q = seen(i), d = Math.hypot(x - q.x, y - q.y) - Math.max(q.r * (i.kind === 'big' ? .92 : 1), 11 * S) - (i.kind === 'big' ? 0 : reachPx * S) - (i === on ? 9 * S : 0); if (d < 0 && (!best || i.z < best.z - 25 || (i.z < best.z + 25 && d < best.d))) best = { i, d, z: i.z }; } return (best as { i: Item } | null)?.i ?? null;
};
const meet = (i: Big | Sheet, dt: number) => { // 大物にふれたら、断面へ。かけらを取る途中でかすっただけなら移らない
  if (held().length) { tellOnce('full', '先に、乗っているものを外へ出す'); return; }
  dwellT += dt; if (fresh > 0 || dwellT > (dam.pile() > 3 ? 1.2 : T.dwell)) enter(i.kind === 'big' && rest().find((q): q is Sheet => q.kind === 'sheet' && !!q.cap) || i); // 頭に膜がかぶさっていれば、先にそれをめくる
};
const pick = (dt: number) => { // 耳かき。ふれてやさしく動かすとはがれ、先に乗る。そのまま外へ運び出す
  const carry = held(), deep = wallAt(tip.sx, tip.sy); at = Math.atan2(tip.sy - OY, tip.sx - OX); eff = 0; let hurting = false, scr = 0;
  if (dam.on && carry.length && outside()) { dam.give(carry, tip.sx, tip.sy); snd.loop('scrape', 0); return false; }
  if (carry.length && outside()) { carry.forEach((i, k) => deliver(i, tip.sx + (k - (carry.length - 1) / 2) * 16 * S, tip.sy)); snd.loop('scrape', 0); return false; }
  on = tip.on && clenchT >= T.shut ? contact(tool === 4 ? 26 : 5) : null; if (!tip.on || clenchT < T.shut || deep < 0 && !on) { on = null; snd.loop('scrape', 0); return false; }
  if (dam.on) { dam.sweep(dt); if (on?.kind === 'flake' && on.where !== 'wall') on = null; } else if (carry.length && tool !== 4) { spillT = fv > T.spill ? spillT + dt : 0; if (spillT > .06) { spillT = 0; for (const i of carry) sink(i, 50); snd.poro(); say('こぼれた。ゆっくり運ぶ', 2.2); return false; } }
  tr += fv * dt; const rude = smooth(...T.rough as [number, number], fv); eff = smooth(...T.gentle as [number, number], fv) * lerp(1, T.roughEff, rude);
  if (tool === 4 && on?.kind === 'flake') { on.wobV += 6; scoop(on); dwellT = 0; snd.loop('scrape', 0); return false; } // 綿棒は、ふれただけでくっつく。いくつでも乗り、こぼれない
  if (on && on.kind !== 'flake') { meet(on, dt); snd.loop('scrape', 0); return false; } dwellT = 0; const lit = deep >= 0 && deep - cam.z < T.light;
  if (on) {
    const i = on, good = eff > .6, p = place(i); if (i.loose) { if (fv > 14) scoop(i); } else if (wear(i, eff * T.scoop * (i.wet > .3 ? T.scoopWet : 1) * dt)) scoop(i);
    if (i.where === 'wall') { i.hurt += dt * rude * T.chip; if (i.hurt >= 1) chipOff(i); } scr = good ? .35 : clamp(fv / 900, 0, 1);
    if (tr > (good ? 17 : 26)) { tr = 0; i.wobV += (Math.random() - .5) * 7; if (good) { snd.kari(i.r > 16 ? .9 : 1.35); spark(...p, 2, 80, '#ffe9a8'); if (Math.random() < .5) crumb(...p, 1, 45, i.wet); } else if (fv > T.rough[0]) { snd.zari(); shake = Math.max(shake, 2.5); } }
  } else if (tr > 30) { tr = 0; if (lit && !carry.length) snd.tick(.4); }
  if (tool === 4) sore = Math.max(0, sore - dt * SWAB.calm); else if (lit && !carry.length && !dam.pile()) { const quick = clamp((fv - T.painFrom) / 400, 0, 1.6); if (quick > 0) { hurting = true; pain += dt * quick * T.pain; } else if (!on && fv > 60) { hurting = pain < .5; if (pain < .5) pain += dt * T.bare; } }
  if (pain >= 1) flinch(at); snd.loop('scrape', scr * .3, eff > .6 ? 2700 : 800); return hurting;
};
const suck = (dt: number) => { // 吸引。かけらは吸い取り、大物にふれたら断面へ
  if (!tip.on || clenchT < T.shut) { on = null; return; }
  if (has('wide')) for (const i of reachable()) if (i.kind === 'flake' && i.fall >= .8) { const q = seen(i), d = Math.hypot(tip.sx - q.x, tip.sy - q.y) - q.r; if (d > GEAR.wide * S || d < 12 * S) continue; i.wobV += (Math.random() - .5) * 4; if (wear(i, (i.loose ? T.suckLoose : i.wet > .3 ? T.suckWet : T.suck) * .7 * dt)) { snd.out(); deliver(i, tip.sx, tip.sy); } }
  if (dam.on && dam.vacuum(dt)) return; on = contact(12); if (!on) { dwellT = 0; return; } const i = on; if (i.kind !== 'flake') { meet(i, dt); return; } dwellT = 0;
  i.wobV += (Math.random() - .5) * 3; if (Math.random() < dt * 20) snd.tick(.8); if (wear(i, (i.loose ? T.suckLoose : i.wet > .3 ? T.suckWet : T.suck) * dt)) { snd.out(); deliver(i, tip.sx, tip.sy); on = null; }
};
const pour = (dt: number) => { // 液。かけらはぬれて吸いやすくなる。大物にふれたら断面へ
  const i = contact(6); if (i && i.kind !== 'flake') { meet(i, dt); if (turn) return; } else dwellT = 0; if (tank <= 0) { dry(); return; } tip.dt = (tip.dt ?? 0) - dt; if (tip.dt <= 0) { tip.dt = .2; sip(); drops.push({ sx: tip.sx, sy: tip.sy, z: cam.z - 58, v: 60 }); }
};

// 進む。「奥へ」を1回押すと、次に何かが見える所まで進んで、自分で止まる
const ahead = () => { const far = limit(); if (far - cam.z < 3) return null; const i = rest().filter(i => i.kind !== 'big' && !(i.kind === 'sheet' && i.cap) && i.z > cam.z + T.here).sort((a, b) => a.z - b.z)[0]; return i && i.z - T.ahead < far ? Math.max(cam.z + 40, i.z - T.ahead) : far; }; // 次に止まる所
const behind = () => { const i = rest().filter(i => i.kind !== 'big' && !(i.kind === 'sheet' && i.cap) && i.z < cam.z + (i.kind === 'sheet' ? 40 : 8)).sort((a, b) => b.z - a.z)[0]; return i ? Math.max(0, i.z - T.ahead) : null; }; // 手前に残したものの所
const blocked = () => !!next() && limit() - cam.z < 3;
const depart = (to: number | null) => { if (to === null || Math.abs(to - cam.z) < 1) return; for (const i of held()) deliver(i, tip.sx, tip.sy); on = null; peekT = 0; walk = Math.sign(to - cam.z); trip = { from: cam.z, to, t: 0, d: calm ? .3 : clamp(Math.abs(to - cam.z) / T.pace, .8, 2.6) }; };
const stroll = (dt: number) => {
  const far = limit(); if (peekT > 0 && (peekT -= dt) <= 0) { const i = rest().filter(i => i.z > cam.z + T.here).sort((a, b) => a.z - b.z)[0]; if (i) depart(Math.min(cam.z + T.peek, i.z - T.light - 20, far)); else if (rest().length) say('奥まで来た。手前に残りがある', 3.4); } // 大物を抜いたあと、空いた先へ少しだけ進んで見せる
  if (trip) {
    trip.t = Math.min(1, trip.t + dt / trip.d); const k = trip.t * trip.t * (3 - 2 * trip.t), was = Math.floor(cam.z / 62); look(calm ? trip.t < .5 ? trip.from : trip.to : lerp(trip.from, trip.to, k)); veil = calm ? .85 * (1 - Math.abs(trip.t * 2 - 1)) : 0;
    if (!calm && Math.floor(cam.z / 62) !== was) snd.step(); if (trip.t >= 1) { const fwd = walk > 0; trip = null; walk = veil = 0; if (fwd && blocked()) { ring(...place(next()), 70, .5); buzz(14); snd.grip(); say(rest().some(i => i.kind === 'sheet' && i.cap) ? '大物の頭に、膜がかぶさっている' : '大物が道をふさいでいる。ふれて抜く', 3.4); } }
  }
  for (const i of rest()) { const d = i.z - cam.z; if (!i.found && d < T.light && d > -90) { i.found = true; if (i.kind === 'big' && !told['b' + i.id]) { told['b' + i.id] = 1; snd.found(); } if (i.kind === 'sheet' && !i.cap) { snd.found(); say(i.wrap === undefined ? '壁に、薄いものが貼りついている。ふれて、近づく' : ['薄いものが、穴をぐるっと一周している。ふれて、近づく', '長い筒のように、壁を覆っている。ふれて、近づく', 'つきあたりまで、袋のように覆っている。ふれて、近づく'][i.wrap], 3.4); } } else if (i.kind === 'big' && i === next() && d < 330 && !told['s' + i.id]) { told['s' + i.id] = 1; if (cam.z > 1) say('奥に、何かいる', 2.4); } }
};

const step = (dt: number) => {
  dam.run(dt); clenchT += dt; fresh -= dt; clench = clenchT < .08 ? clenchT / .08 : 1 - smooth(.4, .85, clenchT); sore = Math.max(0, sore - dt * .14); reds = reds.filter(k => (k.k -= dt * .16) > 0);
  const raw = tip.on ? Math.hypot(tip.tx - tip.lx, tip.ty - tip.ly) / dt / S : 0; tip.lx = tip.tx; tip.ly = tip.ty; fv += (Math.min(raw, 2400) - fv) * Math.min(1, dt * 9); if (tip.on && tool === 1 && has('motor')) fv = Math.max(fv, GEAR.motor);
  if (phase === 'play' && !turn) stroll(dt); else if (phase !== 'play') { walk = 0; trip = null; veil = calm ? smooth(-.8, -.78, endT) * (1 - smooth(-.62, -.6, endT)) : smooth(-1.15, -.8, endT) * (1 - smooth(-.62, .1, endT)); if (endT > -.72 && cam.z) { look(0); zoom = calm ? .7 : .9; bits = []; sparks = []; rings = []; } }
  idle = tip.on ? 0 : idle + dt; if (walk || idle > .6 && !turn) { const k = Math.min(1, dt * (walk ? 10 : 5)); tip.sx += (OX + 96 * S - tip.sx) * k; tip.sy += (OY + 150 * S - tip.sy) * k; } // 進むあいだと、手を離したあとは、道具を手前に引いておく
  else if (tool === 1 && clenchT < T.shut && tip.on) { const a = Math.atan2(tip.ty - OY, tip.tx - OX), r = Math.max(rimR() * 1.05, Math.hypot(tip.tx - OX, tip.ty - OY)), k = Math.min(1, dt * 30); tip.sx += (OX + Math.cos(a) * r - tip.sx) * k; tip.sy += (OY + Math.sin(a) * r - tip.sy) * k; } else { const k = Math.min(1, dt * 48); tip.sx += (tip.tx - tip.sx) * k; tip.sy += (tip.ty - tip.sy) * k; }
  let hurting = false; if (phase === 'play' && !turn && !walk) { if (tool & 1 || tool === 4) hurting = pick(dt); else { snd.loop('scrape', 0); eff = 0; on = null; if (tool === 0 && tip.on) pour(dt); if (tool === 2) suck(dt); } }
  if (!hurting) pain = Math.max(0, pain - dt * T.calmDown); snd.loop('slide', 0); snd.loop('suck', tool === 2 && tip.on && !walk && phase === 'play' && !turn ? .16 : 0, 380);
  for (const i of items) { i.wobV += (-i.wob * 700 - i.wobV * 11) * dt; i.wob += i.wobV * dt; i.fall = Math.min(1, i.fall + dt * 2.6); if (i.pop !== undefined) i.pop = Math.min(1, i.pop + dt * 5); if (i.kind === 'flake') i.lift += ((i.loose ? 1 : 1 - i.hp[0]) - i.lift) * Math.min(1, dt * 12); }
  for (const i of items) if (i.foam) { i.foam = Math.max(0, i.foam - dt); if (i.kind === 'flake' && i.where === 'wall') { wear(i, dt * .9); if (Math.random() < dt * 12) spark(...place(i), 1, 40, '#e9fbff'); } } // 泡がついたものは、ひとりでにはがれる
  for (const d of drops) { d.v += 900 * dt; d.z += d.v * dt; const z = wallAt(d.sx, d.sy), hit = z < 0 ? null : reachable().filter(i => { const q = seen(i); return Math.hypot(d.sx - q.x, d.sy - q.y) < q.r + 12 * S; }).sort((a, b) => a.z - b.z)[0], land = z < 0 ? cam.z : hit ? hit.z - 10 : Math.min(z, cam.z + 330);
    if (d.z >= land) { d.dead = 1; const p = back(d.sx, d.sy, land); snd.drop(); ring(...p, land, 22, .4, '150,232,255'); spark(...p, land, 3, 45, '#a9ecff'); if (hit?.kind === 'flake') { hit.wet = Math.min(1, hit.wet + T.drop); dam.clump(hit); if (has('foam')) hit.foam = 1.6; hit.wobV += 4; } } }
  drops = drops.filter(d => !d.dead); puff *= Math.exp(-dt * 5);
  for (const b of bits) { b.t += dt; b.vz += 640 * dt; b.x += b.vx * dt; b.y += b.vy * dt; b.z += b.vz * dt; b.a += b.s * dt; const [ax, ay] = axis(b.z), dx = b.x - ax, dy = b.y - ay, r = Math.hypot(dx, dy), inn = r < 116; if (inn && b.z > 0) { const m = radius(b.z) - 4; if (r > m) { b.x = ax + dx * m / r; b.y = ay + dy * m / r; b.vz *= .9; } } if (!inn && cam.z < 40 && b.z > -2 && b.z < 40) { b.z = -2; b.vz *= -.2; b.vx *= .5; b.vy *= .5; b.s *= .4; } }
  bits = bits.filter(b => b.t < 2.4);
  for (const s of sparks) { s.t += dt; s.x += s.vx * dt; s.y += s.vy * dt; s.vx *= .95; s.vy *= .95; } sparks = sparks.filter(s => s.t < s.d); for (const r of rings) r.t += dt; rings = rings.filter(r => r.t < r.d);
  shake *= Math.exp(-dt * 9); glow *= Math.exp(-dt * 1.3); bright += ((phase === 'end' ? 1 : 0) - bright) * Math.min(1, dt * 2.4);
  const k = calm || turn || walk ? 0 : tip.on ? .24 : 0; eye.x += (clamp((tip.sx - OX) / S * k, -30, 30) - eye.x) * Math.min(1, dt * 3.5); eye.y += (clamp((tip.sy - OY) / S * k, -30, 30) - eye.y) * Math.min(1, dt * 3.5); // のぞく目。道具の側へ少し傾く
  if (!turn) { const want = phase === 'end' ? cam.z ? 1.2 : .7 : packing && !calm ? .5 : lerp(held().length ? 1.06 : 1.12, held().length ? 1.16 : 1.24, smooth(0, 120, cam.z)); zoom += (want - zoom) * Math.min(1, dt * 2.2); }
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
const EARS: Record<'plain' | 'long' | 'elf' | 'elephant', number[][]> = { // 輪郭。前の点から続く曲線を、上のつけ根から耳たぶまで並べる
  plain: [[120, -120], [172, -232, 108, -332, -22, -332], [-142, -332, -216, -240, -210, -120], [-205, -18, -170, 58, -146, 128], [-124, 192, -132, 246, -88, 282], [-32, 324, 46, 290, 66, 228]],
  long: [[120, -120], [172, -226, 108, -316, -22, -316], [-142, -316, -220, -236, -214, -120], [-209, -18, -176, 62, -158, 140], [-142, 214, -164, 300, -104, 346], [-30, 392, 58, 330, 66, 228]],
  elf: [[120, -120], [150, -220, 40, -330, -190, -452], [-196, -340, -232, -240, -212, -120], [-200, -18, -166, 58, -142, 128], [-124, 180, -120, 220, -84, 250], [-32, 286, 46, 270, 66, 228]],
  elephant: [[120, -150], [190, -330, 40, -430, -170, -410], [-420, -386, -540, -190, -480, 60], [-440, 270, -330, 430, -190, 410], [-90, 396, -60, 330, -20, 300], [20, 276, 52, 260, 66, 228]],
};
const earLine = (end: number[]) => { const [a, ...l] = EARS[LEVELS[level - 1].look.ear ?? 'plain']; g.beginPath(); g.moveTo(a[0], a[1]); for (const q of [...l, end]) g.bezierCurveTo(...q as [number, number, number, number, number, number]); }, earPath = () => { earLine([80, 184, 92, 150, 122, 118]); g.closePath(); };
const drawEar = () => { // 右の耳を真上から。上が頭のてっぺん、右がほほ
  const hot = clamp(sore * .6 + clench * .35, 0, 1), skin = (c: string) => mix(tint(c), '#ff9a92', hot * .5);
  layer(90, () => { // 髪とほほ
    g.fillStyle = LEVELS[level - 1].look.hair; g.fillRect(-2600, -2200, 5200, 4400); g.lineCap = 'round';
    for (let i = -12; i < 14; i++) { const x = -300 + i * 92; g.beginPath(); g.moveTo(x + 340, -900); g.bezierCurveTo(x + 120, -420, x - 60, -80, x - 200, 620); stroke(30, 'rgba(255,226,206,.07)'); }
    g.beginPath(); g.moveTo(2600, -900); g.bezierCurveTo(900, -620, 380, -480, 268, -330); g.bezierCurveTo(212, -250, 176, -190, 60, 0); g.lineTo(-60, 250); g.bezierCurveTo(-110, 360, -260, 420, -420, 620); g.lineTo(-900, 2200); g.lineTo(2600, 2200); g.closePath(); g.fillStyle = skin('#ffd0b6'); g.fill();
    const b = g.createRadialGradient(400, 150, 10, 400, 150, 210); b.addColorStop(0, 'rgba(255,150,130,.32)'); b.addColorStop(1, 'rgba(255,150,130,0)'); g.fillStyle = b; g.fillRect(190, -60, 420, 420); // ほっぺ
  });
  g.save(); const o = at3(-6, 14, 40); g.translate(o.x, o.y); g.scale(o.s * 1.11, o.s * 1.11); const sh = g.createLinearGradient(20, 0, 84, 0); sh.addColorStop(0, 'rgba(84,44,48,.2)'); sh.addColorStop(1, 'rgba(84,44,48,0)'); earPath(); g.fillStyle = sh; g.fill(); g.restore();
  layer(0, () => {
    g.lineJoin = 'round'; g.lineCap = 'round'; const edge = skin('#e9ac91'), base = g.createLinearGradient(70, 0, 122, 0); base.addColorStop(0, skin('#ffe0cc')); base.addColorStop(1, skin('#ffd0b6')); earPath(); g.fillStyle = base; g.fill();
    earLine([74, 200, 82, 178, 94, 156]); stroke(5, edge);
    g.beginPath(); g.moveTo(92, -196); g.bezierCurveTo(56, -298, -118, -304, -166, -186); g.bezierCurveTo(-198, -92, -150, 28, -128, 112); g.bezierCurveTo(-104, 196, -8, 214, 52, 166); g.bezierCurveTo(112, 116, 122, -108, 92, -196); g.closePath(); const inn = g.createLinearGradient(40, 0, 112, 0); inn.addColorStop(0, skin('#fbbfa3')); inn.addColorStop(1, skin('#ffd0b6')); g.fillStyle = inn; g.fill(); // 内側のくぼみ
    g.beginPath(); g.moveTo(-116, 104); g.bezierCurveTo(-152, 40, -160, -60, -132, -122); g.bezierCurveTo(-106, -178, -38, -208, 34, -200); stroke(32, skin('#ffe0cc')); // 内側のひだは1本だけ
    if (LEVELS[level - 1].look.ring) { g.beginPath(); g.arc(-34, 306, 26, -.6, 3.9); stroke(13, '#8a5a1c'); stroke(8, '#ffcf5c'); g.beginPath(); g.arc(-34, 306, 26, 1.9, 2.7); stroke(3, '#fff3cf'); }
    const w = g.createRadialGradient(0, 0, 112, 0, 0, 158); w.addColorStop(0, skin('#f3b198')); w.addColorStop(1, tint('#f3b198') + '00'); g.fillStyle = w; g.beginPath(); g.arc(0, 0, 158, 0, TAU); g.fill();
  });
  layer(-14, () => { // 穴のすぐ脇の出っぱり（耳珠）
    const bump = () => { g.beginPath(); g.moveTo(190, -104); g.bezierCurveTo(132, -98, 108, -58, 110, -8); g.bezierCurveTo(112, 48, 138, 88, 190, 96); g.closePath(); }, sh = g.createLinearGradient(100, 0, 150, 0); sh.addColorStop(0, 'rgba(150,84,74,.3)'); sh.addColorStop(1, 'rgba(150,84,74,0)');
    g.save(); g.translate(-7, 5); bump(); g.fillStyle = sh; g.fill(); g.restore(); const q = g.createLinearGradient(110, 0, 190, 0); q.addColorStop(0, skin('#ffe0cc')); q.addColorStop(1, tint('#ffd0b6') + '00'); bump(); g.fillStyle = q; g.fill(); g.beginPath(); g.moveTo(148, -92); g.bezierCurveTo(118, -74, 108, -42, 110, -8); g.bezierCurveTo(111, 32, 124, 62, 150, 82); g.lineCap = 'round'; stroke(5, skin('#e9ac91'));
  });
};
// 光。目の近くは明るく、少し先から暗くなる。道具の先の明かりは近くの壁だけを照らす
const fall = (d: number) => d <= 0 ? 1 : Math.exp(-((d / (lerp(150, 235, bright) * T.light / PLAIN.above.light)) ** 1.6)), DIM = .07;
const daylight = (z: number, facing: number) => DIM + bright * .12 + fall(z - cam.z) * (.5 + .7 * facing);
const lampAt = (x: number, y: number, z: number, nx: number, ny: number, nz: number) => { const dx = lamp.x - x, dy = lamp.y - y, dz = lamp.z - z, d2 = dx * dx + dy * dy + dz * dz + 260; return lamp.k * Math.max(0, .25 + .75 * (dx * nx + dy * ny + dz * nz) / Math.sqrt(d2)) * 1.25 / (1 + d2 / 4600); };
let odd = false, walled: number[] = [], last: { nx: number; ny: number; x0: number; y0: number; w: number; h: number } | null = null; // 重いときは、壁を1コマおきに塗る
const PX = 230, LAY = 30, pad = document.createElement('canvas'); pad.width = pad.height = PX; const pg = pad.getContext('2d')!, img = pg.createImageData(PX, PX);
const room = new Float64Array(LAY + 1), sight = new Uint16Array(PX * PX), px = [0, 0, 0], FINE = [.031, .406, .406, 1.156, .781, .031, 1.156, .781, -.156, .969, .219, -.156, .594, .594, .969, .219]; // sight: 点ごとに見えている深さ、room: 深さごとの、中心からここまでの近さなら手前の輪にも全部入る、という近さの2乗
const SHADE = [66, 45, 51], HOT = [255, 132, 126];
const F10 = 14, tab = new Float64Array((LAY + 1) * F10); // 深さごとの [中心x, 中心y, 半径（画面）, 軸x, 軸y, 半径, 目からの深さ, 曲がりx, 曲がりy, 広がり, ふちの丸み, 明るさ, 手前のふちの陰, 奥の色]
const paintWall = (x0: number, y0: number, w: number, h: number) => { // 穴の壁を小さい絵に1点ずつ塗り、引きのばす。壁の深さと向きから明るさを決めるので、筒に見える
  const key = [x0, y0, w, h, cam.x, cam.y, cam.z, eye.x, eye.y, OX, OY, Z * 400, lamp.x, lamp.y, lamp.z, lamp.k * 200, bright * 200, sore * 200, pain * 200, clench * 200, puff, T.light, level]; // 壁の色を決めるもの全部（見た目 look は level で決まる）。目に見えない差しかなければ、前の絵のまま
  odd = !odd; g.imageSmoothingEnabled = true; if (last && (lag > 24 && odd || key.every((v, i) => Math.abs(v - walled[i]) < NEAR))) { g.drawImage(pad, 0, 0, last.nx, last.ny, last.x0, last.y0, last.w, last.h); return; }
  walled = key; inked(pad); const WALL = hex(deepTint('#f4b89d')), INNER = hex(deepTint('#e29a86')), WARM = hex(deepTint('#ffe9ce')), { sqrt, sin } = Math, cz = cam.z, dusk = 1 - bright * .45, wavy = .055 * (1 - bright), st = Math.max(sqrt(w * h / 11000), w / PX, h / PX), nx = Math.min(PX, Math.ceil(w / st)), ny = Math.min(PX, Math.ceil(h / st)), D = img.data, hot = Math.min(1, sore * .5 + pain * .25) * .5, base = DIM + bright * .12, lx = lamp.x, ly = lamp.y, lz = lamp.z - cam.z, lk = lamp.k * 1.25, [s0, s1, s2] = SHADE, [h0, h1, h2] = HOT, t = tab, W3 = F10 * LAY; last = { nx, ny, x0, y0, w: nx * st, h: ny * st };
  const zn = Math.max(0, cam.z - 300), zf = Math.min(END, cam.z + SEE + 60), mouth = 1 - smooth(0, 200, cam.z);
  for (let i = 0; i <= LAY; i++) { const z = zn + (zf - zn) * (i / LAY) ** 1.35, [ax, ay] = axis(z), q = at3(ax, ay, z), r = radius(z), z0 = Math.max(0, z - 30), [bx, by] = axis(z0 + 60), [cx, cy] = axis(z0), d = z - cam.z; t.set([q.x, q.y, r * q.s, ax, ay, r, d, (bx - cx) / 60, (by - cy) / 60, (radius(Math.min(END, z0 + 60)) - radius(z0)) / 60, (1 - smooth(0, 34, z)) * .9, fall(d), mouth * .4 * smooth(4, 60, z) * (1 - smooth(70, 230, z)), smooth(0, 260, d)], i * F10); }
  const dist = (o: number, x: number, y: number) => { const a = x - t[o], b = y - t[o + 1]; return a * a + b * b - t[o + 2] * t[o + 2]; }, rim = cam.z >= 300 ? 1e9 : t[2] * 1.05; let a = 0, deep = 0, first = 0;
  for (let i = 0; i <= LAY; i++) { const o = i * F10; let q = 1e9; for (let k = 0; k <= o; k += F10) q = Math.min(q, t[k + 2] - Math.hypot(t[k] - t[o], t[k + 1] - t[o + 1])); q -= 1e-6; room[i] = q > 0 ? q * q : -1; }
  const within = (o: number, x: number, y: number) => { const a = x - t[o], b = y - t[o + 1]; return a * a + b * b < room[o / F10]; };
  const dot = (x: number, y: number) => { // 1点の色を px に入れる。穴の外なら false
    const ex = x - t[0], ey = y - t[1]; if (ex * ex + ey * ey > rim * rim) return false;
    a = first; while (a > 0 && !within(a - F10, x, y)) a -= F10; while (a < W3 && dist(a, x, y) < 0) a += F10; first = a; if (dist(a, x, y) >= 0) a = Math.max(0, a - F10); // 手前から探す。曲がった所では、手前の壁が奥を隠す。隣の点の深さまでの輪に全部入っていれば、そこから探して答えは同じ
    let A = a, B = a + F10, k = 1, floor = 0; deep = a; if (a >= W3) { A = W3 - F10; B = W3; const u = x - t[B], v = y - t[B + 1]; floor = 1 - sqrt(u * u + v * v) / t[B + 2]; } else { const u = x - t[A], v = y - t[A + 1], e = x - t[B], f = y - t[B + 1], p = sqrt(u * u + v * v) - t[A + 2], q = sqrt(e * e + f * f) - t[B + 2]; k = p / (p - q); if (!(k > 0)) k = 0; else if (k > 1) k = 1; }
    const at = (n: number) => t[A + n] + (t[B + n] - t[A + n]) * k; let u = x - at(0), v = y - at(1); const r = sqrt(u * u + v * v) || 1; u /= r; v /= r; const z = at(6), w = at(5);
    let nz = (at(7) * u + at(8) * v + at(9)) * 2.6 - at(10); if (nz > .5) nz = .5; else if (nz < -.95) nz = -.95; const facing = u * .46 + v * .6 - nz * .6; let un = (-u * .62 - v * .78 - .1) / .85; un = un < 0 ? 0 : un > 1 ? 1 : un * un * (3 - 2 * un);
    const dx = lx - at(3) - u * w, dy = ly - at(4) - v * w, dz = lz - z, d2 = dx * dx + dy * dy + dz * dz + 260, ln = .25 + .75 * (dz * nz - dx * u - dy * v) / sqrt(d2), l = (base + at(11) * (.5 + .7 * facing)) * (1 - floor * .5) * (1 - un * at(12) * dusk) * (1 + wavy * sin((z + cz) * .066 + u * 1.9 + v * 1.2)) + (ln > 0 ? lk * ln / (1 + d2 / 4600) : 0);
    const c = l < 0 ? 0 : l > 1 ? 1 : l, h = l > .82 ? Math.min(.75, (l - .82) * .9) : 0, m = at(13), g2 = hot * (z > 400 ? .1 : 1 - z / 460) * (.35 + .65 * c);
    let q = s0 + (WALL[0] + (INNER[0] - WALL[0]) * m - s0) * c; q += (WARM[0] - q) * h; px[0] = q + (h0 - q) * g2; q = s1 + (WALL[1] + (INNER[1] - WALL[1]) * m - s1) * c; q += (WARM[1] - q) * h; px[1] = q + (h1 - q) * g2; q = s2 + (WALL[2] + (INNER[2] - WALL[2]) * m - s2) * c; q += (WARM[2] - q) * h; px[2] = q + (h2 - q) * g2; return true;
  };
  for (let j = 0; j < ny; j++) { let o = j * PX * 4; for (let i = 0; i < nx; i++, o += 4) { if (dot(x0 + (i + .5) * st, y0 + (j + .5) * st)) { D[o] = px[0]; D[o + 1] = px[1]; D[o + 2] = px[2]; D[o + 3] = 255; sight[o >> 2] = deep; } else { D[o + 3] = 0; sight[o >> 2] = 0; } } }
  for (let j = 1; j < ny - 1; j++) for (let i = 1; i < nx - 1; i++) { // 手前の壁が奥を隠すふちだけ、1点を8つに分けて塗り、ギザギザをなくす
    const n = j * PX + i, o = n * 4, me = sight[n]; if (Math.max(Math.abs(sight[n - 1] - me), Math.abs(sight[n + 1] - me), Math.abs(sight[n - PX] - me), Math.abs(sight[n + PX] - me)) < F10 * 3) continue; let r = 0, u = 0, v = 0, k = 0;
    for (let q = 0; q < 8; q++) if (dot(x0 + (i + FINE[q * 2]) * st, y0 + (j + FINE[q * 2 + 1]) * st)) { r += px[0]; u += px[1]; v += px[2]; k++; } if (k) { D[o] = r / k; D[o + 1] = u / k; D[o + 2] = v / k; }
  }
  pg.putImageData(img, 0, 0, 0, 0, nx, ny); g.drawImage(pad, 0, 0, nx, ny, x0, y0, nx * st, ny * st);
};
const drawHole = () => {
  const hot = clamp(sore * .5 + pain * .25, 0, 1), m = turn ? .3 : .02, X0 = -W * m, Y0 = -H * m, X1 = W * (1 + m), Y1 = H * (1 + m); g.save();
  if (cam.z < 300) {
    const a = at3(0, 0, 0), R0 = radius(0) * a.s * 1.06, rim = ringAt(0), lip = g.createLinearGradient(a.x - R0 * .7, a.y - R0 * .7, a.x + R0 * .7, a.y + R0 * .7); lip.addColorStop(0, mix(tint('#eeb096'), '#ff9a92', hot * .5)); lip.addColorStop(.5, mix(tint('#ffd3bc'), '#ff9a92', hot * .5)); lip.addColorStop(1, mix(tint('#fff0e2'), '#ff9a92', hot * .5)); loopPath(rim); g.lineJoin = 'round'; stroke(17 * a.s, lip); // ふちの厚み。左上は陰、右下は光を受ける
    loopPath(rim); g.clip(); const x0 = Math.max(X0, a.x - R0 * 1.03), y0 = Math.max(Y0, a.y - R0 * 1.03); paintWall(x0, y0, Math.min(X1, a.x + R0 * 1.03) - x0, Math.min(Y1, a.y + R0 * 1.03) - y0);
  } else paintWall(X0, Y0, X1 - X0, Y1 - Y0);
  const blush = (a: number, z: number, al: number, r: number) => { const o = at3(...spot(a, z)), rr = r * o.s, gr = g.createRadialGradient(o.x, o.y, 3, o.x, o.y, rr); gr.addColorStop(0, `rgba(255,96,100,${al})`); gr.addColorStop(.5, `rgba(255,112,112,${al * .5})`); gr.addColorStop(1, 'rgba(255,112,112,0)'); g.fillStyle = gr; g.fillRect(o.x - rr, o.y - rr, rr * 2, rr * 2); };
  for (const k of reds) if (Math.abs(k.z - cam.z) < 260) blush(k.a, k.z, k.k * .85, 100); if (pain > .02 && tool === 1) blush(at, cam.z + 40, clamp(pain * 1.1, 0, 1), 40 + pain * 64); g.restore();
  reel.mark(BODY); if (bright > .5 && !cam.z) { const q = at3(...axis(260), 260), R0 = radius(260) * q.s; for (const [a, d, r, t] of [[4.1, 1.1, 9, 0], [.6, 1.25, 7, .4], [2.3, 1.05, 6, .75]]) { const k = (bright - .5) * 2 * (.45 + .55 * Math.abs(Math.sin(clock * 1.7 + t * 5))), x = q.x + Math.cos(a) * d * R0, y = q.y + Math.sin(a) * d * R0, n = r * k * Z * 1.5; g.beginPath(); g.moveTo(x, y - n); g.quadraticCurveTo(x, y, x + n, y); g.quadraticCurveTo(x, y, x, y + n); g.quadraticCurveTo(x, y, x - n, y); g.quadraticCurveTo(x, y, x, y - n); g.fillStyle = '#fff6e2'; g.fill(); } } // きれいになった印
};

const DUSK = '#8a5c4a', NIGHT = '#4b343b'; let fog = 0; // fog: 暗がりにとけこむ量
const HUE: Record<string, string[]> = { flake: ['#f8df9f', '#eec574', '#c98f45'], a: ['#eec06c', '#d99a42', '#a9702f'], b: ['#f6d592', '#e3b25e', '#b37f36'], c: ['#e8b264', '#d08a3c', '#9e6228'], e: ['#fbe6b0', '#ecca7c', '#bd9145'], mix: ['#fbe9bd', '#ecd096', '#b98f4e'] }; // 明るい面、地、厚み。大物は断面と同じ色
const hueOf = (i: Flake | Big) => HUE[i.kind === 'flake' ? 'flake' : PLUGS[i.plug].mat ? 'mix' : PLUGS[i.plug].tone];
const outline = (i: Flake | Big, r: number) => { const small = i.kind === 'flake', n = small ? i.r > 16 ? 8 : 6 : 9, P = small ? null : PLUGS[i.plug], amp = small ? .2 : .05 + .06 * (P!.rough ?? 1), long = small ? 1 + .16 * i.lump[8] : 1.04 + .07 * i.lump[8]; return Array.from({ length: n }, (_, k) => { const a = k * TAU / n + (small ? i.spin : i.lump[7] * .4) + i.lump[(k * 2) % 7] * .16, q = r * 1.06 * (1 + amp * i.lump[k % 9]); return { x: Math.cos(a) * q * long, y: Math.sin(a) * q / (small ? long : 1) }; }); }; // 角のある薄いかけら
const shell = (pts: Pt[], r: number, c: string) => { g.fillStyle = c; poly(pts); g.lineJoin = 'round'; g.fill(); stroke(r * .3, c); };
const toned = (c: string, k: number) => mix(k < 0 ? mix(c, '#fff3d0', -k * 2.4) : mix(c, DUSK, k), NIGHT, fog);
const shine = (x: number, y: number, z: number, a: number) => { const c = Math.cos(a), s = Math.sin(a); return clamp(.6 - .72 * (daylight(z, c * .5 + s * .62 + .3) + .1 + lampAt(x, y, z, -c, -s, -.55) * 1.15), -.12, .6); }; // その場所の耳垢の暗さ。明かりの近くは明るい
const sprite = (i: Flake | Big, r: number, dark = 0, bend: number[] | null = null) => { // かけらや、大物の頭を1つ
  const wet = i.wet, [hi, mid, lo] = hueOf(i).map((c, k) => toned(mix(c, ['#f0b04e', '#d58c30', '#a8651f'][k], wet * .7), dark)), big = i.kind === 'big', plug = i.kind === 'big' ? PLUGS[i.plug] : null, thick = r * (big ? .16 : .2), P = outline(i, r).map(p => { if (!bend) return p; const k = p.x > 0 ? 0 : 1, l = bend[k] * smooth(.1, 1, Math.abs(p.x) / r), t = 1 + .08 * p.y / r; return { x: p.x * t * (1 - l * .1), y: p.y - l * r * .24 }; }); g.lineJoin = g.lineCap = 'round';
  shell(P.map(p => ({ x: p.x, y: p.y + thick })), r, lo); shell(P, r, mid); g.save(); poly(P.map(p => ({ x: p.x * 1.12, y: p.y * 1.12 }))); g.clip();
  if (plug?.mat) { g.beginPath(); g.moveTo(-r * .02, -r * 1.4); g.quadraticCurveTo(-r * .5, -r * .1, r * .1, r * 1.5); g.lineTo(-r * 1.6, r * 1.5); g.lineTo(-r * 1.6, -r * 1.4); g.fillStyle = toned('#e39a35', dark); g.globalAlpha = .55; g.fill(); g.globalAlpha = 1; } // ねばる所が、奥から透けて見える側
  shell(P.map(p => ({ x: p.x * .8 - r * .08, y: p.y * .8 - r * .1 })), r, plug?.mat ? mix(hi, mid, .3) : hi);
  g.beginPath(); g.moveTo(-r * .55, r * .2); g.quadraticCurveTo(-r * .05, -r * .12, r * .5, r * .06); g.globalAlpha = .55; stroke(r * (big ? .06 : .1), mid); if (big) { g.beginPath(); g.moveTo(-r * .2, r * .52); g.quadraticCurveTo(r * .2, r * .34, r * .62, r * .46); stroke(r * .05, mid); } g.globalAlpha = 1;
  if (plug?.roll) { g.beginPath(); for (let q = 0; q <= 30; q++) { const h = q / 30, a = i.spin + h * 11, d = r * lerp(.86, .1, h); q ? g.lineTo(Math.cos(a) * d, Math.sin(a) * d) : g.moveTo(Math.cos(a) * d, Math.sin(a) * d); } stroke(r * .06, lo); } // 巻いたものは、上からも巻きが見える
  if (wet > .3) { g.globalAlpha = wet * .8; g.beginPath(); g.arc(-r * .1, -r * .05, r * .62, 3.5, 4.5); stroke(r * .15, toned('#fff6dc', Math.max(0, dark))); g.globalAlpha = 1; } g.restore();
};
const trunk = (i: Big, dark: number) => { // 大物の、奥へ続く所。穴の暗さにとけこませる
  const n = 8, L: Pt[] = [], R: Pt[] = [], pts = Array.from({ length: n + 1 }, (_, k) => { const s = k / n * i.len, z = Math.min(depthOf(i) + s, END - 10), o = at3(...spot(i.a, z, Math.min(radius(z) - 3, i.r + 6 + 14 * k / n))); return { ...o, w: i.r * o.s * (.95 - .5 * (k / n) ** 1.6) * (1 + .05 * i.lump[(k * 4) % 9]) }; });
  pts.forEach((p, k) => { const a = pts[Math.max(0, k - 1)], b = pts[Math.min(n, k + 1)], m = Math.hypot(b.x - a.x, b.y - a.y) || 1, u = -(b.y - a.y) / m, v = (b.x - a.x) / m; L.push({ x: p.x + u * p.w, y: p.y + v * p.w }); R.push({ x: p.x - u * p.w, y: p.y - v * p.w }); });
  const q = g.createLinearGradient(pts[0].x, pts[0].y, pts[n].x + .01, pts[n].y), c = toned(hueOf(i)[1], dark); for (const [t, k] of [[0, .3], [.45, .72], [1, .95]]) q.addColorStop(t, mix(c, NIGHT, k)); poly([...L, ...R.reverse()]); g.fillStyle = q; g.fill();
};
const drawItem = (i: Item) => { if (i.kind === 'sheet') { drawSheet(i); return; }
  const q = seen(i), z = depthOf(i), d = z - cam.z, [ax, ay] = axis(z), c = at3(ax, ay, z), big = i.kind === 'big', rot = Math.atan2(q.y - c.y, q.x - c.x) - TAU / 4, p = place(i), dark = shine(...p, i.a), flat = lerp(big ? .95 : .66, 1, i.lift * .6), gone = smooth(T.light + 150, T.light + 250, d); if (gone >= 1 || d < -240) return; fog = lerp(.8 * smooth(T.light - 60, T.light + 60, d), 1, gone);
  const dx = p[0] - lamp.x, dy = p[1] - lamp.y, far = i.lift * .3; g.save(); // 壁に落ちる影。明かりと反対の側へのびる
  if (big) g.translate(q.x, q.y + q.r * .06); else { const side = clamp((-Math.sin(i.a) * dx + Math.cos(i.a) * dy) / 90, -1, 1) * lamp.k, w = at3(...spot(i.a + side * i.r * (.25 + far) / 100, z + i.r * (.9 + far * 2), 1)); g.translate(w.x, w.y); g.rotate(rot); g.scale(1, .72); }
  for (const [k, al] of big ? [[1.1, .18], [1.2, .12]] : [[1.16, .13], [.98, .17]]) { g.beginPath(); g.arc(0, 0, q.r * k, 0, TAU); g.fillStyle = `rgba(58,28,34,${al * (1 - far * .35) * (1 - fog)})`; g.fill(); } g.restore();
  if (big) trunk(i, dark);
  g.save(); g.translate(q.x, q.y); g.rotate(rot + i.wob * .05 * (calm ? 0 : 1)); g.scale(1, flat); sprite(i, q.r, dark, big ? [1 - i.hp[0], 1 - i.hp[1]].map(f => f * .7) : null); g.restore();
  if (fog > .05) { // 暗がりでは、ふちとつやだけが先に見える。つやのまたたきは毎秒20回ずつ変える（1回の差は目に見えず、間のコマを塗らずに済む）
    const al = Math.min(1, fog * 1.4) * (1 - gone), tw = calm ? .8 : .72 + .28 * Math.sin(Math.floor(clock * 20) / 20 * 2.1 + i.id), rim = g.createLinearGradient(-q.r, -q.r, q.r * .7, q.r * .7); rim.addColorStop(0, `rgba(240,188,128,${al * .75})`); rim.addColorStop(1, 'rgba(240,188,128,0)'); g.save(); g.translate(q.x, q.y); g.save(); g.rotate(rot); g.scale(1, flat); poly(outline(i, q.r * 1.1)); g.restore(); g.lineCap = g.lineJoin = 'round'; stroke(Math.max(1.6, q.r * .06), rim); g.beginPath(); g.moveTo(-q.r * .56, -q.r * .2); g.quadraticCurveTo(-q.r * .46, -q.r * .5, -q.r * .12, -q.r * .58); stroke(Math.max(2.2, q.r * .11), `rgba(255,232,186,${al * .8 * tw})`); g.restore();
  } fog = 0;
};
const drawWrap = (i: Sheet) => { // 穴のひと回りを覆う薄いもの。深さごとの輪を、奥から塗る
  const d = i.z - cam.z, al = 1 - smooth(T.light + 60, T.light + 200, d), w = i.tube ??= tube.make(i.wrap!, i.seed, i.a), n = w.b.length; if (al <= 0) return;
  const at = (j: number, s: number, inn = 2) => { const a = j * TAU / n, t = w.dome && s > w.len ? clamp((s - w.len) / w.cap, 0, 1) * TAU / 4 : 0, z = Math.max(cam.z - 200, i.z + Math.min(s, w.len) + w.deep * Math.sin(t)), [x, y] = axis(z), r = (wall(a, z) - inn) * Math.cos(t); return at3(x + Math.cos(a) * r, y + Math.sin(a) * r, z); };
  const fogged = (c: string, s: number) => { const z = Math.max(cam.z, i.z + Math.min(s, w.len + w.deep)); return mix(toned(c, shine(...spot(i.a, z), i.a)), DUSK, .85 * smooth(T.light - 70, T.light + 130, z - cam.z)); }, STEP = 14; g.globalAlpha = al; g.lineJoin = g.lineCap = 'round';
  for (let s = Math.floor(w.full / STEP) * STEP; s >= 0; s -= STEP) { if (i.z + s + STEP < cam.z - 60 && s < w.len) break; if (i.z + Math.min(s, w.len) > cam.z + SEE) continue; const ring = (k: number, back: boolean) => { for (let q = 0; q <= n; q += 2) { const j = (back ? n - q : q) % n, p = at(j, clamp(k, w.b[j], w.e[j])); q ? g.lineTo(p.x, p.y) : g.moveTo(p.x, p.y); } g.closePath(); }; g.beginPath(); ring(s, false); ring(s + STEP + 1, true); g.fillStyle = fogged(s / STEP % 3 === 1 ? '#dda94c' : '#e6b355', s); g.fill(); }
  const run = (get: (j: number) => Pt, w0: number, c: string) => { g.beginPath(); let on = false; for (let j = 0; j <= n; j++) { const q = j % n; if (w.e[q] - w.b[q] <= 6) { on = false; continue; } const p = get(q); on ? g.lineTo(p.x, p.y) : g.moveTo(p.x, p.y); on = true; } stroke(w0 * S, fogged(c, 0)); }; if (d > -60) run(j => at(j, w.b[j]), 3.4, '#b5792a');
  for (const s of w.spots) if (!s.off && i.z + s.s > cam.z) { const p = at(s.j, s.s); g.beginPath(); g.ellipse(p.x, p.y, s.r * p.s * .5, s.r * p.s * .85, s.j * TAU / n, 0, TAU); g.fillStyle = fogged('#b86a1c', s.s); g.fill(); }
  if (d > -60) for (let j = 0; j < n; j++) { const q = (j + 1) % n; if (w.f[j] - w.b[j] < 6 && w.f[q] - w.b[q] < 6 || w.e[j] - w.b[j] <= 6 || w.e[q] - w.b[q] <= 6) continue; const up = (k: number) => at(k, w.b[k], 2 + Math.min(20, (w.f[k] - w.b[k]) * .7)), a = up(j), b = up(q), c = at(q, Math.min(w.f[q], w.b[q] + 30)), e = at(j, Math.min(w.f[j], w.b[j] + 30)); poly([a, b, c, e]); g.fillStyle = fogged('#fff3cf', 0); g.fill(); stroke(1, fogged('#fff3cf', 0)); } // 浮いた所は、裏の白が見える
  g.globalAlpha = 1;
};
const drawSheet = (i: Sheet) => { if (i.wrap !== undefined) { drawWrap(i); return; } // 壁に貼りついた薄いもの。点の並びを、壁の曲がりにそわせる
  if (i.cap) { const q = seen(i), d = i.z - cam.z, al = 1 - smooth(T.light - 90, T.light + 70, d); if (al <= 0) return; i.films ??= i.spec.map((s, k) => film.make(s, i.seed + k * 101)); g.save(); g.translate(q.x, q.y); g.globalAlpha = al * .93; const k = q.r * 1.12 / 100; for (const f of i.films) { g.save(); g.scale(k, k); g.drawImage(f.front, -f.w, -f.h, f.w * 2, f.h * 2); g.restore(); } g.restore(); g.globalAlpha = 1; return; }
  const d = i.z - cam.z, gone = smooth(T.light + 60, T.light + 200, d); if (gone >= 1 || d < -160) return; const dark = shine(...place(i), i.a); i.films ??= i.spec.map((q, k) => film.make(q, i.seed + k * 101)); g.lineJoin = 'round';
  const on = (x: number, y: number) => { const z = Math.max(cam.z - 200, i.z - y * .62); return at3(...spot(i.a - x * .62 / radius(z), z, 1)); };
  for (const f of i.films) { const fogged = (c: string) => mix(toned(c, dark), DUSK, .8 * smooth(T.light - 70, T.light + 60, d)); g.globalAlpha = 1 - gone; g.beginPath(); if (f.rim.length) f.rim.forEach((q, k) => { const p = on(f.x + q.x, f.y + q.y); k ? g.lineTo(p.x, p.y) : g.moveTo(p.x, p.y); }); else for (const c of f.cells) [[-5, -5], [5, -5], [5, 5], [-5, 5]].forEach(([u, v], k) => { const p = on(f.x + c.x + u, f.y + c.y + v); k ? g.lineTo(p.x, p.y) : g.moveTo(p.x, p.y); });
    if (f.rim.length) { g.closePath(); stroke(3 * S, fogged('#b5792a')); } g.fillStyle = fogged('#e6b355'); g.fill(); for (const e of f.ends) { if (e.cell.hp > 0) continue; const a = on(f.x + e.x - e.ny * 17, f.y + e.y + e.nx * 17), b = on(f.x + e.x + e.nx * 20, f.y + e.y + e.ny * 20), c = on(f.x + e.x + e.ny * 17, f.y + e.y - e.nx * 17); g.beginPath(); g.moveTo(a.x, a.y); g.quadraticCurveTo(b.x, b.y, c.x, c.y); g.closePath(); g.fillStyle = fogged('#fff3cf'); g.fill(); } } // 浮いた端は、裏の白が見える
  g.globalAlpha = 1;
};
const drawHeld = () => held().forEach((i, k, l) => { const s = Z * 1.16 * (.8 + .2 * (i.pop ?? 1)), a = dam.on ? k * 2.4 : l.length > 1 ? k * TAU / l.length - 1 : 0, d = dam.on ? 9.5 * Math.sqrt(k) * S : l.length > 1 ? 9 * S : 0, x = tip.sx + Math.cos(a) * d, y = tip.sy + Math.sin(a) * d * (dam.on ? .72 : 1) - (dam.on ? 5 + k * 1.3 : 5) * S; g.beginPath(); g.arc(x + 7 * S, y + 13 * S, i.r * s, 0, TAU); g.fillStyle = 'rgba(70,40,48,.18)'; g.fill(); g.save(); g.translate(x, y); g.rotate(Math.sin(clock * 5 + k) * .06); sprite(i, i.r * s); g.restore(); });

const taper = (x0: number, y0: number, r0: number, x1: number, y1: number, x2: number, y2: number, r2: number, c: string) => { const L: Pt[] = [], R: Pt[] = []; for (let i = 0; i <= 14; i++) { const t = i / 14, u = 1 - t, x = u * u * x0 + 2 * u * t * x1 + t * t * x2, y = u * u * y0 + 2 * u * t * y1 + t * t * y2, dx = 2 * u * (x1 - x0) + 2 * t * (x2 - x1), dy = 2 * u * (y1 - y0) + 2 * t * (y2 - y1), m = Math.hypot(dx, dy) || 1, r = lerp(r0, r2, t * t * .5 + t * .5); L.push({ x: x - dy / m * r, y: y + dx / m * r }); R.push({ x: x + dy / m * r, y: y - dx / m * r }); } poly([...L, ...R.reverse()]); g.fillStyle = c; g.fill(); };
const drawTool = () => { // 柄は手元（右下）へ向かって太くなる。先は奥へ入るほど小さい
  if (phase === 'end') return; const x = tip.sx, y = tip.sy, s = Z * F / (F + tip.z - cam.z), ex = x + W * .16 + 40, ey = H + 80, up = tip.z - cam.z < -20; g.lineCap = 'round'; g.lineJoin = 'round';
  if (tool === 3) { const gap = (held().length ? 5 : 9) * S; for (const [d, c] of [[1, '#8fc7c9'], [-1, '#cdeeea']] as [number, string][]) for (const [w, col] of [[1.6, '#3a6f78'], [0, c]] as [number, string][]) taper(x + d * gap, y, 2 * s + w, x + 14 + d * 16, y + 70 * U, ex + d * 9, ey, 7 * U + w, col); }
  else if (tool === 4) { const r = 5 * s, mx = x + 8, my = y + 70 * U; taper(x, y, r * .5 + 1.6, mx, my, ex, ey, 10 * U, '#6f9aa0'); taper(x, y, r * .5, mx, my, ex, ey, 8 * U, '#e8f6f4'); g.beginPath(); g.ellipse(x, y, r * 1.3, r * 1.9, -.12, 0, TAU); g.fillStyle = '#fffdf8'; g.fill(); stroke(2, '#a9b9b8'); }
  else if (tool === 1) {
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
  if (phase !== 'play' || tip.on || walk || turn) return; const f = tool === 1 && !touched ? reachable().find(i => i.kind === 'flake') : null, near2 = dam.on ? bigs().filter(near) : [], b = dam.on ? dam.pile() ? null : near2[Math.floor(clock * .375) % near2.length] ?? null : blocked() ? next() : null; g.lineCap = 'round';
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
  dam.draw(); if (veil > .01) { g.fillStyle = `rgba(255,238,214,${veil})`; g.fillRect(-W, -H, W * 3, H * 3); }
};
const view = { t: -1, x: 0, y: 0, zoom: 1 }; // 最後に耳と壁を描いたときの、時刻と、目の傾きと、寄り
const draw = (quiet = false) => {
  Z = S * zoom; const up = phase === 'end' ? smooth(.9, 1.6, endT) * H * .2 : 0, q = calm ? 0 : shake; g.save(); g.translate((Math.random() - .5) * q, (Math.random() - .5) * q - up);
  const b = next(), hide = b ? b.z + 30 : 1e9, still = tip.on && !quiet && !walk && !turn && phase === 'play' && q < .5 && clock - view.t < .029 && reel.hold(), { x, y } = eye;
  if (still) { eye.x = view.x; eye.y = view.y; Z = S * view.zoom; reel.mark(BODY); } else { Object.assign(view, { t: clock, x, y, zoom }); if (cam.z < 300) drawEar(); drawHole(); } // 上からこすっている間、耳と壁は毎秒30回だけ描く。間のコマの耳垢は、その壁に合わせた所に描く
  for (const i of rest().filter(i => i.z < hide).sort((a, b) => depthOf(b) - depthOf(a))) drawItem(i); eye.x = x; eye.y = y; Z = S * zoom; if (!quiet) { reel.mark(TOP); drawGuide(); drawTool(); drawHeld(); drawFx(); } g.restore();
};
let acc = 0;
return {
  dam, reset, fit, draw, seen, front, sprite, rest, held: () => [...held(), ...dam.queue], bigs, next, limit, near, reachable, ahead, behind, blocked, END,
  run(dt: number) { acc += dt; while (acc >= 1 / 120) { acc -= 1 / 120; Z = S * zoom; step(1 / 120); if (turn && !turn.t) { acc = 0; break; } } },
  aim(x: number, y: number) { tip.tx = x; tip.ty = y; },
  press() { tip.on = true; tip.dt = 0; fv = 0; fresh = .1; dwellT = 0; tip.sx = tip.lx = tip.tx; tip.sy = tip.ly = tip.ty; }, up: 62,
  lift() { if (walk || idle > .6) { tip.tx = tip.sx; tip.ty = tip.sy; } tip.on = false; on = null; if (outside() && held().length) { if (dam.on) dam.give(held(), tip.sx, tip.sy); else for (const i of held()) deliver(i, tip.sx, tip.sy); } }, swap() { this.lift(); for (const i of held()) sink(i, 0); }, // 耳かきに乗ったものは、指を離しても落ちない
  go(way: number) { if (phase === 'play' && !turn && !walk) { walked = true; depart(way > 0 ? ahead() : behind() ?? Math.max(0, cam.z - 220)); } }, // 「奥へ」「手前へ」
  chip: (r: number) => make('flake', 0, 0, r, Math.random, { where: 'gone' }) as Flake,
  update(i: Big | Sheet, gone: boolean) { if (i.kind === 'big') { const s = side.state(i); i.hp = s.hp; i.z = i.z0 = PLUGS[i.plug].z + Math.min(60, (s.top - PLUGS[i.plug].top) * DEEP); i.len = s.len * DEEP; } if (gone) { i.where = 'gone'; glow = 1; if (i.kind === 'big') tank = full(); if (i.kind === 'big') { peekT = .45; dam.gone(i); } const p = place(i); ring(...p, 90, .5); spark(...p, 10, 160); } }, // 断面で進んだぶんを、上からの絵に映す
  get walking() { return walk; }, sheets: () => items.filter((i): i is Sheet => i.kind === 'sheet'), get peeking() { return peekT > 0; }, get cam() { return cam; }, get tip() { return tip; }, get items() { return items; }, get zoom() { return zoom; }, get S() { return S; }, get O() { return [OX, OY]; }, get rim() { return rimR(); }, get fv() { return fv; }, get pain() { return pain; }, get lamp() { return lamp; }, at3, axis, wall, radius, outside, wallAt, T,
};
})();

// ── 壁の正面: 貼りついた薄いものを、端からつまんで折り返す ───────────────────
// 膜は細かい点の集まり。点ごとに、壁へのくっつき（hp）を持つ。つまむと、指とつまんだ所の真ん中に折り目ができ、折り目の手前の点からはがれていく
const film = (() => {
let froth: { x: number; y: number; t: number }[] = [], springT = 0, twitch = 0; // 泡、ばねのピンセットが次にゆれるまで、ゆれている度合い
let damp = 0; // 綿棒がふくんでいる液
const T = SHEET, Q = 2, PAD = 14; // Q: 絵の細かさ、PAD: まわりの余白
type Pin = { stay?: Pt; side: number; swayT: number; mx: number; my: number; f: Film; x: number; y: number; d: number; D: number; nx: number; ny: number; strain: number; tearT: number; sx: number; sy: number };
type Fold = { x: number; y: number; nx: number; ny: number; d: number; D: number };
type Line = { px: number; py: number; nx: number; ny: number; d: number; saw: number[][] };
let films: Film[] = [], pin: Pin | null = null, flop: Pin | null = null, drops: { x: number; y: number; t: number; hit?: number }[] = [], bits: { x: number; y: number; vx: number; vy: number; r: number; t: number; k: number }[] = [], rings: { x: number; y: number; t: number; r: number; wet?: number }[] = [], reds: { x: number; y: number; k: number }[] = [], told: Told = {}, cur: Sheet | null = null, onDone = () => {};
let S = 1, OX = 195, OY = 370, shake = 0, tense = 0, idle = 0, nextT = 0, fv = 0, pain = 0, clenchT = 9, tears = 0, scraps = 0, scrT = 0, tr = 0, moved = false, tip = { x: 130, y: 150, tx: 130, ty: 150, lx: 130, ly: 150, on: false, dt: 0 };
const canvas = (w: number, h: number) => { const c = document.createElement('canvas'); c.width = Math.max(1, Math.ceil(w)); c.height = Math.max(1, Math.ceil(h)); return c; };
const link = (f: Film) => { const m = new Map(f.cells.map(c => [Math.round(c.x / T.step * 2) + ',' + Math.round(c.y / T.step * 2), c])); for (const c of f.cells) { c.near = []; for (const [i, j] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]]) { const q = m.get(Math.round(c.x / T.step * 2) + i * 2 + ',' + (Math.round(c.y / T.step * 2) + j * 2)); if (q) c.near.push(q); } } };
const loosen = (f: Film, c: Cell) => { // 端を浮かせる
  for (const q of f.cells) if (Math.hypot(q.x - c.x, q.y - c.y) < T.loose) q.hp = 0;
  let nx = 0, ny = 0; for (const q of f.cells) { const d = Math.hypot(q.x - c.x, q.y - c.y); if (d > 1 && d < 70) { nx += (q.x - c.x) / d; ny += (q.y - c.y) / d; } } const m = Math.hypot(nx, ny) || 1; f.ends.push({ x: c.x - nx / m * 4, y: c.y - ny / m * 4, nx: nx / m, ny: ny / m, cell: c, t: Math.random() * 9 });
};
const make = ({ at: [x, y], size: [rx, ry], ends, dots, seams }: FilmSpec, seed: number): Film => {
  const r = rnd(seed), wave = Array.from({ length: 5 }, (_, k) => [r() * TAU, (r() * .5 + .5) * [.05, .1, .07, .045, .03][k]]), turn = r() * TAU, long = lerp(.86, 1.12, r()), way = r() * TAU;
  const edge = (a: number) => 1 + wave.reduce((s, [p, m], k) => s + Math.sin(a * (k + 1) + p) * m, 0), R = 1.32, w = rx * long * R + PAD, h = ry / long * R + PAD;
  const rim = Array.from({ length: 72 }, (_, i) => { const a = i / 72 * TAU, e = edge(a + turn) * (1 + (r() - .5) * .035); return { x: Math.cos(a) * rx * long * e, y: Math.sin(a) * ry / long * e }; });
  const inside = (px: number, py: number) => { let c = false; for (let i = 0, j = rim.length - 1; i < rim.length; j = i++) if (rim[i].y > py !== rim[j].y > py && px < (rim[j].x - rim[i].x) * (py - rim[i].y) / (rim[j].y - rim[i].y) + rim[i].x) c = !c; return c; };
  const f: Film = { x, y, w, h, cells: [], ends: [], dots: [], seams: [], way: [Math.cos(way), Math.sin(way)], rim, full: 0, front: canvas(w * 2 * Q, h * 2 * Q), back: canvas(w * 2 * Q, h * 2 * Q) };
  for (let k = 0; k < seams; k++) f.seams.push({ o: (k - (seams - 1) / 2) * Math.min(rx, ry) * .72 + (r() - .5) * 14, p: r() * TAU });
  for (let py = -h; py < h; py += T.step) for (let px = -w; px < w; px += T.step) if (inside(px, py)) f.cells.push({ x: px, y: py, hp: 1, skin: 1, dot: false, seam: f.seams.some(s => Math.abs(seamAt(f, s, px, py)) < T.step * .8), wet: 0, tick: r(), near: [] });
  link(f); f.full = f.cells.length;
  for (let k = 0, n = 0; k < dots && n < 900; n++) { const c = f.cells[r() * f.cells.length | 0]; if (c.near.length < 8 || c.seam || f.dots.some(d => Math.hypot(d.x - c.x, d.y - c.y) < 46)) continue; k++; f.dots.push({ x: c.x, y: c.y, r: 7 + r() * 4, k: r() }); for (const q of f.cells) if (Math.hypot(q.x - c.x, q.y - c.y) < 11) q.dot = true; }
  paint(f, r); const a0 = seams ? way + (r() < .5 ? Math.PI : 0) : r() * TAU; // すじがあるものは、浮いた端の1つが、すじの先にある
  for (let k = 0; k < ends; k++) { const a = a0 + (seams ? k * TAU / 4 * (r() < .5 ? -1 : 1) : k / ends * TAU) + (r() - .5) * (seams ? .3 : .8), c = f.cells.filter(c => c.near.length < 8).sort((p, q) => Math.cos(a) * q.x + Math.sin(a) * q.y - Math.cos(a) * p.x - Math.sin(a) * p.y)[0]; loosen(f, c); }
  return f;
};
const seamAt = (f: Film, s: { o: number; p: number }, x: number, y: number) => -f.way[1] * x + f.way[0] * y - s.o - Math.sin((f.way[0] * x + f.way[1] * y) / 34 + s.p) * 5; // すじからの、横のずれ
const paint = (f: Film, r: Rand) => { // 乾いた蜜のような、割れやすい薄片。表は飴色、裏は白っぽい
  for (const [c, back] of [[f.front, 0], [f.back, 1]] as [HTMLCanvasElement, number][]) {
    const p = c.getContext('2d')!; p.setTransform(Q, 0, 0, Q, f.w * Q, f.h * Q); const path = (k: number) => { p.beginPath(); f.rim.forEach((q, i) => p[i ? 'lineTo' : 'moveTo'](q.x * k, q.y * k)); p.closePath(); };
    path(1); p.save(); p.clip(); const l = p.createLinearGradient(-f.w, -f.h, f.w, f.h); for (const [t, a] of (back ? [[0, '#fff3cf'], [1, '#f0d592']] : [[0, '#f3cd7c'], [.5, '#e6b355'], [1, '#d2953a']]) as [number, string][]) l.addColorStop(t, a); p.fillStyle = l; p.fillRect(-f.w, -f.h, f.w * 2, f.h * 2);
    for (let i = 0; i < 46; i++) { const x = (r() * 2 - 1) * f.w * .8, y = (r() * 2 - 1) * f.h * .8, s = 9 + r() * 20, a = r() * TAU; p.beginPath(); for (let k = 0; k < 5; k++) { const b = a + k / 5 * TAU + r() * .5, q = s * (.6 + r() * .5); p[k ? 'lineTo' : 'moveTo'](x + Math.cos(b) * q, y + Math.sin(b) * q * .75); } p.closePath(); p.globalAlpha = back ? .22 : .3; p.fillStyle = back ? (r() < .5 ? '#fffbe9' : '#e3c176') : r() < .55 ? '#fbe2a0' : '#c5832b'; p.fill(); }
    p.globalAlpha = 1; p.lineCap = 'round'; for (const s of f.seams) for (const [w, col, o] of [[7, back ? 'rgba(255,252,236,.7)' : 'rgba(255,240,196,.75)', 0], [1.8, back ? 'rgba(196,150,72,.6)' : 'rgba(160,98,30,.75)', 2.4]] as [number, string, number][]) { p.beginPath(); for (let t = -f.w - f.h; t <= f.w + f.h; t += 8) { const n = s.o + o + Math.sin(t / 34 + s.p) * 5, x = f.way[0] * t - f.way[1] * n, y = f.way[1] * t + f.way[0] * n; p.lineTo(x, y); } p.lineWidth = w; p.strokeStyle = col; p.stroke(); } // すじ。薄くて、向こうが透ける
    if (!back) for (const d of f.dots) { p.beginPath(); p.ellipse(d.x, d.y + 1.5, d.r * 1.12, d.r, d.k, 0, TAU); p.fillStyle = '#8f4f14'; p.fill(); p.beginPath(); p.ellipse(d.x, d.y, d.r, d.r * .88, d.k, 0, TAU); p.fillStyle = '#b86a1c'; p.fill(); p.beginPath(); p.ellipse(d.x - d.r * .3, d.y - d.r * .32, d.r * .34, d.r * .2, -.5, 0, TAU); p.fillStyle = 'rgba(255,232,180,.9)'; p.fill(); }
    p.restore(); path(1); p.lineJoin = 'round'; p.lineWidth = 2.4; p.strokeStyle = back ? '#d7b061' : '#b5792a'; p.stroke(); if (!back) { p.save(); path(1); p.clip(); path(.985); p.lineWidth = 3; p.strokeStyle = 'rgba(255,240,196,.6)'; p.stroke(); p.restore(); }
  }
};
const cover = () => { films.forEach((f, i) => { for (const c of f.cells) c.under = films.slice(i + 1).some(o => o.cells.some(q => Math.abs(q.x + o.x - c.x - f.x) < T.step * .8 && Math.abs(q.y + o.y - c.y - f.y) < T.step * .8)); }); };

const open = (i: Sheet, done: () => void) => { // 途中で上からに戻ったものは、続きから
  cur = i; onDone = done; i.films ??= i.spec.map((d, k) => make(d, i.seed + k * 101)); i.most ??= i.films.map(f => f.full); films = i.films; told = {}; pin = flop = null; damp = 0; froth = []; springT = twitch = 0; drops = []; bits = []; rings = []; reds = []; shake = tense = nextT = fv = pain = scrT = 0; clenchT = 9; tip.on = moved = false; tip.x = tip.tx = 130; tip.y = tip.ty = 150; idle = 9; cover();
  say(films.length > 1 ? `${films.length}枚が重なっている` : films.some(f => f.seams.length) ? '薄いすじが入っている' : 'ふちを浮かせてから、つまんではがす', 4);
};
const crumb = (x: number, y: number, n: number, pow: number) => { for (let i = 0; i < n && bits.length < 90; i++) { const a = Math.random() * TAU, v = pow * (.3 + Math.random()); bits.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - pow * .3, r: 1.2 + Math.random() * 2.6, t: 0, k: Math.random() }); } };
const sx = (x: number) => OX + x * S, sy = (y: number) => OY + y * S, stop = () => { if (finger) finger.dead = true; tip.on = false; };
const grab = () => { // 浮いた端のうち、いちばん近いものをつまむ
  let best: { f: Film; c: Cell } | null = null, bd: number = T.grab; for (let i = films.length - 1; i >= 0; i--) { const f = films[i]; for (const c of f.cells) if (c.hp <= 0 && !c.under && (c.near.length < 8 || c.near.some(q => q.hp > 0))) { const d = Math.hypot(c.x + f.x - tip.x, c.y + f.y - tip.y) + (c.near.length < 8 ? 0 : 14); if (d < bd) { bd = d; best = { f, c }; } } if (best) break; }
  if (best) { const { f, c } = best; pin = { side: 0, swayT: 9, mx: tip.x, my: tip.y, f, x: c.x, y: c.y, d: 0, D: 0, nx: 0, ny: 0, strain: 0, tearT: 0, sx: tip.x - f.x - c.x, sy: tip.y - f.y - c.y }; flop = null; snd.pinch(); buzz(8); return; }
  const on = films.some(f => f.cells.some(c => Math.hypot(c.x + f.x - tip.x, c.y + f.y - tip.y) < 12)); snd.miss(); if (on) say('ここは貼りついている。浮いた端をつまむか、耳かきでふちを浮かせる', 2.8); stop();
};
const loose = (f: Film) => !f.cells.some(c => c.hp > 0), ready = () => { if (!told.ready) { told.ready = 1; snd.found(); say(kit().includes(3) ? 'ぜんぶ浮いた。つまんで一気にはがす' : 'ぜんぶ浮いた。耳かきですくい取る', 3.4); } };
const scoop = () => { for (let i = films.length - 1; i >= 0; i--) { const f = films[i]; if (!f.cells.some(c => !c.under && Math.hypot(c.x + f.x - tip.x, c.y + f.y - tip.y) < T.rake)) continue; if (loose(f) && !f.cells.some(c => c.under)) { off(f); stop(); return true; } break; } return false; }; // ぜんぶ浮いた膜は、耳かきでもそのまま取れる
const rock = (p: Pin, wild: boolean) => { // つまんだまま左右に小さくゆすると、折り目のそばがほぐれる。大きくゆすると伸びる
  const f = p.f; if (wild) { p.tearT += .12; return; } let n = 0; p.tearT = Math.max(0, p.tearT - .1); for (const c of f.cells) if (c.hp > 0) { const dx = c.x - p.x, dy = c.y - p.y, a = dx * p.nx + dy * p.ny - p.d, u = -dx * p.ny + dy * p.nx; if (a > 34 || Math.abs(u) > T.reach || !c.near.some(q => q.hp < .6)) continue; n++; c.hp -= T.rock * (c.under ? T.under : 1); if (c.hp <= 0 && Math.random() < .2) crumb(c.x + f.x, c.y + f.y, 1, 40); }
  if (n) { snd.kari(.7); buzz(6); if (!told.rock) { told.rock = 1; say('ゆすった所がほぐれていく', 2.4); } }
};
const drop = () => { if (pin && !pin.stay) { flop = { ...pin }; pin = null; } };
const take = (cells: Cell[], img: HTMLCanvasElement, x: number, y: number, whole: boolean) => { let a = 1e9, b = -1e9, c = 1e9, d = -1e9; for (const q of cells) { a = Math.min(a, q.x); b = Math.max(b, q.x); c = Math.min(c, q.y); d = Math.max(d, q.y); } const w = b - a + T.step, h = d - c + T.step; toTray({ kind: 'film', img, mm2: cells.length * T.step * T.step * T.mm * T.mm, w, h, ox: (a + b) / 2, oy: (c + d) / 2, r: Math.max(w, h) / 2, whole }, sx(x), sy(y)); };
const cutOut = (f: Film, src: HTMLCanvasElement, side: number, line: Line) => { // 折り目のこちら側（side<0）か向こう側だけを残した絵。切り口はぎざぎざ
  const c = canvas(src.width, src.height), p = c.getContext('2d')!; p.drawImage(src, 0, 0); p.setTransform(Q, 0, 0, Q, f.w * Q, f.h * Q); p.globalCompositeOperation = 'destination-out'; p.beginPath(); const { px, py, nx, ny, d, saw } = line, M = 700, at = (s: number, u: number): [number, number] => [px + nx * s - ny * u, py + ny * s + nx * u]; saw.forEach(([u, o], i) => p[i ? 'lineTo' : 'moveTo'](...at(d + o, u))); p.lineTo(...at(side < 0 ? M : -M, saw.at(-1)![0])); p.lineTo(...at(side < 0 ? M : -M, saw[0][0])); p.closePath(); p.fill(); return c;
};
const parts = (cells: Cell[]) => { const left = new Set(cells), out: Cell[][] = []; while (left.size) { const q = [left.values().next().value!], a: Cell[] = []; left.delete(q[0]); while (q.length) { const c = q.pop()!; a.push(c); for (const n of c.near) if (left.delete(n)) q.push(n); } out.push(a); } return out; };
const divide = (f: Film, rest: Cell[], front: HTMLCanvasElement, back: HTMLCanvasElement, fresh: (c: Cell) => boolean) => { // 残りを、つながっているものごとに分ける。どれにも浮いた端が1つはある。fresh: 新しい切り口のそば
  const at = films.indexOf(f), next: Film[] = [], rub = (p: CanvasRenderingContext2D, how: GlobalCompositeOperation, cells: Cell[], q: number) => { p.setTransform(Q, 0, 0, Q, f.w * Q, f.h * Q); p.globalCompositeOperation = how; p.beginPath(); for (const c of cells) p.rect(c.x - T.step * q, c.y - T.step * q, T.step * q * 2, T.step * q * 2); p.fill(); p.setTransform(1, 0, 0, 1, 0, 0); inked(p.canvas); }; f.cells = rest; link(f);
  const ps = parts(rest); for (const cells of ps) {
    if (cells.length <= T.crumbs) { scraps += cells.length; crumb(f.x + cells[0].x, f.y + cells[0].y, 5, 60); for (const k of [front, back]) rub(k.getContext('2d')!, 'destination-out', cells, .8); continue; }
    const n: Film = { ...f, cells, ends: f.ends.filter(e => cells.includes(e.cell)), front, back, rim: [] }; if (ps.length > 1) for (const k of ['front', 'back'] as const) { const c = canvas(front.width, front.height), q = c.getContext('2d')!; rub(q, 'source-over', cells, .56); q.globalCompositeOperation = 'source-in'; q.drawImage(n[k], 0, 0); n[k] = c; }
    link(n); if (!n.ends.some(e => e.cell.hp <= 0)) { const near = cells.filter(c => c.near.length < 8 && !c.under), edge = near.filter(fresh), pool = edge.length ? edge : near.length ? near : cells; loosen(n, pool[Math.random() * pool.length | 0]); } next.push(n);
  }
  films.splice(at, 1, ...next); cover(); if (pin?.stay && pin.f === f) pin = null; // 吸盤が引いていた膜が分かれたら、外れる
};
const tear = () => { // 折り目で破れる。めくれた分は取れて、残りに新しい端ができる
  const { f, x, y, nx, ny, d } = pin!, saw: number[][] = []; for (let u = -420; u <= 420; u += 9 + Math.random() * 9) saw.push([u, (Math.random() - .5) * 9]); const line = { px: x, py: y, nx, ny, d, saw }, s = (c: Cell) => (c.x - x) * nx + (c.y - y) * ny;
  const gone = f.cells.filter(c => s(c) < d), rest = f.cells.filter(c => s(c) >= d); tears++; snd.rip(); buzz([20, 20, 40]); shake = 9; crumb(tip.x, tip.y, 6, 90); crumb(f.x + x + nx * d, f.y + y + ny * d, 12, 130);
  if (gone.length > T.crumbs) take(gone, cutOut(f, f.front, -1, line), tip.x, tip.y, false); else scraps += gone.length;
  divide(f, rest, cutOut(f, f.front, 1, line), cutOut(f, f.back, 1, line), c => s(c) < d + 14); pin = null; stop(); say('破れた。残った端をさがす', 3);
};
const off = (f: Film) => { // ぜんぶはがれた
  const whole = f.cells.length === f.full, held = pin?.f === f, stay = held && !!pin!.stay, at = held ? pin!.stay ?? tip : null; take(f.cells, f.front, at ? at.x : f.x + f.cells[0].x, at ? at.y : f.y + f.cells[0].y, whole); rings.push({ x: f.x, y: f.y, t: 0, r: 130 }); snd.lifted(whole); buzz(whole ? [16, 30, 40] : 14); crumb(f.x, f.y, 6, 70); films.splice(films.indexOf(f), 1); cover(); if (held) { pin = null; if (!stay) stop(); }
};
const scrape = (dt: number) => { // 耳かき。やさしくこすると、ふちから少しずつ浮く。浮いた所は戻らない。雑だと、すり減って穴があく
  const rude = smooth(...ABOVE.rough as [number, number], fv), eff = smooth(...ABOVE.gentle as [number, number], fv) * lerp(1, .2, rude); let hit = false, up = false, dot = false;
  for (let k = films.length - 1; k >= 0 && !hit; k--) { const f = films[k], was = loose(f); for (const c of f.cells) if (Math.hypot(c.x + f.x - tip.x, c.y + f.y - tip.y) < T.rake && !c.under && !(pin?.f === f && (c.x - pin.x) * pin.nx + (c.y - pin.y) * pin.ny < pin.d)) { hit = true; const wet = c.wet > .35; if (c.hp > 0 && (c.near.length < 8 || c.near.some(q => q.hp <= 0))) { c.pull = dt * eff * T.lift * (c.dot && !wet ? T.liftDot : wet ? T.liftWet : 1); if (c.dot && !wet) dot = true; else up = true; } c.skin -= dt * (eff * (c.seam && !wet ? T.wearSeam : c.hp <= 0 ? T.wear : up || dot ? 0 : T.wearMid) + rude * T.scrape); }
    for (const c of f.cells) if (c.pull) { c.hp -= c.pull; c.pull = 0; if (c.hp <= 0 && c.tick < .3) { snd.peri(.15); crumb(c.x + f.x, c.y + f.y, 1, 40); } } if (hit && !was && loose(f)) ready(); }
  if (hit && eff > .5 && hintT <= 0) { if (dot && !up && !told.rake) { told.rake = 1; say('ねばる粒は、こすっても浮かない', 2.8); } else if (!dot && !up && !told.mid && films.some(f => !loose(f))) { told.mid = 1; say('まん中は浮かない。ふちからこする', 2.8); } }
  tr += fv * dt; if (hit && tr > 20) { tr = 0; if (eff > .6) { snd.kari(1.2); crumb(tip.x, tip.y, 1, 50); } else if (rude > .3) snd.zari(); } snd.loop('scrape', hit ? .3 * eff : 0, 2700);
  const quick = clamp((fv - ABOVE.painFrom) / 400, 0, 1.6); if (quick > 0) { pain += dt * quick * ABOVE.pain; if (pain >= 1) { pain = fv = 0; clenchT = 0; winces++; shake = 12; snd.flinch(); buzz([30, 20, 30]); reds.push({ x: tip.x, y: tip.y, k: 1 }); say('ビクッとした。やさしくこする', 2.4); } } else pain = Math.max(0, pain - dt * .8);
  if ((scrT -= dt) > 0) return; scrT = .12; for (const f of [...films]) { const gone = f.cells.filter(c => c.skin <= 0); if (!gone.length) continue; scraps += gone.length; for (const k of [f.front, f.back]) { const p = k.getContext('2d')!; p.setTransform(Q, 0, 0, Q, f.w * Q, f.h * Q); p.globalCompositeOperation = 'destination-out'; for (const c of gone) { p.beginPath(); p.arc(c.x, c.y, T.step * .78, 0, TAU); p.fill(); } p.globalCompositeOperation = 'source-over'; inked(k); } snd.poro(); divide(f, f.cells.filter(c => c.skin > 0), f.front, f.back, c => gone.some(q => Math.hypot(q.x - c.x, q.y - c.y) < 16)); }
};
const sweep = (all: boolean) => { while (scraps >= T.scrap || all && scraps > 0) { scraps = Math.max(0, scraps - T.scrap); toTray(above.chip(T.dust), sx(tip.x), sy(tip.y)); } }; // こすり落とした粉は、少しだけ取れたことになる

const step = (dt: number) => {
  idle = tip.on ? 0 : idle + dt; if (idle > .7) { tip.tx = 130; tip.ty = 150; } clenchT += dt; for (const r of reds) r.k -= dt * .4; reds = reds.filter(r => r.k > 0); // 手を離しているあいだは、道具をよけておく
  const raw = tip.on ? Math.hypot(tip.tx - tip.lx, tip.ty - tip.ly) / dt : 0; tip.lx = tip.tx; tip.ly = tip.ty; fv += (Math.min(raw, 2400) - fv) * Math.min(1, dt * 9); if (tip.on && tool === 1 && has('motor')) fv = Math.max(fv, GEAR.motor); tip.x += (tip.tx - tip.x) * Math.min(1, dt * 40); tip.y += (tip.ty - tip.y) * Math.min(1, dt * 40);
  if (pin) {
    const p = pin, f = p.f, hx = p.stay?.x ?? tip.x, hy = p.stay?.y ?? tip.y, vx = hx - f.x - p.x - p.sx, vy = hy - f.y - p.y - p.sy, m = Math.hypot(vx, vy), k = Math.min(1, dt * 14 * smooth(4, 20, m)); // 折り返す向きは、指の向きに少し遅れて変わる
    if (m > 3) { if (!p.nx && !p.ny) { p.nx = vx / m; p.ny = vy / m; } const turn = k * (p.swayT < .5 ? .25 : 1); p.nx += (vx / m - p.nx) * turn; p.ny += (vy / m - p.ny) * turn; const q = Math.hypot(p.nx, p.ny) || 1; p.nx /= q; p.ny /= q; }
    p.mx += (tip.x - p.mx) * Math.min(1, dt * 5); p.my += (tip.y - p.my) * Math.min(1, dt * 5); p.swayT += dt; const lat = p.stay ? 0 : -(tip.x - p.mx) * p.ny + (tip.y - p.my) * p.nx; if (Math.abs(lat) > T.sway && Math.sign(lat) !== p.side) { if (p.side && p.swayT > .05 && p.swayT < .7) rock(p, Math.abs(lat) > T.swayMax || fv > 900); p.side = Math.sign(lat); p.swayT = 0; }
    if (has('spring') && tool === 3 && !p.stay) { if (fv < GEAR.rest && p.D > 6 && p.tearT < .2) { springT += dt; if (springT > GEAR.twitch) { springT = 0; twitch = 1; rock(p, false); } } else springT = 0; }
    const D = Math.max(0, (vx * p.nx + vy * p.ny) / 2), s = (c: Cell) => (c.x - p.x) * p.nx + (c.y - p.y) * p.ny; let block = 1e9; for (const c of f.cells) if (c.hp > 0) block = Math.min(block, s(c)); const to = clamp(block - 5, 0, D);
    p.d += (to - p.d) * Math.min(1, dt * 26); if (p.d > block - 4) p.d = Math.max(0, block - 4); p.D = D; p.strain = Math.min(Math.max(0, D - to), p.stay ? T.limit * GEAR.filmPull : 1e9);
    let wet = 0, n = 0, ix = 0, iy = 0; for (const c of f.cells) if (c.hp > 0) { const q = Math.hypot(c.x - p.x, c.y - p.y) || 1; if (q < 80) { ix += (c.x - p.x) / q; iy += (c.y - p.y) / q; } } const inn = (ix * p.nx + iy * p.ny) / (Math.hypot(ix, iy) || 1), rate = T.peel * Math.min(p.strain, T.limit) * smooth(-.05, .3, ix || iy ? inn : 1) * dt; // 膜の外へ引いても、めくれない
    const along = smooth(.45, .85, Math.abs(p.nx * f.way[0] + p.ny * f.way[1])); let cross = 0; // すじに沿っているか、すじを横切っているか
    if (rate > 0) for (const c of f.cells) if (c.hp > 0 && s(c) < p.d + 15) { let free = 0; for (const q of c.near) if (q.hp <= 0) free++; if (!free) continue; n++; wet += c.wet; const bad = c.seam && c.wet < .35 ? 1 - along : 0; cross = Math.max(cross, bad); c.pull = rate * (.7 + free * .12) * (c.under ? T.under : c.dot && c.wet < .35 ? T.dot : 1) * lerp(1, T.seam, bad);
      if (hintT > 0 && p.strain < 9) continue; if (c.under && !told.under && p.strain > 9) { told.under = 1; say('上に、別の膜がのっている', 3); } else if (bad > .5 && !told.seam && p.strain > 6) { told.seam = 1; say('すじを横切ると、裂けやすい', 3); } else if (c.dot && c.wet < .35 && p.strain > T.limit * .5 && !told.dot) { told.dot = 1; say('ねばる粒でつっぱっている', 3); } }
    for (const c of f.cells) if (c.pull) { c.hp -= c.pull; c.pull = 0; if (c.hp <= 0) { if (c.dot) { snd.dot(); buzz(10); } else if (c.tick < .4) snd.peri(clamp(p.strain / T.limit, 0, 1)); if (Math.random() < .1) crumb(c.x + f.x, c.y + f.y, 1, 40); } }
    const lim = T.limit * lerp(1, T.wetLimit, n ? clamp(wet / n * 2, 0, 1) : 0) * lerp(1, T.seamLimit, cross), was = tense; tense = Math.min(p.strain / lim, p.stay ? T.warn : 1e9); if (tense > T.warn && Math.random() < dt * lerp(8, 26, tense)) { snd.strain(clamp(tense, 0, 1)); buzz(5); } if (tense > T.warn && was <= T.warn && !told.warn) { told.warn = 1; say('つっぱってきた', 2.4); }
    const old = p.tearT / T.stretch; p.tearT = tense > 1 ? p.tearT + dt * clamp(.4 + (tense - 1) * .8, .4, 2) : Math.max(0, p.tearT - dt * T.stretch / T.relax); const give = p.tearT / T.stretch; // 白く伸びて、ミシミシ鳴って、ちぎれる。途中で力を抜けば戻る
    if (give > .05 && old <= .05 && !told.give) { told.give = 1; say('白く伸びてきた。力を抜けば戻る', 3); } if (give > T.creak) { if (old <= T.creak && !told.creak) { told.creak = 1; say('ミシミシいっている。いまゆるめれば、ちぎれない', 3); } if (Math.random() < dt * lerp(10, 34, give)) { snd.strain(clamp(give * 1.2, 0, 1)); buzz(8); shake = Math.max(shake, give * 3); } }
    if (p.d < 7 ? p.tearT > .4 : p.tearT > T.stretch) { if (p.d < 7) { snd.slip(); drop(); stop(); say('すべった。はがれていない側へ折り返す', 3); } else tear(); } else if (loose(f)) { if (p.D > T.pop) off(f); }
  } else tense = 0;
  for (const f of films) if (!loose(f)) { for (const c of f.cells) if (c.wet > .35 && c.hp > 0) { const to = c.dot ? T.steepDot : T.steepTo; if (c.hp > to) c.hp = Math.max(to, c.hp - dt * T.steep); } } // 液は、少し待つとしみて、ひとりでに浮いてくる
  if (flop && (flop.d -= dt * 260) <= 0) flop = null;
  if (tool === 1 && tip.on && clenchT > ABOVE.shut) scrape(dt); else snd.loop('scrape', 0);
  if (tool === 4 && tip.on) { // 綿棒: なでた所だけを、少ない液で広くぬらす。破れない
    let need = 0; for (const f of films) for (const c of f.cells) if (!c.under && c.wet < .8 && Math.hypot(c.x + f.x - tip.x, c.y + f.y - tip.y) < SWAB.film) { if (damp <= 0) { need++; continue; } const v = Math.min(damp, dt * SWAB.soak); c.wet += v; damp -= v; }
    if (need) { if (tank > 0) { sip(); damp = SWAB.spread; snd.drop(); } else if (hintT <= 0) say('液を使い切った。あとは、ほかの道具で浮かせる', 3); }
  }
  if (tool === 0 && tip.on && tank > 0) { tip.dt -= dt; if (tip.dt <= 0) { tip.dt = .28; sip(); drops.push({ x: tip.x, y: tip.y + 6, t: 0 }); } } else if (tool === 0 && tip.on && hintT <= 0) say('液を使い切った。あとは、ほかの道具で浮かせる', 3);
  for (const d of drops) if ((d.t += dt) > .16 && !d.hit) { d.hit = 1; snd.drop(); rings.push({ x: d.x, y: d.y + 14, t: 0, r: 26, wet: 1 }); for (const f of films) for (const c of f.cells) { const q = Math.hypot(c.x + f.x - d.x, c.y + f.y - d.y - 14); if (q < T.drop) c.wet = Math.min(1, c.wet + T.soak * (1.2 - q / T.drop)); } if (has('foam')) froth.push({ x: d.x, y: d.y + 14, t: 0 }); }
  for (const q of froth) { q.t += dt; const r = T.drop + q.t * GEAR.frothGrow; for (const f of films) for (const c of f.cells) if (!c.under && Math.hypot(c.x + f.x - q.x, c.y + f.y - q.y) < r) c.wet = Math.min(1, c.wet + dt * GEAR.frothFilm); if (Math.random() < dt * 9) snd.fizz(); } froth = froth.filter(q => q.t < GEAR.bubble); twitch *= Math.exp(-dt * 9);
  drops = drops.filter(d => !d.hit); for (const b of bits) { b.t += dt; b.vy += 420 * dt; b.x += b.vx * dt; b.y += b.vy * dt; } bits = bits.filter(b => b.t < 1.4); for (const r of rings) r.t += dt * 2; rings = rings.filter(r => r.t < 1); shake *= Math.exp(-dt * 9);
  sweep(!films.length); if (!films.length && (nextT += dt) > .45) { nextT = -1e9; onDone(); }
};

// 正面から見た穴の壁。明かりの丸い光と、奥と手前の暗がりだけ
let wall: { c: HTMLCanvasElement; W: number; H: number; look: Look } | null = null; const drawWall = () => {
  if (!wall || wall.W !== W || wall.H !== H || wall.look !== LEVELS[level - 1].look) { const c = canvas(W, H), p = c.getContext('2d')!; wall = { c, W, H, look: LEVELS[level - 1].look }; p.fillStyle = deepTint('#f2bda1'); p.fillRect(0, 0, W, H); for (const [x, y, rx, ry, a] of [[-.1, .3, .5, .16, '#f8cdb2'], [.95, .62, .6, .2, '#eab092'], [.3, .9, .7, .14, '#e6a98c']] as [number, number, number, number, string][]) { p.beginPath(); p.ellipse(x * W, y * H, rx * W, ry * H, -.12, 0, TAU); p.fillStyle = deepTint(a); p.globalAlpha = .55; p.fill(); } p.globalAlpha = 1; const R = Math.hypot(W, H) * .56, v = p.createRadialGradient(OX, OY, R * .22, OX, OY, R); v.addColorStop(0, 'rgba(255,236,210,.45)'); v.addColorStop(.4, 'rgba(240,186,158,0)'); v.addColorStop(.74, 'rgba(120,72,70,.5)'); v.addColorStop(1, 'rgba(66,45,51,.95)'); p.fillStyle = v; p.fillRect(0, 0, W, H); }
  g.drawImage(wall.c, 0, 0, W, H);
};
const tmps = new Map<string, HTMLCanvasElement>(), half = (x: number, y: number, nx: number, ny: number, d: number, side: number) => { const M = 900, p = (s: number, u: number): [number, number] => [x + nx * s - ny * u, y + ny * s + nx * u]; g.beginPath(); g.moveTo(...p(d, -M)); g.lineTo(...p(d, M)); g.lineTo(...p(side * M, M)); g.lineTo(...p(side * M, -M)); g.closePath(); };
const flap = (f: Film, { x, y, nx, ny, d, D }: Fold) => { // 折り返した所。裏が見えて、折り目に沿って丸く光る
  if (d < .5) return; let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; for (const c of f.cells) if ((c.x - x) * nx + (c.y - y) * ny < d + 16) { x0 = Math.min(x0, c.x); y0 = Math.min(y0, c.y); x1 = Math.max(x1, c.x); y1 = Math.max(y1, c.y); } if (x0 > x1) return; // めくれた所だけを切り出して描く
  const cw = f.back.width, ch = f.back.height, X = Math.max(0, Math.floor((x0 - 18 + f.w) * Q)), Y = Math.max(0, Math.floor((y0 - 18 + f.h) * Q)), w = Math.min(cw, Math.ceil((x1 + 18 + f.w) * Q)) - X, h = Math.min(ch, Math.ceil((y1 + 18 + f.h) * Q)) - Y, W2 = Math.ceil(w / 64) * 64, H2 = Math.ceil(h / 64) * 64, size = W2 + ',' + H2; let tmp = tmps.get(size); if (!tmp) { if (tmps.size > 12) tmps.clear(); tmp = canvas(W2, H2); tmps.set(size, tmp); }
  const p = tmp.getContext('2d')!, base = () => { p.setTransform(Q, 0, 0, Q, f.w * Q - X, f.h * Q - Y); }; p.setTransform(1, 0, 0, 1, 0, 0); p.globalCompositeOperation = 'copy'; p.drawImage(f.back, -X, -Y); p.globalCompositeOperation = 'source-atop'; base();
  const l = p.createLinearGradient(x + nx * d, y + ny * d, x + nx * (d - 34), y + ny * (d - 34)); l.addColorStop(0, 'rgba(150,92,30,.62)'); l.addColorStop(.22, 'rgba(255,250,226,.75)'); l.addColorStop(.55, 'rgba(214,166,86,.28)'); l.addColorStop(1, 'rgba(214,166,86,0)'); p.fillStyle = l; p.fillRect(-f.w, -f.h, f.w * 2, f.h * 2);
  const k = clamp(2 * D / d, 1.7, 2.7), b = (d + x * nx + y * ny) * k; g.save(); g.shadowColor = 'rgba(70,34,30,.42)'; g.shadowBlur = 14 * S * DPR; g.shadowOffsetX = 4 * S * DPR; g.shadowOffsetY = 9 * S * DPR; g.transform(1 - k * nx * nx, -k * nx * ny, -k * nx * ny, 1 - k * ny * ny, b * nx, b * ny);
  p.globalCompositeOperation = 'destination-out'; p.fillStyle = '#000'; p.beginPath(); const M = 900, q = (s: number, u: number): [number, number] => [x + nx * s - ny * u, y + ny * s + nx * u]; p.moveTo(...q(d, -M)); p.lineTo(...q(d, M)); p.lineTo(...q(M, M)); p.lineTo(...q(M, -M)); p.closePath(); p.fill(); p.globalCompositeOperation = 'source-over';
  const u = f.w * 2 / cw, v = f.h * 2 / ch; g.drawImage(tmp, 0, 0, w, h, X * u - f.w, Y * v - f.h, w * u, h * v); g.restore();
};
const shaded = new WeakMap<HTMLCanvasElement, { c: HTMLCanvasElement; key: string }>(), drawFront = (f: Film) => { // 膜と、壁に落ちる影。ぼかしは重いので、影をつけた絵を作っておき、膜が変わるまで使い回す
  const put = (p: CanvasRenderingContext2D) => { p.shadowColor = 'rgba(96,48,36,.5)'; p.shadowBlur = 5 * S * DPR; p.shadowOffsetX = 1.5 * S * DPR; p.shadowOffsetY = 3.5 * S * DPR; p.drawImage(f.front, -f.w, -f.h, f.w * 2, f.h * 2); };
  if (g !== screen || !calm && shake > .002) { g.save(); put(g); g.restore(); return; }
  const at = g.getTransform(), k = S * DPR, x = at.e, y = at.f, m = Math.ceil(20 * k), X = Math.floor(x - f.w * k) - m, Y = Math.floor(y - f.h * k) - m, key = [k, x, y, inkOf.get(f.front) ?? 0].join(); let q = shaded.get(f.front);
  if (q?.key !== key) { const c = q?.c ?? document.createElement('canvas'), p = c.getContext('2d')!; c.width = Math.ceil(f.w * 2 * k) + m * 2; c.height = Math.ceil(f.h * 2 * k) + m * 2; p.setTransform(k, 0, 0, k, x - X, y - Y); put(p); q = { c, key }; shaded.set(f.front, q); }
  g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.drawImage(q.c, X, Y); g.restore();
};
const drawFilm = (f: Film) => {
  g.save(); g.translate(f.x, f.y); const p = pin?.f === f ? pin : flop?.f === f ? flop : null, folds: Fold[] = p ? (p.d > .5 ? [p] : []) : f.ends.filter(e => e.cell.hp <= 0 && e.cell.skin > 0 && !e.cell.under).map(e => { const near = clamp(1 - Math.hypot(e.x + f.x - tip.x, e.y + f.y - tip.y) / 90, 0, 1), d = 11 + Math.sin(clock * 2.2 + e.t) * (calm ? 0 : 1.2) + near * 3; return { ...e, d, D: d * .95 }; });
  g.save(); for (const e of folds) { half(e.x, e.y, e.nx, e.ny, e.d, 1); g.clip(); } drawFront(f);
  g.save(); if (f.rim.length) { g.beginPath(); f.rim.forEach((q, i) => g[i ? 'lineTo' : 'moveTo'](q.x, q.y)); g.closePath(); g.clip(); } for (const [lo, hi, al] of [[-1e9, 0, .46], [0, .35, .3], [.35, .7, .2], [.7, .97, .1]]) { g.beginPath(); for (const c of f.cells) if (c.hp > lo && c.hp <= hi && !(p && (c.x - p.x) * p.nx + (c.y - p.y) * p.ny < p.d)) { const q = T.step * (c.near.length < 8 ? .62 : .74); g.moveTo(c.x + q, c.y); g.arc(c.x, c.y, q, 0, TAU); } g.fillStyle = `rgba(255,250,226,${al})`; g.fill(); } g.restore(); // 浮いた所は、白っぽく透ける
  if (carry('light')) { g.beginPath(); for (const c of f.cells) { const edge = c.near.length < 4 || c.near.some(q => q.hp <= 0); if (c.hp <= 0 || !edge && (Math.round(c.x / T.step) % 3 || Math.round(c.y / T.step) % 3)) continue; const r = edge ? 1 + 1.6 * c.hp : 1.8; g.moveTo(c.x + r, c.y); g.arc(c.x, c.y, r, 0, TAU); } g.fillStyle = 'rgba(255,248,222,.8)'; g.fill(); } // 耳のライト: まだ貼りついている所が、点で透ける
  for (const c of f.cells) if (c.wet > .15 && c.hp > 0) { g.beginPath(); g.arc(c.x, c.y, T.step * .78, 0, TAU); g.fillStyle = `rgba(196,112,24,${c.wet * .3})`; g.fill(); }
  if (p && (tense > T.warn || pin && pin.tearT > 0)) { const give = pin ? pin.tearT / T.stretch : 0, k = Math.max(clamp((tense - T.warn) / (1 - T.warn), 0, 1) * .55, give > 0 ? .55 + give * .45 : 0), wide = 24 + give * 26; for (const c of f.cells) { const s = (c.x - p.x) * p.nx + (c.y - p.y) * p.ny - p.d; if (s > -3 && s < wide) { g.beginPath(); g.arc(c.x, c.y, T.step * .72, 0, TAU); g.fillStyle = `rgba(255,253,238,${k * .9 * (1 - Math.max(0, s) / wide)})`; g.fill(); } }
    if (give > T.creak) for (let i = 0; i < 9; i++) { const u = (i - 4) * 17 + Math.sin(i * 7.3) * 6, len = (give - T.creak) / (1 - T.creak) * (13 + Math.sin(i * 3.1) * 7), at = (a: number, q: number): [number, number] => [p.x + p.nx * (p.d + a) - p.ny * q, p.y + p.ny * (p.d + a) + p.nx * q]; g.beginPath(); g.moveTo(...at(0, u)); g.lineTo(...at(len * .5, u + 4)); g.lineTo(...at(len, u - 2)); g.lineCap = 'round'; stroke(2.2, '#8a4c18'); } } // 細かいひび
  g.restore(); for (const e of folds) flap(f, e); g.restore();
};
const drawTool = (at: Pt = tip, kind = tool, held = !!pin, tight = tense, soaked = damp / SWAB.spread, shiver = twitch) => { const buzzing = !calm && kind === 1 && (at !== tip || tip.on) && has('motor'), x = at.x + (buzzing ? Math.sin(clock * 95) * 1.4 : calm ? 0 : Math.sin(clock * 70) * shiver * 4), y = at.y, ex = x + 150, ey = y + 520; g.lineCap = 'round'; g.lineJoin = 'round';
  if (kind === 3) { const gap = held ? 1.5 : 9, j = held && tight > T.warn && !calm ? (Math.random() - .5) * tight * 3 : 0; g.save(); g.translate(j, j * .6); for (const [d, c1] of [[1, '#8fc7c9'], [-1, '#cdeeea']] as [number, string][]) for (const [w, c] of [[13, '#3a6f78'], [8.5, c1]] as [number, string][]) { g.beginPath(); g.moveTo(x + d * gap * .5, y); g.quadraticCurveTo(x + 24 + d * (gap + 9), y + 90, x + 84 + d * 8, y + 270); g.lineTo(ex, ey); stroke(w, c); } g.restore(); }
  else if (kind === 1) { for (const [w, c] of [[14, '#8a5a2a'], [9.5, '#ecc680'], [3, '#fcebc6']] as [number, string][]) { g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + 22, y + 110, ex, ey); stroke(w, c); } g.beginPath(); g.ellipse(x, y, 13, 9.5, .3, 0, TAU); g.fillStyle = '#f5d596'; g.fill(); stroke(2.4, '#8a5a2a'); g.beginPath(); g.ellipse(x, y + 1, 8, 5, .3, 0, TAU); g.fillStyle = '#cf9f55'; g.fill(); }
  else if (kind === 4) { for (const [w, c] of [[10, '#6f9aa0'], [6.5, '#e8f6f4']] as [number, string][]) { g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + 22, y + 110, ex, ey); stroke(w, c); } g.beginPath(); g.ellipse(x, y, 13, 19, -.2, 0, TAU); g.fillStyle = mix('#fffdf8', '#a9dcec', clamp(soaked, 0, 1)); g.fill(); stroke(2.6, '#a9b9b8'); }
  else if (kind === 0) { for (const [w, c] of [[23, 'rgba(8,50,64,.5)'], [18, 'rgba(215,244,250,.8)'], ...(tank > 0 ? [[11, 'rgba(76,190,224,.9)']] : [])] as [number, string][]) { g.beginPath(); g.moveTo(x + 9, y + 26); g.quadraticCurveTo(x + 40, y + 130, ex, ey); stroke(w, c); } g.beginPath(); g.moveTo(x, y); g.lineTo(x + 10, y + 26); stroke(7, '#d6f3f8'); }
  else { for (const [w, c] of [[24, '#1c5a60'], [18, '#3fbdb6']] as [number, string][]) { g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + 24, y + 120, ex, ey); stroke(w, c); } g.beginPath(); g.arc(x, y, 14, 0, TAU); g.fillStyle = '#ff9468'; g.fill(); stroke(3, '#1c5a60'); }
};
const drawGuide = () => { if (moved || tip.on || tool !== 3 && tool !== 1) return; const f = films.at(-1), e = f?.ends.find(e => e.cell.hp <= 0 && !e.cell.under); if (!e) return; const t = calm ? .5 : (clock * .5) % 1, k = smooth(.15, .85, t) * 70, x = f!.x + e.x, y = f!.y + e.y, al = Math.sin(t * Math.PI); if (tool === 1) { const w = calm ? 0 : Math.sin(t * TAU * 3) * 20, q = 10 + t * 12; g.beginPath(); g.arc(x + e.nx * q - e.ny * w, y + e.ny * q + e.nx * w, 13, 0, TAU); g.fillStyle = `rgba(255,252,236,${al * .35})`; g.fill(); stroke(4, `rgba(255,252,236,${al})`); return; } g.lineCap = 'round'; g.beginPath(); g.moveTo(x, y); g.lineTo(x + e.nx * k, y + e.ny * k); stroke(5, `rgba(255,252,236,${al * .7})`); g.beginPath(); g.arc(x + e.nx * k, y + e.ny * k, 13, 0, TAU); g.fillStyle = `rgba(255,252,236,${al * .35})`; g.fill(); stroke(4, `rgba(255,252,236,${al})`); }; // つまんで折り返す動きを、最初だけ見せる
const drawBody = () => { // 膜と、その上に散るもの
  for (const r of reds) { const q = g.createRadialGradient(r.x, r.y, 4, r.x, r.y, 90); q.addColorStop(0, `rgba(255,96,100,${r.k * .6})`); q.addColorStop(1, 'rgba(255,112,112,0)'); g.fillStyle = q; g.fillRect(r.x - 90, r.y - 90, 180, 180); } for (const f of films) drawFilm(f);
  for (const q of froth) { const k = Math.min(1, q.t * 3) * clamp((GEAR.bubble - q.t) * 2, 0, 1), r = T.drop + q.t * GEAR.frothGrow; for (let j = 0; j < 22; j++) { const a = j * 2.4, u = r * Math.sqrt((j + .5) / 22); g.beginPath(); g.arc(q.x + Math.cos(a) * u, q.y + Math.sin(a) * u, (3 + j * 3 % 5) * k, 0, TAU); g.fillStyle = 'rgba(236,251,255,.7)'; g.fill(); stroke(1.1, 'rgba(120,190,212,.6)'); } }
  for (const r of rings) { g.beginPath(); g.arc(r.x, r.y, r.r * (1 - (1 - r.t) ** 3), 0, TAU); stroke((r.wet ? 3 : 9) * (1 - r.t), r.wet ? `rgba(150,232,255,${1 - r.t})` : `rgba(255,243,207,${(1 - r.t) * .8})`); } for (const b of bits) { g.globalAlpha = 1 - smooth(.9, 1.4, b.t); g.beginPath(); g.arc(b.x, b.y, b.r, 0, TAU); g.fillStyle = b.k > .5 ? '#f3d592' : '#d59b45'; g.fill(); } g.globalAlpha = 1; for (const d of drops) { g.beginPath(); g.arc(d.x, d.y + d.t * 80, 5, 0, TAU); g.fillStyle = '#8ee3fa'; g.fill(); }
};
const area = () => { if (pin || flop || froth.length || rings.length || bits.length || drops.length || reds.length || !films.length) return undefined; const a = [1e9, 1e9, -1e9, -1e9]; for (const f of films) { a[0] = Math.min(a[0], f.x - f.w - 60); a[1] = Math.min(a[1], f.y - f.h - 60); a[2] = Math.max(a[2], f.x + f.w + 60); a[3] = Math.max(a[3], f.y + f.h + 60); } return a; }; // 膜だけが動いているときに、塗り直す範囲
const draw = (quiet = false) => { if (!quiet) drawWall(); g.save(); const j = calm ? 0 : shake; g.translate(OX + (Math.random() - .5) * j, OY + (Math.random() - .5) * j); g.scale(S, S); if (reel.on) { reel.live(BODY, drawBody, area()); reel.mark(TOP); } else drawBody();
  if (!quiet) { drawGuide(); if (pin && (tense > T.warn || pin.tearT > 0)) { const give = pin.tearT / T.stretch, word = give > T.creak ? 'ミシミシ' : give > .05 ? 'のびー' : 'ピリピリ', k = give > .05 ? .4 + give * .8 : clamp((tense - T.warn) / (1 - T.warn), 0, 1) * .4, q = calm ? 0 : k * 3; g.save(); g.translate(clamp(tip.x + (tip.x > 60 ? -74 : 74), 60 - OX / S, (W - OX) / S - 60) + (Math.random() - .5) * q, tip.y - 34 + (Math.random() - .5) * q); g.rotate(-.1); g.font = `400 ${20 + k * 8}px ${BIG}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round'; g.lineWidth = 6; g.strokeStyle = '#7d3a12'; g.strokeText(word, 0, 0); g.fillStyle = give > T.creak ? '#ffd2a0' : '#fff3df'; g.fillText(word, 0, 0); g.restore(); } if (pin?.stay) { const q = { x: tip.x, y: tip.y }, t = tool; tip.x = pin.stay.x; tip.y = pin.stay.y; tool = 2; drawTool(); tip.x = q.x; tip.y = q.y; tool = t; } if (!pin?.stay || tool !== 2 || tip.on) drawTool(); } g.restore();
};
let acc = 0;
return { open, make, draw, drawWall, drawTool, most: (i: Sheet) => (i.most ??= i.spec.map((d, k) => make(d, i.seed + k * 101).full)).map(n => n * T.step * T.step * T.mm * T.mm), clear() { films = []; cur = null; tears = scraps = 0; }, fit() { S = Math.min(W / 350, (H - 150 * U) / 470, 1.7); OX = W / 2; OY = (H - 104 * U) / 2 + 26 * U; wall = null; }, run(dt: number) { acc += dt; while (acc >= 1 / 120) { acc -= 1 / 120; step(1 / 120); if (turn) { acc = 0; break; } } }, up: 54,
  aim(x: number, y: number) { tip.tx = (x - OX) / S; tip.ty = (y - OY) / S; }, press() { tip.x = tip.lx = tip.tx; tip.y = tip.ly = tip.ty; tip.on = true; tip.dt = .1; fv = 0; if (tool === 3 || tool === 1) moved = true; if (tool === 3) { if (pin) { pin.stay = undefined; drop(); } grab(); } else if (tool === 1) scoop(); else if (tool === 2) { if (!has('hold')) say('薄いものは、吸っても取れない', 2.6); else if (pin?.stay && Math.hypot(tip.x - pin.stay.x, tip.y - pin.stay.y) < 60) { pin.sx += tip.x - pin.stay.x; pin.sy += tip.y - pin.stay.y; pin.stay = undefined; snd.grip(); } else { if (pin) { pin.stay = undefined; drop(); } grab(); } } }, lift() { if (pin && !pin.stay && tool === 2 && tip.on && pin.D > 6) { pin.stay = { x: tip.x, y: tip.y }; pin.tearT = 0; snd.grip(); say('はりついた。引いたまま、ほかの道具を使える', 3); } tip.on = false; drop(); }, swap() { drop(); tip.on = false; },
  anchor() { return { x: OX, y: OY, r: 92 * S }; }, get cur() { return cur; }, get films() { return films; }, get pin() { return pin; }, get tense() { return tense; }, get give() { return pin ? pin.tearT / T.stretch : 0; }, get tears() { return tears; }, get S() { return S; }, get O() { return [OX, OY]; }, T };
})();

// ── 筒むき: 穴のひと回りに貼りついた薄いものを、回りながら浮かせて、筒のまま引き抜く ──────
// 穴を N 本の縦の列に分ける。列ごとに、残っている手前のふち b、はがれが進んだ所 f、奥のふち e を持つ。b から f までは浮いていて、f から e までは貼りついている。長さは壁にそって測る
const tube = (() => {
type V3 = { x: number; y: number; z: number };
type Bunch = { cols: number[]; ring: boolean; left: number; loose: boolean }; // つながっている列のまとまり。ring: 一周している、left: 貼りついている割合、loose: ぜんぶ浮いた
type Grip = { j: number; v: number[]; x: number; y: number; loose: boolean; sl: number; tearT: number; cup: boolean; slipT: number; mx: number; my: number; side: number; swayT: number; stay?: Pt };
type Face = { z: number; spot?: Tube['spots'][0]; p?: number[]; q?: V3[]; rim?: boolean; out?: boolean; nz?: number; n?: number; wh?: number };
const T = WRAP, N = 64, M = 8, F = 420, ZN = 270, STEP = 10, DA = TAU / N, Q = 1.6, UNIT = MM / SHEET.mm, mod = (j: number) => (j % N + N) % N; // Q: 取れたものの絵の細かさ、UNIT: ここでの1を、壁の正面の px に直す
const KINDS = [{ name: '輪', len: 120, dome: false, dots: 0 }, { name: '筒', len: 250, dome: false, dots: 3 }, { name: '袋', len: 130, dome: true, dots: 3 }]; // 長さ、いちばん奥を閉じるか、ねばる粒の数
const canvas = (w: number, h: number) => { const c = document.createElement('canvas'); c.width = Math.max(1, Math.ceil(w)); c.height = Math.max(1, Math.ceil(h)); return c; };
const rgb = (p: number[]) => `rgb(${p.map(v => clamp(Math.round(v), 0, 255)).join()})`, blend = (p: number[], q: number[], t: number) => p.map((v, i) => lerp(v, q[i], t));
const prof = (w: Tube, s: number): [number, number, number] => { // 壁にそった深さ s での、太さ、奥行き、壁の向き
  if (!w.dome || s <= w.len) return [w.R, ZN + s, 0]; const t = clamp((s - w.len) / w.cap, 0, 1) * Math.PI / 2; return [w.R * Math.cos(t), ZN + w.len + w.deep * Math.sin(t), t];
};
const bulge = (w: Tube, a: number, s: number) => 1 + .03 * Math.sin(2 * a + w.p) + .014 * Math.sin(3 * a + w.p * 2) + .012 * Math.sin(s / 38 + w.p);
const at3 = (w: Tube, a: number, s: number, lift = 0) => { const [r, z, t] = prof(w, s), q = Math.max(0, r * bulge(w, a, s) - lift * Math.cos(t)), k = clamp(z - ZN, 0, 260); return [Math.cos(a) * q + w.bend[0] * (k / 300) ** 2, Math.sin(a) * q + w.bend[1] * (k / 300) ** 2, z - lift * Math.sin(t)]; };
let S = 1, OX = 195, OY = 340; const pr = ([x, y, z]: number[]): [number, number] => { const k = F / z * S; return [OX + x * k, OY + y * k]; }, prv = (p: V3) => pr([p.x, p.y, p.z]);
const make = (kind: number, seed: number, a: number): Tube => { // a: はじめから少し浮いている所の向き
  const r = rnd(seed), { len, dome, dots } = KINDS[kind]; r(); const w: Tube = { kind, dome, len: len * (.92 + r() * .16), cap: 168, deep: 105, full: 0, R: 100 + r() * 9, p: r() * TAU, bend: [(r() - .5) * 50, (r() - .5) * 40], seed, first: mod(Math.round(a / DA)), b: [], f: [], e: [], b0: [], sl: Array<number>(N).fill(0), wets: [], spots: [], pts: [], noise: Array.from({ length: 512 }, () => r()), tears: 0, popped: false }; w.full = w.len + (dome ? w.cap : 0);
  const edge = (k: number) => { const q = [2, 3, 5, 8].map(n => [n, r() * TAU, k * (.4 + r() * .6) / n ** .5]); return (a: number) => q.reduce((s, [n, p, m]) => s + Math.sin(a * n + p) * m, 0); }, near = edge(8), far = edge(9);
  for (let j = 0; j < N; j++) { w.b.push(14 + near(j * DA) + (r() - .5) * 4); w.e.push(dome ? w.full : w.full - 12 + far(j * DA) + (r() - .5) * 4); } w.f = w.b.slice(); w.b0 = w.b.slice();
  for (let n = 0; w.spots.length < dots && n < 400; n++) { const j = r() * N | 0, s = 60 + r() * ((dome ? w.len + 40 : w.full - 40) - 60); if (w.spots.every(d => Math.hypot(Math.sin((d.j - j) * DA / 2) * 2 * w.R, d.s - s) > 85)) w.spots.push({ j, s, r: T.spot * (.85 + r() * .4), off: false }); }
  for (let k = -4; k <= 4; k++) { const j = mod(w.first + k); w.f[j] = w.b[j] + 30 * Math.cos(k / 5 * Math.PI / 2); }
  w.pts = Array.from({ length: N }, () => Array.from({ length: M + 1 }, () => ({ x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0 }))); return w;
};
const alive = (w: Tube, j: number) => w.e[j] - w.b[j] > 6;
const groups = (w: Tube) => {
  const a: Bunch[] = []; let s = -1; for (let j = 0; j < N; j++) if (!alive(w, j)) { s = j; break; }
  if (s < 0) a.push({ cols: Array.from({ length: N }, (_, j) => j), ring: true, left: 0, loose: false }); else { let c: Bunch | null = null; for (let k = 1; k <= N; k++) { const j = mod(s + k); if (alive(w, j)) { if (!c) a.push(c = { cols: [], ring: false, left: 0, loose: false }); c.cols.push(j); } else c = null; } }
  for (const c of a) { let left = 0, all = 0; for (const j of c.cols) { left += w.e[j] - w.f[j]; all += w.e[j] - w.b0[j]; } c.left = left / all; c.loose = left < .5; } return a;
};
const arcOf = (w: Tube, i: number, j: number) => Math.abs(Math.sin((i - j) * DA / 2)) * 2 * w.R, wide = (q: Tube['wets'][0]) => q.r + (q.foam ? Math.min(q.t, GEAR.bubble) * GEAR.frothGrow : 0);
const spotAt = (w: Tube, j: number, s: number) => w.spots.find(d => !d.off && Math.abs(s - d.s) < d.r && arcOf(w, j, d.j) < d.r), wetAt = (w: Tube, j: number, s: number) => w.wets.some(q => q.t > T.soakT && Math.abs(s - q.s) < wide(q) && Math.hypot(Math.sin((j - q.j) * DA / 2) * 2 * prof(w, s)[0], s - q.s) < wide(q));

let w: Tube, gs: Bunch[] = [], pin: Grip | null = null, onDone = () => {}, tip = { x: 0, y: 0, tx: 0, ty: 0, lx: 0, ly: 0, on: false, dt: 0 }, told: Told = {}, tense = 0, fv = 0, pain = 0, shutT = 9, red = 0, shake = 0, rubD = 0, periD = 0, slideV = 0, quiet = 0, nextT = 0, damp = 0, springT = 0, twitch = 0, moved = false, tears = 0, dirty = true;
let flat: [number, number][][] = [], drops: { x: number; y: number; t: number }[] = [], bits: { x: number; y: number; vx: number; vy: number; r: number; t: number; k: number }[] = [], rings: { x: number; y: number; t: number; r: number; wet?: boolean }[] = [], show: { p: FilmPiece; name: string; t: number; x: number; y: number } | null = null;
const once = (k: string, s: string, t = 3) => { if (!told[k]) { told[k] = 1; say(s, t); } }, wake = () => { quiet = 0; dirty = true; };
const open = (i: Sheet, done: () => void) => { // 途中で上からに戻ったものは、続きから
  w = i.tube ??= make(i.wrap!, i.seed, i.a); tube.most(i); onDone = done; told = {}; pin = null; show = null; drops = []; bits = []; rings = []; tense = fv = pain = red = shake = slideV = nextT = damp = springT = twitch = 0; shutT = 9; tip.on = moved = false; tip.x = tip.tx = OX + 130 * S; tip.y = tip.ty = OY + 150 * S; w.sl.fill(0); w.popped = false; gs = groups(w); flat = []; settle(true); wake();
  say(gs[0]?.loose ? 'ぜんぶ浮いている。つまんで、引き抜く' : 'ふちが、少し浮いている。ぐるっと回りながら浮かせる', 5);
};
const crumb = (x: number, y: number, n: number, pow: number) => { for (let i = 0; i < n && bits.length < 90; i++) { const a = Math.random() * TAU, v = pow * (.3 + Math.random()); bits.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - pow * .3, r: 1.2 + Math.random() * 2.4, t: 0, k: Math.random() }); } };
const nearest = (x: number, y: number) => { if (!flat.length) flat = Array.from({ length: N }, (_, j) => Array.from({ length: Math.floor(w.full / STEP) + 1 }, (_, k) => pr(at3(w, j * DA, k * STEP)))); let b = 1e9, bj = 0, bk = 0; for (let j = 0; j < N; j++) { const l = flat[j]; for (let k = 0; k < l.length; k++) { const d = (l[k][0] - x) ** 2 + (l[k][1] - y) ** 2; if (d < b) { b = d; bj = j; bk = k; } } } return { j: bj, s: bk * STEP, d: Math.sqrt(b) / S }; };
const idlePose = (j: number, s: number, c: Bunch) => { const k = c.loose ? .5 : smooth(0, 70, w.f[j] - s), a = j * DA; return at3(w, a, s, T.lift * k * (1 + .22 * Math.sin(a * 5 + s / 40 + w.p) + .12 * Math.sin(a * 11 + w.p * 3))); };
const owner = (j: number) => gs.find(c => c.cols.includes(j))!;
const hand = (p: Grip) => { const k = p.v[2] / F / S, x = ((p.stay?.x ?? tip.x) - p.x) * k, y = ((p.stay?.y ?? tip.y) - p.y) * k, d = Math.hypot(x, y); return { p: [p.v[0] + x, p.v[1] + y, p.v[2] - d * .3], d }; };
const settle = (snap: boolean, dt = 0) => { // 浮いた分の形。目標の形へ、少しゆれながら寄る
  let most = 0; const at = pin ? hand(pin).p : null, h = pin?.loose ? null : at, own: (Bunch | undefined)[] = Array(N); for (const c of gs) for (const j of c.cols) own[j] = c;
  for (let j = 0; j < N; j++) { const c = own[j]; if (!c) continue; const sl = w.sl[j], pull = pin && h && own[pin.j] === c ? Math.exp(-((arcOf(w, j, pin.j) / (60 * (pin.cup ? T.wide : 1))) ** 2)) : 0, end = pull ? at3(w, j * DA, w.f[j]) : null;
    for (let m = 0; m <= M; m++) { const u = m / M, s = lerp(w.b[j], w.f[j], u); let q = idlePose(j, s, c); const p = w.pts[j][m];
      if (sl) { const z = q[2] - sl, t = smooth(ZN + 30, ZN - 150, z), k = lerp(1, .4, t), o = pin?.loose ? at : null; q = [q[0] * k + (o ? o[0] * t * .55 : 0), q[1] * k + (o ? o[1] * t * .55 : 0), Math.max(118 + m * 2, z)]; }
      if (end && h) for (let i = 0; i < 3; i++) q[i] = lerp(q[i], lerp(h[i], end[i], u), pull);
      if (snap || m === M && !sl && !c.loose) { p.x = q[0]; p.y = q[1]; p.z = q[2]; p.vx = p.vy = p.vz = 0; continue; }
      const tight = Math.max(pull, sl ? .4 : 0), K = lerp(210, 1500, tight), D = Math.exp(-dt * lerp(11, 46, tight)); p.vx = (p.vx + (q[0] - p.x) * K * dt) * D; p.vy = (p.vy + (q[1] - p.y) * K * dt) * D; p.vz = (p.vz + (q[2] - p.z) * K * dt) * D; p.x += p.vx * dt; p.y += p.vy * dt; p.z = Math.max(100, p.z + p.vz * dt); most = Math.max(most, Math.abs(p.vx) + Math.abs(p.vy) + Math.abs(p.vz)); } }
  return most;
};
const advance = (j: number, by: number) => { // 列 j のはがれを by だけ進める。粒の所では、ぬれるまで進みにくい
  if (by <= 0 || w.f[j] >= w.e[j]) return 0; const d = spotAt(w, j, w.f[j] + 2), stuck = d && !wetAt(w, j, w.f[j] + 2), was = w.f[j]; w.f[j] = Math.min(w.e[j], was + by * (stuck ? T.dot : 1)); if (w.e[j] - w.f[j] < 1) w.f[j] = w.e[j]; periD += w.f[j] - was; if (stuck && by > .1) once('dot', 'ねばる粒でつっぱっている', 3.4); return w.f[j] - was;
};
const uneven = (j: number) => { let s = 0, n = 0; for (const k of [-13, -8, 8, 13]) { const i = mod(j + k); if (alive(w, i)) { s += w.f[i]; n++; } } return n ? w.f[j] - s / n : 0; };
const reachOf = (j0: number, far: number) => { const a = [j0]; for (const d of [-1, 1]) for (let k = 1; k <= far; k++) { const j = mod(j0 + d * k); if (!alive(w, j) || a.includes(j)) break; a.push(j); } return a; }; // つまんだ所から、とぎれずに続いている列
const stop = () => { if (finger) finger.dead = true; tip.on = false; }, drop = () => { pin = null; tense = slideV = 0; };
const grab = () => {
  let best: { c: Bunch; j: number } | null = null, bd = T.grip * S * (tool === 2 ? 1.25 : 1); for (const c of gs) for (const j of c.cols) { if (w.f[j] - w.b[j] < 7) continue; for (let m = 0; m <= M; m += 2) { const q = prv(w.pts[j][m]), d = Math.hypot(q[0] - tip.x, q[1] - tip.y) + (c.loose ? 0 : m * 5); if (d < bd) { bd = d; best = { c, j }; } } }
  if (!best) { snd.miss(); if (nearest(tip.x, tip.y).d < 24) say('ここは貼りついている。浮いたふちをつまむ', 2.6); stop(); return; }
  const { c, j } = best, p = w.pts[j][0]; pin = { j, v: [p.x, p.y, p.z], x: tip.x, y: tip.y, loose: c.loose, sl: w.sl[j], tearT: 0, cup: tool === 2, slipT: 0, mx: tip.x, my: tip.y, side: 0, swayT: 9 }; snd.pinch(); buzz(8);
};
const sizeOn = (w: Tube, cols: number[], b: number[], e: number[]) => cols.reduce((a, _, i) => { for (let s = b[i]; s < e[i]; s += STEP) a += Math.min(STEP, e[i] - s) * prof(w, s)[0] * DA; return a; }, 0) * MM * MM; // 大きさ（mm²）
const piece = (c: Bunch, b: number[], e: number[], whole: boolean): FilmPiece => { const { img, wide, tall } = bake(c, b, e); const len = Math.max(0, ...e.map((v, i) => v - b[i])); return { kind: 'film', img, mm2: sizeOn(w, c.cols, b, e), w: wide * UNIT, h: tall * UNIT, ox: 0, oy: 0, r: Math.max(wide, tall) * UNIT / 2, whole, res: Q / UNIT, worth: T.worth, mm: len * MM, round: c.cols.length * DA * w.R * MM, big: .8 * S / UNIT }; };
const tidyUp = () => { // つまめないほど細い残りは、粉になって落ちる
  for (const c of gs) if (!c.ring && (c.cols.length < 4 || c.cols.every(j => w.e[j] - w.b[j] < 18))) for (const j of c.cols) { if (Math.random() < .5) crumb(...pr(at3(w, j * DA, w.b[j])), 2, 60); w.b[j] = w.f[j] = w.e[j]; } gs = groups(w);
};
const tear = () => { // つまんだ所のまわりだけが取れて、のこりはそのまま続けられる
  const j0 = pin!.j, ring = owner(j0).ring, n = Math.ceil(T.tear / w.R / DA), cols: number[] = []; for (let k = -n; k <= n; k++) { const j = mod(j0 + k); if (alive(w, j) && w.f[j] - w.b[j] > 5) cols.push(j); } const b = cols.map(j => w.b[j]), e = cols.map(j => clamp(w.f[j] - Math.random() * 9, w.b[j] + 2, w.e[j])); w.tears++; tears++; snd.rip(); buzz([20, 20, 40]); shake = 9; crumb(tip.x, tip.y, 14, 130);
  if (cols.length > 2) toTray(piece({ cols, ring: false, left: 0, loose: true }, b, e, false), tip.x, tip.y); cols.forEach((j, i) => { w.b[j] = e[i]; w.f[j] = Math.min(w.e[j], Math.max(w.f[j], w.b[j] + 14)); if (!alive(w, j)) w.b[j] = w.f[j] = w.e[j]; }); gs = groups(w); tidyUp(); drop(); stop(); settle(true); say(ring && !gs[0]?.ring ? '裂けて、輪が切れた。残りも同じようにはがせる' : '裂けた。となりから続けてはがせる', 3.2);
};
const off = (c: Bunch) => { // まとまりが、まるごと抜けた
  const whole = c.ring && !w.tears, p = piece(c, c.cols.map(j => w.b[j]), c.cols.map(j => w.e[j]), whole), { x, y } = tip; for (const j of c.cols) w.b[j] = w.f[j] = w.e[j]; gs = groups(w); drop(); stop(); buzz(c.ring ? [30, 20, 60] : 14); shake = c.ring ? 12 : 4; crumb(x, y, c.ring ? 26 : 8, c.ring ? 260 : 90); if (c.ring) snd.goso(); snd.lifted(whole);
  if (c.ring) { show = { p, name: KINDS[w.kind].name, t: 0, x, y }; rings.push({ x: OX, y: OY, t: 0, r: 190 * S }); hintT = 0; } else { toTray(p, x, y); say('はがれた', 1.6); }
};
const rock = (p: Grip, wild: boolean) => { // つまんだまま小さくゆすると、まわりがほぐれる。大きくゆすると伸びる
  if (wild) { p.tearT += .12; return; } p.tearT = Math.max(0, p.tearT - .15); let n = 0; for (const j of reachOf(p.j, 7)) { const k = 1 - Math.abs(Math.sin((j - p.j) * DA / 2)) * 2, was = w.f[j]; if (spotAt(w, j, was + 2)) { w.f[j] = Math.min(w.e[j], was + T.rockDot * k); n++; } else if (advance(j, T.rock * k * (1 - smooth(60, 120, uneven(j)))) > 0) n++; }
  if (n) { snd.kari(.7); buzz(6); once('rock', 'ゆすった所がほぐれていく', 2.4); }
};
const haul = (p: Grip, d: number, c: Bunch, dt: number) => { // ぜんぶ浮いた。引き抜く
  if (!c.ring) { if (d > T.pop) off(c); return; } const to = p.sl + (w.popped ? d * T.haul : d * .2);
  if (!w.popped && d > T.pop) { w.popped = true; p.sl = T.pop * .2; p.x = tip.x; p.y = tip.y; snd.pop(1, 0); buzz([14, 10, 30]); shake = 6; crumb(OX, OY, 10, 160); say('ずるっと動いた。そのまま引き抜く', 2.4); }
  else { const by = clamp(to - w.sl[p.j], 0, T.slide * dt); slideV = Math.max(slideV, by / dt); for (const j of c.cols) w.sl[j] += by; } if (w.sl[p.j] > w.full * .75 + 70) off(c);
};
const pulling = (p: Grip, dt: number) => { // つまんだ所の近くから、つっぱった分だけはがれていく
  const c = owner(p.j), { p: h, d } = hand(p); if (p.loose) { haul(p, d, c, dt); return; }
  const from = w.b[p.j], lean = smooth(...T.uneven as [number, number], uneven(p.j)); let most = 0, wet = false;
  for (const j of reachOf(p.j, p.cup ? 15 : 12)) { const q = at3(w, j * DA, w.f[j]), turn = Math.min(mod(j - p.j), mod(p.j - j)) * DA, path = Math.hypot(turn * (w.R + prof(w, w.f[j])[0]) / 2, w.f[j] - from), pull = Math.max(Math.hypot(h[0] - q[0], h[1] - q[1], h[2] - q[2]) - path - T.slack, (d - T.far[0]) * T.far[1] * (1 - turn / 1.3)); if (pull <= 0) continue; if (w.f[j] < w.e[j]) most = Math.max(most, pull); const damped = wetAt(w, j, w.f[j] + 2); wet ||= damped;
    advance(j, Math.min(pull, T.limit * 1.1) * T.peel * dt * (p.cup ? T.cup : 1) * (damped ? 1.5 : 1) * (1 - .93 * smooth(...T.uneven as [number, number], uneven(j))) * (c.left < .22 ? T.last : 1)); }
  const raw = most / T.limit / (wet ? T.wetLimit : 1) * (1 + .4 * lean), was = tense; tense = p.cup ? Math.min(raw, .9) : raw;
  if (p.cup) { p.slipT = raw > 1.5 && !p.stay ? p.slipT + dt : Math.max(0, p.slipT - dt); if (p.slipT > T.cupSlip) { drop(); stop(); snd.slip(); say('滑った。ゆっくり引けば、広くはがせる', 2.8); return; } }
  if (!p.stay) { p.mx += (tip.x - p.mx) * Math.min(1, dt * 5); p.my += (tip.y - p.my) * Math.min(1, dt * 5); p.swayT += dt; const ux = tip.x - p.x, uy = tip.y - p.y, um = Math.hypot(ux, uy); if (um > 14) { const lat = ((tip.y - p.my) * ux - (tip.x - p.mx) * uy) / um / S; if (Math.abs(lat) > T.sway && Math.sign(lat) !== p.side) { if (p.side && p.swayT > .05 && p.swayT < .7) rock(p, Math.abs(lat) > T.swayMax); p.side = Math.sign(lat); p.swayT = 0; } }
    if (has('spring') && tool === 3) { if (fv < GEAR.rest && d > 10 && p.tearT < .2) { springT += dt; if (springT > GEAR.twitch) { springT = 0; twitch = 1; rock(p, false); } } else springT = 0; } }
  if (tense > T.warn && Math.random() < dt * lerp(7, 24, clamp(tense, 0, 1))) { snd.strain(clamp(tense - .5, 0, 1)); buzz(5); } if (tense > T.warn && was <= T.warn) once('warn', 'つっぱってきた', 2.4);
  const old = p.tearT / T.stretch; p.tearT = tense > 1 ? p.tearT + dt * clamp(.35 + (tense - 1) * .7, .35, 1.6) : Math.max(0, p.tearT - dt * T.stretch / T.relax); const give = p.tearT / T.stretch; // 白く伸びて、ミシミシ鳴って、裂ける。途中で力を抜けば戻る
  if (give > .05 && old <= .05) once('give', '白く伸びてきた。力を抜けば戻る'); if (give > T.creak) { if (old <= T.creak) once('creak', 'ミシミシいっている。いまゆるめれば、裂けない'); if (Math.random() < dt * lerp(10, 34, give)) { snd.strain(give); buzz(8); shake = Math.max(shake, give * 3); } } if (p.tearT > T.stretch) tear();
};
const rake = (go: number, dt: number) => { // 耳かき。ふちにそって回すと、通った所が少しずつ浮く
  const n = nearest(tip.x, tip.y), rude = smooth(...T.rough as [number, number], fv), eff = smooth(...T.gentle as [number, number], fv) * lerp(1, .2, rude); let hit = 0;
  if (n.d < 30) { const r = Math.max(30, prof(w, n.s)[0]); for (let k = -8; k <= 8; k++) { const j = mod(n.j + k), arc = Math.abs(k) * DA * r, gap = n.s - w.f[j]; if (arc > T.rakeAt || !alive(w, j) || gap > 34 || gap < -46) continue; hit = Math.max(hit, .01, advance(j, Math.min(go, 40) * T.rake * eff * (1 - (arc / T.rakeAt) ** 2) * (1 - smooth(...T.rakeFar as [number, number], uneven(j))) * lerp(1, T.rakeIn[2], smooth(T.rakeIn[0], T.rakeIn[1], w.f[j] - w.b[j])))); }
    rubD += go; if (rubD > 20) { rubD = 0; if (hit && eff > .5) { snd.kari(.9 + Math.random() * .35); crumb(tip.x, tip.y, 1, 50); } else if (rude > .4) snd.zari(); } if (!hit && eff > .5 && hintT <= 0 && alive(w, n.j) && w.f[n.j] < w.e[n.j] && n.s > w.f[n.j] + 40) once('mid', 'まん中は浮かない。ふちからこする', 2.8); }
  if (fv > T.painFrom) { pain += dt * Math.min(1.6, (fv - T.painFrom) / 500) * T.pain; if (pain >= 1) { pain = fv = shutT = 0; red = 1; winces++; shake = 12; snd.flinch(); buzz([30, 20, 30]); say('ビクッとした。やさしくこする', 2.4); } } else pain = Math.max(0, pain - dt * .8);
};
const empty = () => { if (hintT <= 0) say('液を使い切った。あとは、ほかの道具で浮かせる', 3); };
const soak = (dt: number) => { // 液と綿棒。しみた所が、ひとりでに浮く
  if (tool === 0 && tip.on && (tip.dt -= dt) <= 0) { tip.dt = .28; if (tank > 0) { sip(); drops.push({ x: tip.x, y: tip.y, t: 0 }); } else empty(); }
  if (tool === 4 && tip.on) { const n = nearest(tip.x, tip.y); if (n.d < 24 && !w.wets.some(q => Math.hypot(arcOf(w, n.j, q.j), n.s - q.s) < 24)) { if (damp <= 0 && tank > 0) { sip(); damp = T.dab; snd.drop(); } if (damp > 0) { damp--; w.wets.push({ j: n.j, s: n.s, t: T.soakT / 2, run: T.run, r: T.swab }); } else empty(); } }
  for (const d of drops) if ((d.t += dt) > .14) { const n = nearest(d.x, d.y); w.wets.push({ j: n.j, s: n.s, t: 0, run: 0, r: T.drop, foam: has('foam') }); snd.drop(); rings.push({ x: d.x, y: d.y, t: 0, r: 26 * S, wet: true }); } drops = drops.filter(d => d.t <= .14); if (w.wets.length > 18) w.wets.shift();
  for (const q of w.wets) { q.t += dt; if (q.run < T.run) { const v = dt * 40; q.run += v; q.j += Math.cos(q.j * DA) * v / w.R / DA; } if (q.foam && q.t < GEAR.bubble && Math.random() < dt * 9) snd.fizz(); if (q.t > T.soakT && q.t < 7) for (let k = -8; k <= 8; k++) { const j = mod(Math.round(q.j) + k); if (alive(w, j) && w.f[j] < w.e[j] && Math.abs(w.f[j] - q.s) < wide(q) && wetAt(w, j, w.f[j])) advance(j, T.steep * dt); } }
};
const busy = () => tip.on || !!pin || drops.length > 0 || w.wets.some(q => q.t < 7);
const step = (dt: number) => {
  tip.x += (tip.tx - tip.x) * Math.min(1, dt * 34); tip.y += (tip.ty - tip.y) * Math.min(1, dt * 34); let go = tip.on ? Math.hypot(tip.tx - tip.lx, tip.ty - tip.ly) / S : 0; tip.lx = tip.tx; tip.ly = tip.ty; fv += (Math.min(go / dt, 2600) - fv) * Math.min(1, dt * 9); if (tip.on && tool === 1 && has('motor')) { fv = Math.max(fv, GEAR.motor); go = Math.max(go, GEAR.motor * dt); } shutT += dt; slideV *= Math.exp(-dt * 8); twitch *= Math.exp(-dt * 9);
  if (quiet < .5 || busy()) { dirty = true; if (pin) pulling(pin, dt); else tense = 0; if (tool === 1 && tip.on && shutT > .7) rake(go, dt); soak(dt);
    for (let j = 0; j < N; j++) if (alive(w, j) && w.f[j] < w.e[j]) { const p = mod(j - 3), n = mod(j + 3); if (!alive(w, p) || !alive(w, n)) continue; const lag = (w.f[p] + w.f[n]) / 2 - w.f[j]; if (lag > T.sag) advance(j, (lag - T.sag) * T.sagRate * dt); } // おくれた所は、両どなりにつられてはがれる
    for (const c of gs) if (!c.loose && c.left < T.tail[0]) for (const j of c.cols) if (w.f[j] < w.e[j]) { w.f[j] = Math.min(w.e[j], w.f[j] + T.tail[1] * dt); periD += T.tail[1] * dt; }
    for (const d of w.spots) if (!d.off && w.f[d.j] > d.s + d.r * .7) { d.off = true; snd.dot(); buzz(10); } if (periD > 26) { periD = 0; snd.peri(clamp(tense, 0, 1)); if (Math.random() < .4 && tip.on) crumb(tip.x, tip.y, 1, 50); }
    const was = gs; gs = groups(w); const free = gs.find((c, i) => c.loose && !was[i]?.loose); if (free) { snd.found(); buzz([10, 20, 10]); say(free.ring ? 'ぜんぶ浮いた。つまんで、まるごと引き抜く' : 'ぜんぶ浮いた。つまんで取る', 3.6); if (pin && free.cols.includes(pin.j)) { drop(); stop(); } }
    quiet = settle(false, dt) > 1.5 || busy() ? 0 : quiet + dt; }
  snd.loop('slide', clamp(slideV / 500, 0, 1) * .55, 380 + slideV * 1.1); for (const b of bits) { b.t += dt; b.vy += 420 * dt; b.x += b.vx * dt; b.y += b.vy * dt; } bits = bits.filter(b => b.t < 1.2); for (const r of rings) r.t += dt * 2; rings = rings.filter(r => r.t < 1); shake *= Math.exp(-dt * 9); if (shake < .1) shake = 0; red = Math.max(0, red - dt * .5);
  if (show) { if ((show.t += dt) > 2.4) { toTray({ ...show.p, big: sizeOf(show.p) / UNIT }, OX, OY - 20 * S); show = null; } } else if (!gs.length && (nextT += dt) > .45) { nextT = -1e9; onDone(); }
};

// 絵。壁と、貼りついた膜の絵は、場所ごとに1回だけ描いておく。膜は、動いたときだけ1枚の絵に描き直す
const INK = { deep: hex('#4a2f35'), inn: hex('#e9b85a'), innDark: hex('#b9782c'), back: hex('#fdf0cc'), backDark: hex('#d2ab66'), white: hex('#fffdf4') }, dim = (z: number) => .8 * smooth(360, 900, z);
const loop = (get: (j: number) => number[], back = false) => { for (let i = 0; i <= N; i++) { const p = pr(get(mod(back ? N - i : i))); g[i ? 'lineTo' : 'moveTo'](...p); } g.closePath(); };
const onto = (c: HTMLCanvasElement, f: () => void) => { const keep = g; g = c.getContext('2d')!; g.setTransform(DPR, 0, 0, DPR, 0, 0); g.lineJoin = g.lineCap = 'round'; f(); g = keep; inked(c); };
let base: HTMLCanvasElement | null = null, coat: HTMLCanvasElement, pic: HTMLCanvasElement, laid: unknown[] = []; const layers = () => {
  const { look } = LEVELS[level - 1], key = [w, W, H, DPR, look]; if (base && key.every((v, i) => v === laid[i])) return; laid = key; if (!base) { base = canvas(1, 1); coat = canvas(1, 1); pic = canvas(1, 1); } for (const c of [base, coat, pic]) { c.width = Math.ceil(W * DPR); c.height = Math.ceil(H * DPR); } dirty = true; flat = []; const skin = hex(deepTint('#f4b89d')), r = rnd(w.seed + 5);
  onto(base, () => { g.fillStyle = rgb(skin); g.fillRect(0, 0, W, H); const last = w.dome ? w.full : 1500; for (let s = -210; s <= last; s += s < 500 ? 9 : 25) { const rib = .018 * Math.sin(s / 21 + w.p) + (w.dome ? .1 * smooth(w.len, w.full, s) : 0); g.beginPath(); loop(j => at3(w, j * DA, s)); g.fillStyle = rgb(blend(skin.map(v => v * (1 + rib)), INK.deep, dim(prof(w, s)[1]))); g.fill(); }
    for (const [a, k] of [[3.9, .05], [.7, .028]]) for (let i = 1; i <= 7; i++) { const d = i * .055, l = 40 + i * 26; g.beginPath(); for (let s = -140; s <= l; s += 10) g[s === -140 ? 'moveTo' : 'lineTo'](...pr(at3(w, a - d * smooth(l, l - 90, s), s))); for (let s = l; s >= -140; s -= 10) g.lineTo(...pr(at3(w, a + d * smooth(l, l - 90, s), s))); g.closePath(); g.fillStyle = `rgba(255,240,224,${k})`; g.fill(); } }); // やわらかい照り
  onto(coat, () => { for (let s = 0; s <= w.full + 1; s += 7) { g.beginPath(); loop(j => at3(w, j * DA, Math.max(s, w.b0[j] - 6))); g.fillStyle = rgb(blend(blend(INK.inn, INK.innDark, .1 + .1 * Math.sin(s / 17)), INK.deep, dim(prof(w, s)[1]) * .85)); g.fill(); }
    for (let i = 0; i < 300; i++) { const s0 = r() * w.full, a0 = r() * TAU, k = 7 + r() * 17, a1 = r() * TAU, [rr, z] = prof(w, s0); g.beginPath(); for (let n = 0; n < 5; n++) { const q = a1 + n / 5 * TAU + r() * .5, m = k * (.6 + r() * .5); g[n ? 'lineTo' : 'moveTo'](...pr(at3(w, a0 + Math.cos(q) * m / Math.max(26, rr), clamp(s0 + Math.sin(q) * m, 0, w.full)))); } g.closePath(); g.globalAlpha = .34; g.fillStyle = rgb(blend(hex(r() < .55 ? '#fbe2a0' : '#c5832b'), INK.deep, dim(z) * .85)); g.fill(); } g.globalAlpha = 1; for (const d of w.spots) blob(at3(w, d.j * DA, d.s), d); }); // かさかさした薄片と、ねばる粒
};
const blob = (p: number[], d: Tube['spots'][0]) => { const [x, y] = pr(p), k = F / p[2] * S * d.r * .8, dk = dim(p[2]) * .8; g.save(); g.translate(x, y); g.rotate(d.j * DA); for (const [q, c, o] of [[1.15, '#8f4f14', 0], [.95, '#b86a1c', -.05], [.3, '#ffe8b4', -.3]] as [number, string, number][]) { g.beginPath(); g.ellipse(k * o * .6, k * o, k * q * .62, k * q, 0, 0, TAU); g.fillStyle = rgb(blend(hex(c), INK.deep, dk)); g.fill(); } g.restore(); };
const shadeOf = (n: number, out: boolean, z: number, nz: number, white: number) => { const k = .35 + .65 * clamp(.5 + .5 * nz, 0, 1); let c = (out ? blend(INK.backDark, INK.back, k) : blend(INK.innDark, INK.inn, k)).map(v => v * (.94 + n * .12)); if (white) c = blend(c, INK.white, white); return rgb(blend(c, INK.deep, dim(z) * .8)); };
const facing = (p: V3, q: V3, r: V3) => { const ax = r.x - p.x, ay = r.y - p.y, az = r.z - p.z, bx = q.x - p.x, by = q.y - p.y, bz = q.z - p.z, nx = ay * bz - az * by, ny = az * bx - ax * bz, nz = ax * by - ay * bx, m = Math.hypot(nx, ny, nz) || 1; return [nx / m, ny / m, nz / m]; }; // 小さな四角1枚の向き
const drawStuck = () => { // 貼りついている分
  const on = gs.filter(c => !c.loose); if (!on.length) return; g.save(); g.beginPath(); for (const c of on) if (c.ring) { loop(j => at3(w, j * DA, w.f[j])); if (!w.dome) loop(j => at3(w, j * DA, w.e[j]), true); } else { c.cols.forEach((j, i) => { g[i ? 'lineTo' : 'moveTo'](...pr(at3(w, j * DA, w.f[j]))); }); [...c.cols].reverse().forEach(j => { g.lineTo(...pr(at3(w, j * DA, w.e[j]))); }); g.closePath(); }
  stroke(3 * S, 'rgba(120,70,40,.35)'); g.clip(); g.drawImage(coat, 0, 0, W, H); for (const q of w.wets) { const p = at3(w, q.j * DA, q.s), [x, y] = pr(p), k = F / p[2] * S * wide(q) * .9 * smooth(0, .3, q.t); g.beginPath(); g.ellipse(x, y, k * .7, k, q.j * DA, 0, TAU); g.fillStyle = 'rgba(120,214,240,.24)'; g.fill(); if (q.foam && q.t < GEAR.bubble) for (let i = 0; i < 14; i++) { const a = i * 2.4, u = k * Math.sqrt((i + .5) / 14); g.beginPath(); g.arc(x + Math.cos(a) * u * .8, y + Math.sin(a) * u, (3 + i * 3 % 5) * S * Math.min(1, (GEAR.bubble - q.t) * 2), 0, TAU); g.fillStyle = 'rgba(236,251,255,.7)'; g.fill(); } }
  if (carry('light')) { g.beginPath(); for (const c of on) for (const j of c.cols) for (let s = w.f[j] + 3, n = 0; s < w.e[j]; s = (Math.floor(s / 26) + 1) * 26, n++) { if (n && (j + Math.floor(s / 26) * 2) % 4) continue; const p = at3(w, j * DA, s), [x, y] = pr(p), r = (n ? 2 : 2.8) * S * F / p[2] * .7; g.moveTo(x + r, y); g.arc(x, y, r, 0, TAU); } g.fillStyle = 'rgba(255,248,222,.8)'; g.fill(); } g.restore(); // 耳のライト: まだ貼りついている所が、点で透ける
};
const drawLoose = () => { // 浮いた分。小さな四角に分けて、奥から塗る
  const list: Face[] = [], own: (Bunch | undefined)[] = Array(N), p = pin?.loose ? null : pin; for (const c of gs) for (const j of c.cols) own[j] = c; const give = p ? clamp(p.tearT / T.stretch, 0, 1) : 0, stiff = p ? smooth(.5, 1.3, tense) * .35 : 0;
  for (let j = 0; j < N; j++) { const n = mod(j + 1); if (!own[j] || own[j] !== own[n] || w.f[j] - w.b[j] < 1.5 && w.f[n] - w.b[n] < 1.5) continue; const A = w.pts[j], B = w.pts[n], wh = p ? Math.exp(-((arcOf(w, j + .5, p.j) / 44) ** 2)) * (stiff + give * .6) : 0;
    for (let m = 0; m < M; m++) { const [nx, ny, nz] = facing(A[m], B[m], A[m + 1]), z = (A[m].z + B[m].z + A[m + 1].z + B[m + 1].z) / 4, out = nx * (A[m].x + B[m + 1].x) / 2 + ny * (A[m].y + B[m + 1].y) / 2 + nz * z < 0; list.push({ z, q: [A[m], B[m], B[m + 1], A[m + 1]], rim: !m, out, nz: (out ? -1 : 1) * (nz * .75 - ny * .35 - nx * .2), n: w.noise[(j * 7 + Math.floor(lerp(w.b[j], w.f[j], m / M) / 16) * 13) % 512], wh }); } }
  for (const d of w.spots) { const j = d.j; if (!own[j] || w.f[j] < d.s + d.r * .7 || w.b[j] > d.s) continue; const u = clamp((d.s - w.b[j]) / Math.max(1, w.f[j] - w.b[j]), 0, 1) * M, m = Math.min(M - 1, u | 0), a = w.pts[j][m], b = w.pts[j][m + 1], t = u - m; list.push({ z: lerp(a.z, b.z, t) - 3, spot: d, p: [lerp(a.x, b.x, t), lerp(a.y, b.y, t), lerp(a.z, b.z, t)] }); }
  list.sort((a, b) => b.z - a.z); for (const f of list) { if (f.spot) { blob(f.p!, f.spot); continue; } const c = shadeOf(f.n!, f.out!, f.z, f.nz!, f.wh!), at = f.q!.map(prv); g.beginPath(); at.forEach((v, i) => { g[i ? 'lineTo' : 'moveTo'](...v); }); g.closePath(); g.fillStyle = c; g.fill(); stroke(.9, c); if (f.rim) { g.beginPath(); g.moveTo(...at[0]); g.lineTo(...at[1]); stroke(2.2 * S, f.out ? '#d7b061' : '#fff0c4'); } }
  if (p && give > .15) for (const s of [-1, 1]) { const j = mod(p.j + Math.round(T.tear / w.R / DA) * s); if (!own[j]) continue; g.beginPath(); for (let m = M; m >= M * (1 - give); m--) { const v = prv(w.pts[j][m]); g[m === M ? 'moveTo' : 'lineTo'](v[0] + (m % 2 ? 2 : -2) * S, v[1]); } stroke(2.4 * S, `rgba(140,84,34,${give * .8})`); } // 裂けそうな所
};
const bake = (c: Bunch, b: number[], e: number[]) => { // 取れたものを、横から見た立体の絵にする
  const n = c.cols.length, turned = c.ring ? 0 : -Math.PI / 2 - c.cols[n >> 1] * DA, C = Math.cos(.5), D = Math.sin(.5), K = 10, V = c.cols.map((j, i) => Array.from({ length: K + 1 }, (_, m) => { const s = lerp(b[i], e[i], m / K), a = j * DA, [r, z] = prof(w, s), q = r * bulge(w, a, s) * (1 + .035 * Math.sin(a * 5 + s / 26)), x = Math.cos(a + turned) * q, y = Math.sin(a + turned) * q; return { x, y: (z - ZN) * C + y * D, z: -z * D - y * C, s }; })); // y が手前、z が大きいほど遠い
  const all = V.flat(), x0 = Math.min(...all.map(p => p.x)), x1 = Math.max(...all.map(p => p.x)), y0 = Math.min(...all.map(p => p.y)), y1 = Math.max(...all.map(p => p.y)), pad = 5, wide = x1 - x0 + pad * 2, tall = y1 - y0 + pad * 2, img = canvas(wide * Q, tall * Q), keep = g; g = img.getContext('2d')!; g.setTransform(Q, 0, 0, Q, (pad - x0) * Q, (pad - y0) * Q); g.lineJoin = 'round';
  const list: { z: number; q: V3[]; out: boolean; nz: number; n: number; rim: boolean; end: boolean }[] = []; for (let i = 0; i < (c.ring ? n : n - 1); i++) { const A = V[i], B = V[(i + 1) % n]; for (let m = 0; m < K; m++) { const [nx, , nz] = facing(A[m], B[m], A[m + 1]); list.push({ z: (A[m].z + B[m + 1].z) / 2, q: [A[m], B[m], B[m + 1], A[m + 1]], out: nz > 0, nz: Math.abs(nz) * .7 + Math.sign(nz) * .35 * nx, n: w.noise[(c.cols[i] * 7 + Math.floor(A[m].s / 16) * 13) % 512], rim: !m, end: m === K - 1 && !(w.dome && A[m + 1].s > w.full - 3) }); } } list.sort((p, q) => q.z - p.z);
  for (const f of list) { const col = shadeOf(f.n, f.out, 0, f.nz, 0); poly(f.q); g.fillStyle = col; g.fill(); stroke(.8, col); for (const [on, i, k] of [[f.rim, 0, 1], [f.end, 2, 3]] as [boolean, number, number][]) if (on) { g.beginPath(); g.moveTo(f.q[i].x, f.q[i].y); g.lineTo(f.q[k].x, f.q[k].y); stroke(2.2, '#b5792a'); } } g = keep; return { img, wide, tall };
};
const drawWall = () => { layers(); g.drawImage(base!, 0, 0, W, H); };
const sizeOf = (p: FilmPiece) => Math.min(1.1 * S, (H - 104 * U - 250) / (p.h / UNIT), (W - 90) / (p.w / UNIT));
const drawShow = () => { // まるごと抜けたものを、大きく見せる
  if (!show) return; const { p, name, t } = show, k = calm ? 1 : smooth(0, .35, t) * (1 + .12 * Math.exp(-t * 4) * Math.sin(t * 16)), z = sizeOf(p), y0 = OY - 20 * S, w0 = p.w / UNIT, h0 = p.h / UNIT, sq = calm ? 1 : 1 + .05 * Math.exp(-t * 3) * Math.sin(t * 22); g.fillStyle = `rgba(40,20,28,${.5 * smooth(0, .3, t) * (1 - smooth(2.1, 2.4, t))})`; g.fillRect(-20, -20, W + 40, H + 40);
  g.save(); g.translate(lerp(show.x, OX, smooth(0, .3, t)), lerp(show.y, y0, smooth(0, .3, t))); if (!calm) g.rotate(Math.sin(t * 2.2) * .07); const s = Math.max(.05, z * k); g.scale(s * sq, s / sq); g.drawImage(p.img, -w0 / 2, -h0 / 2, w0, h0); g.restore();
  if (t > .4) { const y = y0 + h0 * z / 2 + 30 * U; text(p.whole ? `まるごと、${name}のまま抜けた` : 'つながったまま抜けた', W / 2, y, 20 * U, '#fff3df', 'center', BIG, 400); text(`ひと回り ${Math.round(p.round!)}mm、長さ ${Math.round(p.mm!)}mm`, W / 2, y + 30 * U, 16 * U, '#ffd27a', 'center', BIG, 400); }
};
const drawTop = () => { // 膜の上に散るものと、道具
  if (red > 0) { const c = g.createRadialGradient(tip.x, tip.y, 4, tip.x, tip.y, 90); c.addColorStop(0, `rgba(255,96,100,${red * .6})`); c.addColorStop(1, 'rgba(255,96,100,0)'); g.fillStyle = c; g.fillRect(tip.x - 90, tip.y - 90, 180, 180); }
  for (const b of bits) { g.globalAlpha = clamp((1.2 - b.t) * 2, 0, 1); g.beginPath(); g.arc(b.x, b.y, b.r, 0, TAU); g.fillStyle = b.k > .5 ? '#f3d592' : '#d59b45'; g.fill(); } g.globalAlpha = 1; for (const d of drops) { g.beginPath(); g.arc(d.x, d.y - 14 + d.t * 90, 5 * S, 0, TAU); g.fillStyle = '#8ee3fa'; g.fill(); } for (const r of rings) { g.beginPath(); g.arc(r.x, r.y, r.r * (1 - (1 - r.t) ** 3), 0, TAU); stroke((r.wet ? 3 : 7) * (1 - r.t), r.wet ? `rgba(150,232,255,${1 - r.t})` : `rgba(255,243,207,${(1 - r.t) * .8})`); }
  if (!moved && !calm && gs.length) { const [x, y] = prv(w.pts[w.first][0]), t = clock * .8 % 1; g.beginPath(); g.arc(x, y, (8 + t * 24) * S, 0, TAU); stroke(4 * (1 - t), `rgba(255,248,220,${1 - t})`); } // はじめに、浮いている所を示す
  if (show) return; const p = pin, stay = p?.stay, held = (q: Grip): Pt => { const [x, y] = prv(w.pts[q.j][0]); return { x: x / S, y: y / S }; }; g.save(); g.scale(S, S); if (stay) film.drawTool(held(p), 2, true, tense, 0, 0); if (tip.on) film.drawTool(p && !stay ? held(p) : { x: tip.x / S, y: tip.y / S }, tool, !!p && !stay, tense, damp / T.dab, twitch); g.restore();
};
const draw = (still = false) => {
  layers(); if (!still) drawWall(); if (dirty) { dirty = false; onto(pic, () => { g.clearRect(0, 0, W, H); drawStuck(); drawLoose(); }); }
  g.save(); if (!calm) g.translate((Math.random() - .5) * shake, (Math.random() - .5) * shake); reel.mark(BODY); g.drawImage(pic, 0, 0, W, H); reel.mark(TOP); if (!still) { drawTop(); drawShow(); } g.restore();
};
let acc = 0;
return { open, make, draw, drawWall, length: (i: Sheet) => (i.tube ??= make(i.wrap!, i.seed, i.a)).full, most(i: Sheet) { if (!i.most) { const q = i.tube ??= make(i.wrap!, i.seed, i.a); i.most = [sizeOn(q, q.b0, q.b0, q.e)]; } return i.most[0]; }, clear() { tears = 0; show = null; }, fit() { S = Math.max(.35, Math.min(W / 345, (H - 252 * U) / 400, 1.7)); OX = W / 2; OY = (H - 104 * U) * .455 + 32 * U; flat = []; }, run(dt: number) { acc += dt; while (acc >= 1 / 120) { acc -= 1 / 120; step(1 / 120); if (turn) { acc = 0; break; } } }, up: 40,
  aim(x: number, y: number) { tip.tx = x; tip.ty = y; }, press() { if (show) { stop(); return; } tip.x = tip.lx = tip.tx; tip.y = tip.ly = tip.ty; tip.on = moved = true; tip.dt = fv = 0; wake(); if (tool !== 2 && tool !== 3) return; const at = pin?.stay; if (pin && at && tool === 2 && Math.hypot(tip.x - at.x, tip.y - at.y) < 60 * S) { pin.x += tip.x - at.x; pin.y += tip.y - at.y; pin.stay = undefined; pin.slipT = 0; snd.grip(); return; } drop(); grab(); },
  lift() { if (pin && !pin.stay) { if (tip.on && tool === 2 && !pin.loose && has('hold') && hand(pin).d > 10) { pin.stay = { x: tip.x, y: tip.y }; snd.grip(); say('はりついた。引いたまま、ほかの道具を使える', 3); } else drop(); } tip.on = false; wake(); }, swap() { if (!pin?.stay) drop(); tip.on = false; wake(); },
  anchor() { return { x: OX, y: OY, r: w.R * F / ZN * S }; }, get w() { return w; }, get gs() { return gs; }, get pin() { return pin; }, get tense() { return tense; }, get show() { return show; }, get tears() { return tears; }, get S() { return S; }, get O() { return [OX, OY]; }, at3, pr, uneven, N, DA, T };
})();
const wound = (i: Big | Sheet | null) => i?.kind === 'sheet' && i.wrap !== undefined; // 穴のひと回りを覆っているものか

// ── 切り替わり: 大物を同じ所に置いたまま、耳がくるっと回って断面になる ──────────
const layer2 = document.createElement('canvas'), g2 = layer2.getContext('2d')!;
let here: Big | Sheet | null = null, spare = 0, was = 1; // here: いま近くで見ているもの、spare と was: 薄いものを取るあいだ取っておく、液の残りと道具
const kit = () => carry('swab') ? [0, 1, 2, 3, 4] : [0, 1, 2, 3]; // いま使える道具
const view = (i: Big | Sheet) => i.kind === 'big' ? side : wound(i) ? tube : film;
const enter = (i: Big | Sheet) => { here = i; if (i.kind === 'sheet') { (wound(i) ? tube : film).open(i, () => { leave(i, true); }); spare = tank; if (rule().filmTank) tank = i.tank ?? rule().filmTank!; was = tool; tool = 1; } else side.open(i, () => { leave(i, true); }); snd.loop('scrape', 0); snd.loop('suck', 0); snd.turn(false); buzz(10); if (finger) finger.dead = true; above.lift(); turn = { i, dir: 1, t: 0, d: calm ? .001 : TURN.into, from: above.front(i) }; if (i.kind === 'big') say(''); };
const leave = (i: Big | Sheet, gone: boolean) => { if (i.kind === 'big') side.keep(i); else { i.tank = tank; if (rule().filmTank) tank = spare; tool = was; } here = null; const to = view(i).anchor(i as Big); if (finger) finger.dead = true; const from = above.front(i); above.update(i, gone); snd.loop('scrape', 0); snd.loop('suck', 0); snd.loop('slide', 0); snd.turn(true); mode = 'above'; turn = { i, dir: -1, t: 0, d: calm ? .001 : TURN.back, wait: gone && !calm ? .22 : 0, gone, to, from: gone ? from : above.front(i) }; };
const drawTurn = () => {
  const k = turn!.dir > 0 ? turn!.t : 1 - turn!.t, e = k * k * (3 - 2 * k), a = turn!.from, flat = turn!.i.kind === 'sheet', b = turn!.to ?? view(turn!.i).anchor(turn!.i as Big), size = b.r / a.r, roll = flat ? 0 : clamp(wrap(-TAU / 4 - turn!.i.a), -.95, .95), x = lerp(a.x, b.x, e), y = lerp(a.y, b.y, e), show = smooth(.36, .64, k);
  g.save(); g.translate(x, y); g.scale(lerp(1, size, e), lerp(1, size * (flat ? 1 : 1.9), e)); g.rotate(roll * e); g.translate(-a.x, -a.y); if (show < 1) above.draw(true); g.restore(); if (show <= 0) return;
  if (layer2.width !== Math.ceil(W) || layer2.height !== Math.ceil(H)) { layer2.width = Math.ceil(W); layer2.height = Math.ceil(H); } g = g2; g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, W, H); if (flat) (wound(turn!.i) ? tube : film).drawWall(); g.translate(x, y); g.rotate(roll * (e - 1)); g.scale(lerp(1 / size, 1, e), lerp((flat ? 1 : .4) / size, 1, e)); g.translate(-b.x, -b.y); view(turn!.i).draw(true);
  g = screen; g.save(); g.globalAlpha = show; g.drawImage(layer2, 0, 0); g.restore();
};

// ── 画面の部品 ─────────────────────────────────────────
const LONG = .62; // 大物を並べるときの縮め方
const THIN = SHEET.mm / MM * LONG; // 膜を並べるときの縮め方。大物と同じミリに合わせる
const span = (i: Got) => i.kind === 'film' ? i.w * THIN : i.kind === 'big' ? i.len * LONG + 6 : i.r * 2.3, tall = (i: Got) => i.kind === 'film' ? i.h * THIN : i.kind === 'big' ? i.r * 2.2 * LONG : i.r * 2.3;
const piece = (i: Got, k: number) => { if (i.kind === 'big') { g.save(); g.scale(k * LONG, k * LONG); side.drawLaid(i); g.restore(); } else if (i.kind === 'film') { const q = k * THIN, w = i.img.width / (i.res ?? 2) * q, h = i.img.height / (i.res ?? 2) * q; g.drawImage(i.img, -w / 2 - i.ox * q, -h / 2 - i.oy * q, w, h); } else above.sprite(i, i.r * k); }; // 取れたもの1つを、まん中を原点にして描く。大物は横に寝かせる
let ui: Button[] = [];
const TONGS = '壁側をつまんで1つずつ外す。頭をつまめば引ける', COTTON = 'ねばる所と黒いこぶだけをぬらし、乾いた所のぬれは吸う';
const HELP: Record<string, string[]> = { wind: ['口から垂らすと、壁をつたって奥へ流れる', '貼りついた所を、やさしくこする', '吸いつけて引く。張ったままだと滑る', 'つまんで引く。穴の奥のほうも、つまめる', '貼りついた所をなでると、少ない液ではがれる'], giant: ['すき間へ垂らすと、くっつきが弱くなる', '壁とのすき間に入れて、やさしくこする', '吸いつけて、左右にゆする。はがれたら、上へ引く', 'つまんで、左右にゆする。はがれたら、上へ引く', 'ふれた1か所だけに、液をしっかりしみこませる'], chain: ['すき間に垂らすと、すべりがよくなる', 'すき間のふちをやさしくこすって、はがす', '端を吸って引く。張ったままだと滑る', '端をつまんで、ゆっくり引き出す', 'すき間のふちをなでると、1滴がむだなくしみる'], above: ['小さいものをぬらす。「奥へ」で先へ進む', '小さいものは外へ出す。「奥へ」で先へ進む', '小さいものを吸う。「奥へ」で先へ進む', '小さいものは外へ出す。「奥へ」で先へ進む', 'ふれるだけで、いくつでもくっつく。そのまま外へ出す'], side: ['押しているあいだ垂れる。隙間があるほど奥へ届く', '壁との境目をやさしくこする。こげ茶の粒は頑固', '頭にくっつけて、そのまま上へ引き抜く', TONGS, COTTON], twin: ['垂らした側の、いちばん手前のこぶがふやけて縮む', '壁との境目をこする。こぶは、かくと丸くなる', '頭にくっつけて、上へ引く。下へ押しもどせる', '頭をつまんで引く。こぶは小さくゆするとゆるむ', 'ふれたこぶだけを、ふやかして縮める'], bent: ['垂らした側を伝い、最初の皮でしみる。残りは少ない', 'こすった側に隙間。黒いこぶはかくと丸くなる', '左右にずらすと、隙間のある側へ塊が寄る', '壁側を外す。黒いこぶは小さくゆするとゆるむ', COTTON], film: ['垂らして少し待つと、ふやけて浮いてくる', 'ふちをやさしくこすると、少しずつ浮く', '薄いものは、吸っても取れない', 'つまんで折り返す。左右に小さくゆすると、ほぐれる', 'なでた所だけがふやける。少ない液で広くぬれる'], tube: ['垂らして少し待つと、しみた所が浮いてくる', '浮いたふちにそって、ぐるっとこする', '浮いたふちを広くつかんで、ゆっくり引く', '浮いたふちをつまみ、まん中へ引く', 'なでた所だけがふやける。少ない液で広くぬれる'] }, NAMES = ['液', '耳かき', '吸引', 'ピンセット', '綿棒'];
const sheet = () => ({ x: 12, y: 54, s: 92 * U }); // ティッシュの場所
const small = (i: Got) => i.kind !== 'flake' ? .17 : Math.min(8, i.r * .42) / i.r; // ティッシュの上での縮め方
const slot = (i: Got) => { const { x, y, s } = sheet(), n = i.slot!; if (i.kind === 'flake') return { x: x + s * (.13 + (n % 5) * .185) + ((n * 7) % 3 - 1) * 1.5, y: y + s * (.13 + Math.floor(n % 15 / 5) * .15) + ((n * 5) % 3 - 1) * 1.5 };
  let at = 0, row = 0; for (const b of [...tray, ...fly.map(f => f.i)].filter(b => b.kind !== 'flake').sort((a, b) => a.slot! - b.slot!)) { const w = span(b) * small(b) * U + 3; if (at && at + w > s - 6) { at = 0; row++; } if (b === i) return { x: x + 4 + at + w / 2, y: y + s * (.52 + row % 3 * .17) }; at += w; } return { x: x + s / 2, y: y + s / 2 }; }; // 大物は下の段に、長さに合わせて寝かせる
const SHOW = 1 / 720; // 見せるときの縮め方。いつも同じ縮め方にして、大きいものは大きく見せる
const showAt = () => { const w = Math.min(W - 24, 470 * U), h = 240 * U; return { x: (W - w) / 2, y: Math.max(168 * U, (H - 104 * U) * .46 - h / 2), w, h, k: (w - 26 * U) * SHOW / LONG }; };
const drawShow = () => { // ティッシュの上に、同じ縮め方で置く。下の目もりは1cmごと
  const { x, y, w, h, k } = showAt(), { i, t, d } = show!, on = calm ? 1 : smooth(0, .16, t), off = smooth(d - .16, d, t), a = on * (1 - off), cx = W / 2, my = y + h * .5 - 12 * U, mm = sizeText(i, calm ? 1 : smooth(.16, .62, t)), L = i.len * k * LONG; if (a <= 0) return;
  g.save(); g.globalAlpha = a; if (i.grade > 1 && !calm) { g.save(); g.translate(cx, my); g.rotate(t * .25); for (let q = 0; q < 12; q++) { g.rotate(TAU / 12); g.beginPath(); g.moveTo(0, 0); g.lineTo(-34 * U, -330 * U); g.lineTo(34 * U, -330 * U); g.closePath(); g.fillStyle = 'rgba(255,226,150,.26)'; g.fill(); } g.restore(); } // とんでもなく大きいときだけ、後ろに光がさす
  g.translate(cx, my); g.scale(lerp(.94, 1, on), lerp(.94, 1, on)); g.translate(-cx, -my); tissue(x, y, w, h);
  if (SIZES[i.grade]) text(SIZES[i.grade], cx, y + 24 * U, (i.grade > 1 ? 23 : 19) * U, '#c2561c', 'center', BIG, 400);
  const x0 = cx - L / 2, yy = y + h - 68 * U, u = k * LONG * (i.cm ? 10 * i.len / i.cm : 10 / MM); g.beginPath(); g.moveTo(x0, yy); g.lineTo(x0 + L, yy); for (let q = 0; q * u <= L + 1; q++) { g.moveTo(x0 + q * u, yy - 5 * U); g.lineTo(x0 + q * u, yy + 5 * U); } g.lineCap = 'round'; stroke(2 * U, '#d9b9a2');
  text(show!.record ? `${mm}　これまでで一番長い` : mm, cx, yy + 21 * U, 18 * U, '#3a1d12', 'center', BIG, 400); text(`${i.whole ? 'まるごと' : 'つながったまま'}　+${yen(points(i))}点`, cx, yy + 47 * U, 17 * U, '#c2561c', 'center', BIG, 400); g.restore();
  if (i.grade && !calm) for (let q = 0; q < 7 * i.grade; q++) { const b = q * 2.4, p = smooth(.05, .7, t), z = (1 - smooth(.5, 1.3, t)) * a, R = (90 + (q * 37) % 90) * p * U, X = cx + Math.cos(b) * R * 1.25, Y = my + Math.sin(b) * R * .8, n = (5 + q % 4 * 2) * z * U; g.beginPath(); g.moveTo(X, Y - n); g.quadraticCurveTo(X, Y, X + n, Y); g.quadraticCurveTo(X, Y, X, Y + n); g.quadraticCurveTo(X, Y, X - n, Y); g.quadraticCurveTo(X, Y, X, Y - n); g.fillStyle = q % 3 ? '#ffc65a' : '#ff9468'; g.fill(); }
};
const tissue = (x: number, y: number, w: number, h: number) => { g.beginPath(); g.moveTo(x + 4, y + 2); g.quadraticCurveTo(x + w * .3, y - 3, x + w * .55, y + 2); g.quadraticCurveTo(x + w * .8, y + 5, x + w - 2, y); g.quadraticCurveTo(x + w + 3, y + h * .5, x + w - 1, y + h - 2); g.quadraticCurveTo(x + w * .6, y + h + 4, x + w * .35, y + h - 1); g.quadraticCurveTo(x + w * .15, y + h - 3, x, y + h); g.quadraticCurveTo(x - 3, y + h * .5, x + 4, y + 2); g.closePath(); g.save(); g.translate(2, 4); g.fillStyle = 'rgba(70,40,48,.2)'; g.fill(); g.restore(); g.fillStyle = '#fffdf8'; g.fill(); g.beginPath(); g.moveTo(x + w * .5, y + 4); g.lineTo(x + w * .5, y + h - 4); stroke(1.2, 'rgba(180,160,150,.22)'); };
const icon = (k: number, x: number, y: number, u: number) => { g.save(); g.translate(x, y); g.scale(u, u); g.lineCap = 'round'; g.lineJoin = 'round';
  if (k === 0) { g.rotate(.5); g.fillStyle = '#ff8a5c'; round(-7, -21, 14, 13, 6); g.fill(); g.fillStyle = '#d6f3f8'; round(-5, -9, 10, 21, 3); g.fill(); g.fillStyle = '#3cb6da'; g.fillRect(-5, 0, 10, 11); g.beginPath(); g.moveTo(-4, 12); g.lineTo(0, 20); g.lineTo(4, 12); g.fillStyle = '#d6f3f8'; g.fill(); }
  if (k === 1) { g.rotate(.6); g.lineWidth = 5; g.strokeStyle = '#f3cd85'; g.beginPath(); g.moveTo(0, -10); g.lineTo(0, 14); g.quadraticCurveTo(0, 20, 6, 19); g.stroke(); g.fillStyle = '#fffaf0'; for (const [a, b, r] of [[0, -15, 8], [-5, -12, 5], [5, -12, 5], [0, -20, 5]]) { g.beginPath(); g.arc(a, b, r, 0, TAU); g.fill(); } }
  if (k === 2) { g.lineWidth = 7; g.strokeStyle = '#36b5b0'; g.beginPath(); g.moveTo(11, -20); g.quadraticCurveTo(0, -18, 0, -4); g.stroke(); g.beginPath(); g.moveTo(-5, -5); g.quadraticCurveTo(-5, 6, -16, 14); g.quadraticCurveTo(0, 20, 16, 14); g.quadraticCurveTo(5, 6, 5, -5); g.closePath(); g.fillStyle = '#ff8a5c'; g.fill(); }
  if (k === 3) { g.rotate(.5); for (const d of [-1, 1]) { g.beginPath(); g.moveTo(d * 2.5, -19); g.quadraticCurveTo(d * 10, -2, d * 2, 19); stroke(5, d < 0 ? '#cdeeea' : '#8fc7c9'); } }
  if (k === 4) { g.rotate(.6); g.beginPath(); g.moveTo(0, -14); g.lineTo(0, 14); stroke(4, '#bfe3e0'); g.fillStyle = '#fffaf0'; for (const y of [-15, 15]) { g.beginPath(); g.ellipse(0, y, 5, 8, 0, 0, TAU); g.fill(); } }
  if (k === 5) { g.rotate(.7); g.beginPath(); g.moveTo(-6, -8); g.lineTo(-14, -24); g.lineTo(14, -24); g.lineTo(6, -8); g.closePath(); g.fillStyle = 'rgba(255,226,140,.75)'; g.fill(); g.fillStyle = '#ffb23e'; round(-8, -10, 16, 8, 3); g.fill(); g.fillStyle = '#cdeeea'; round(-5, -2, 10, 23, 4); g.fill(); }
  g.restore(); };
const drawDepth = (x: number, y: number, h: number) => { reel.mark(AIR); // どこまで来たか。上が耳の口、下がつきあたり。見つけて残したものは、その深さに点で残る
  const at = (z: number) => y + clamp(z / above.END, 0, 1) * h, now = at(!turn && here ? here.z : above.cam.z), free = at(above.next()?.z ?? above.END); g.lineCap = 'round';
  g.beginPath(); g.moveTo(x, y); g.lineTo(x, y + h); stroke(13, 'rgba(6,40,50,.78)'); g.beginPath(); g.moveTo(x, y); g.lineTo(x, Math.max(y, now)); stroke(6, '#e8a98f'); g.beginPath(); g.moveTo(x, free); g.lineTo(x, y + h); stroke(6, 'rgba(20,10,16,.55)');
  for (const i of above.items) if (i.where === 'wall' && (i.found || carry('light'))) { g.beginPath(); g.arc(x, at(i.z), i.kind === 'big' ? 5.5 : 2.6, 0, TAU); g.fillStyle = '#ffd27a'; g.fill(); }
  g.beginPath(); g.moveTo(x + 9, now); g.lineTo(x + 18, now - 6); g.lineTo(x + 18, now + 6); g.closePath(); g.lineJoin = 'round'; stroke(3, 'rgba(34,20,30,.6)'); g.fillStyle = '#fff3df'; g.fill();
};
const chevron = (x: number, y: number, r: number, way: number, c: string, w: number) => { g.beginPath(); g.moveTo(x - r, y + way * r * .5); g.lineTo(x, y - way * r * .5); g.lineTo(x + r, y + way * r * .5); g.lineCap = g.lineJoin = 'round'; stroke(w, c); };
const drawMove = (x0: number, y0: number, bw: number) => { // 進むボタン。いつ進むかは遊ぶ人が決めるので、見た目はいつも同じにする。横長の画面では、穴の右に置く
  const h = 50 * U, y = y0 - h - 12 * U, wn = 100 * U, wf = 158 * U, gap = 10 * U, x = W > bw * 1.6 ? W / 2 + 205 * above.S : x0 + (bw - wn - gap - wf) / 2, X = x + wn + gap, moving = above.walking, c = '#fff3df';
  if (above.cam.z > 3) { round(x, y + 4 * U, wn, h - 8 * U, 21 * U); g.fillStyle = '#324346'; g.fill(); stroke(2, c); chevron(x + 22 * U, y + h / 2, 7 * U, -1, c, 3.4 * U); text('手前へ', x + 63 * U, y + h / 2 + 1, 15 * U, c, 'center', FONT, 900); if (!moving) ui.push({ id: 'near', x: x - 2, y: y - 4, w: wn + 4, h: h + 10 }); }
  if (above.ahead() !== null || moving > 0) { round(X, y, wf, h, 25 * U); g.fillStyle = '#283d41'; g.fill(); stroke(3, c); for (const o of [5, -7]) chevron(X + 36 * U, y + h / 2 + o * U, 9 * U, 1, c, 4 * U); text('奥へ', X + 95 * U, y + h / 2 + 1, 20 * U, c, 'center', FONT, 900); if (!moving) ui.push({ id: 'far', x: X - 4, y: y - 6, w: wf + 8, h: h + 14 }); }
};
const drawUI = () => { g.setTransform(DPR, 0, 0, DPR, 0, 0); reel.mark(HEAD); spots = [];
  ui = []; const hh = 104 * U, y0 = H - hh, bw = Math.min(W, 460 * U), x0 = (W - bw) / 2, e = phase === 'end' ? smooth(1, 1.6, endT) : 0, cross = mode !== 'above' && !turn;
  g.font = `400 ${17 * Math.min(1.1, U)}px ${BIG}`; g.textAlign = 'left'; g.textBaseline = 'middle'; g.lineJoin = 'round'; g.lineWidth = 6; g.strokeStyle = 'rgba(34,20,30,.72)'; g.strokeText('ミミホリ', 16, 31); text('ミミホリ', 16, 31, 17 * Math.min(1.1, U), '#fff3df', 'left', BIG, 400);
  const btn = (x: number, id: ButtonId, draw: (x: number, y: number) => void) => { g.beginPath(); g.arc(x, 31, 21, 0, TAU); g.fillStyle = 'rgba(6,40,50,.72)'; g.fill(); g.strokeStyle = '#fff3df'; g.lineWidth = 2.4; g.lineCap = 'round'; g.lineJoin = 'round'; draw(x, 31); ui.push({ id, x: x - 24, y: 7, w: 48, h: 48 }); };
  btn(W - 34, 'sound', (x, y) => { g.beginPath(); g.moveTo(x - 9, y - 3); g.lineTo(x - 5, y - 3); g.lineTo(x, y - 8); g.lineTo(x, y + 8); g.lineTo(x - 5, y + 3); g.lineTo(x - 9, y + 3); g.closePath(); g.stroke(); g.beginPath(); if (snd.on) { g.arc(x + 2, y, 5, -.9, .9); g.moveTo(x + 7.5, y - 7); g.arc(x + 2, y, 9.5, -.9, .9); } else { g.moveTo(x + 4, y - 4); g.lineTo(x + 11, y + 4); g.moveTo(x + 11, y - 4); g.lineTo(x + 4, y + 4); } g.stroke(); });
  btn(W - 84, 'again', (x, y) => { g.beginPath(); g.arc(x, y, 8, -1, 3.9); g.stroke(); g.beginPath(); g.moveTo(x + 4.5, y - 13); g.lineTo(x + 5, y - 6.5); g.lineTo(x - 2, y - 6); g.stroke(); });
  const lx = 22 + 86 * Math.min(1.1, U), lg = Math.min(42, (W - 124 - lx) / (LEVELS.length - 1)), lr = Math.min(16, lg / 2 - 1.5); LEVELS.forEach((q, n) => { const k = n + 1, x = lx + n * lg, on = k === level, shut = !opened(k); g.beginPath(); g.arc(x, 31, lr, 0, TAU); g.fillStyle = on ? '#fff0d4' : 'rgba(6,40,50,.72)'; g.fill(); stroke(on ? 3 : 2, on ? '#ffb23e' : shut ? 'rgba(255,243,223,.35)' : '#fff3df'); if (shut) { g.beginPath(); g.arc(x, 28.5, 3.6, Math.PI, 0); g.lineTo(x + 3.6, 31); g.moveTo(x - 3.6, 28.5); g.lineTo(x - 3.6, 31); stroke(2, 'rgba(255,243,223,.55)'); g.fillStyle = 'rgba(255,243,223,.55)'; round(x - 6, 30.5, 12, 8.5, 2); g.fill(); } else text(String(k), x, 32, Math.min(16, lr * 1.25), on ? '#3a1d12' : '#fff3df', 'center', BIG, 400); const hi = tops[k] ?? highs[k]; if (hi) { const tight = lg < 34, y = tight && n % 2 ? 66 : 55, x = lx + n * lg + (tight && !n ? 15 : 0); g.font = `900 10px ${FONT}`; g.lineWidth = 4; g.strokeStyle = 'rgba(34,20,30,.72)'; g.strokeText(yen(hi), x, y); text(yen(hi), x, y, 10, '#ffd27a', 'center', FONT, 900); } ui.push({ id: `lv${k}`, x: x - lg / 2, y: 7, w: lg, h: 48 }); }); // レベル。取り終えると、次の錠が外れる。下の数字は、いちばん高い点
  if (e < 1) { g.globalAlpha = 1 - e; if (tray.length) { const s = `${yen(total())}点`; g.font = `400 ${17 * U}px ${BIG}`; g.textAlign = 'right'; g.lineWidth = 6; g.strokeStyle = 'rgba(34,20,30,.72)'; g.strokeText(s, W - 16, 72); text(s, W - 16, 72, 17 * U, '#fff3df', 'right', BIG, 400); } const t = sheet(); tissue(t.x, t.y, t.s, t.s); tray.forEach((i, n) => { const q = slot(i); g.save(); g.translate(q.x, q.y); g.rotate(i.kind !== 'flake' ? 0 : (n * 2.4) % 1 - .5); piece(i, small(i) * U); g.restore(); });
    if (phase === 'play') { const y = t.y + t.s + 7; round(t.x, y, t.s, 24, 12); g.fillStyle = 'rgba(6,40,50,.78)'; g.fill(); text(`あと ${above.rest().length + above.held().length}`, t.x + t.s / 2, y + 13, 14, '#ffd27a', 'center');
      if (cross) { const by = y + 34; round(t.x, by, t.s, 34, 17); g.fillStyle = 'rgba(6,40,50,.78)'; g.fill(); stroke(2, 'rgba(255,243,223,.8)'); g.beginPath(); g.moveTo(t.x + 22, by + 9); g.lineTo(t.x + 14, by + 17); g.lineTo(t.x + 22, by + 25); g.lineCap = 'round'; stroke(2.6, '#fff3df'); text('上から', t.x + t.s / 2 + 9, by + 18, 14, '#fff3df', 'center'); ui.push({ id: 'back', x: t.x - 4, y: by - 6, w: t.s + 8, h: 46 }); } drawDepth(t.x + 14, y + 78, Math.min(118 * U, y0 - y - 92 - 46 * U)); } g.globalAlpha = 1; }
  if (phase !== 'play' || e >= 1) reel.mark(AIR); if (phase === 'play' && mode === 'above' && !turn && !packing && !picking) drawMove(x0, y0, bw);
  for (const q of gains) { const a = 1 - smooth(.7, 1.2, q.t); g.globalAlpha = a; g.lineJoin = 'round'; g.lineWidth = 6; g.strokeStyle = 'rgba(34,20,30,.72)'; g.font = `400 ${18 * U}px ${BIG}`; g.textAlign = 'center'; g.textBaseline = 'middle'; const y = q.y - 24 - (calm ? 0 : 34 * smooth(0, 1.2, q.t)); g.strokeText(q.s, q.x, y); text(q.s, q.x, y, 18 * U, '#ffd27a', 'center', BIG, 400); g.globalAlpha = 1; }
  if (show) drawShow();
  for (const f of fly) { if (hero(f.i)) { const v = showAt(), m = v.y + v.h * .5 - 12 * U, q = slot(f.i), up = f.wait > 0 ? calm ? 1 : smooth(0, .22, show ? show.t : 9) : 1, k = smooth(0, 1, f.t), s = lerp(lerp(side.S / LONG, v.k, up), small(f.i) * U, k), hop = f.wait > 0 && !calm ? Math.sin(smooth(.12, .42, show?.t ?? 9) * Math.PI) * .07 : 0; g.save(); g.translate(lerp(lerp(f.x, W / 2, up), q.x, k), lerp(lerp(f.y, m, up), q.y, k) - Math.sin(k * Math.PI) * 30); g.rotate((1 - up) * TAU / 4); piece(f.i, s * (1 + hop)); g.restore(); continue; }
    const k = smooth(0, 1, f.t), q = slot(f.i), big = f.i.kind === 'big', s = lerp(f.i.kind === 'film' ? (f.i.big ?? film.S) / THIN : big ? side.S / LONG : 1.25 * above.S, small(f.i) * U, k); g.save(); g.translate(lerp(f.x, q.x, k), lerp(f.y, q.y, k) - Math.sin(k * Math.PI) * 46); g.rotate(f.i.kind === 'film' ? Math.sin(k * 3) * .4 : big ? (1 - k) * TAU / 4 : k * 5); piece(f.i, s * (1 + Math.sin(k * Math.PI) * .2)); g.restore(); }
  // 道具の台
  reel.mark(FOOT); g.save(); g.translate(0, e * (hh + 60)); g.fillStyle = '#0a333d'; g.fillRect(0, y0, W, hh + 80); g.fillStyle = '#1b6a70'; g.fillRect(0, y0, W, 3);
  const m = 8 * U, tools = kit(), pw = (bw - m * (tools.length + 1)) / tools.length, py = y0 + 34 * U, ph = 62 * U; text(hintT > 0 ? hint : above.dam.on && mode === 'above' && !turn && above.dam.pile() ? ['ぬらすと、まわりのものとくっついて、かたまりになる', 'なでると、まとめてすくえる。穴の外へ運ぶ', '近づけると、続けて吸いこむ', 'なでると、まとめてはさめる。穴の外へ運ぶ'][tool] ?? '' : above.dam.front && mode === 'above' && !turn && above.blocked() ? '大物が、つかえている。気になるほうに、ふれる' : mode === 'film' && !turn && tool === 2 && has('hold') ? '浮いた端に吸いつけて引く。離しても残る' : HELP[(turn ? turn.dir > 0 && turn.i.kind === 'sheet' : mode === 'film') ? wound(turn ? turn.i : here) ? 'tube' : 'film' : turn?.dir! > 0 || mode === 'side' ? side.own ? side.own : side.twin ? 'twin' : side.bent ? 'bent' : 'side' : 'above'][tool], W / 2, y0 + 19 * U, 13.5 * U, hintT > 0 ? '#ffd27a' : '#d3efec', 'center');
  tools.forEach((i, n) => { const name = NAMES[i], x = x0 + m + n * (pw + m), on = tool === i, tip = nudgeT > 0 && nudge === i && !on; round(x, py + (on ? 0 : 3), pw, ph - (on ? 0 : 3), 16 * U); g.fillStyle = on ? '#fff0d4' : '#15525b'; g.fill(); const ix = x + pw / 2, iy = py + 24 * U; if (on) { stroke(3, '#ffb23e'); g.beginPath(); g.arc(ix, iy, 18 * U, 0, TAU); g.fillStyle = '#0f454e'; g.fill(); } else if (tip) stroke(2 + 3 * Math.abs(Math.sin(clock * 5)), '#ffd27a'); icon(i, ix, iy, .64 * U); mine().filter(q => q.tool === i).forEach((_, q) => star(x + pw - (11 + q * 13) * U, py + 11 * U, 6 * U)); // 星: 強化した数
    text(i ? name : `液 あと${tank}`, x + pw / 2, py + 51 * U, Math.min(12.5 * U, (pw - 8) / (i ? name.length : 5)), on ? '#3a1d12' : i || tank ? '#e2f5f2' : '#ff9468', 'center', FONT, 900); if (phase === 'play') ui.push({ id: i, x, y: py - 4, w: pw, h: ph + 12 }); });
  g.restore(); if (e > 0) { if (ledger) drawLedger(e); else result(e); } if (picking) { spots = []; drawPick(); } else if (packing) drawPack(); placeShare();
};
// 共有。スマホの共有画面や、投稿の画面は、ページの本物のボタンを押したときにしか開けない。絵の上に、見えない本物のボタンを重ねる
const HOME = 'https://sena-m09.github.io/mimi-hori/', el = <T extends HTMLElement>(id: string) => document.getElementById(id) as T, card = el<HTMLDialogElement>('card'), words = el<HTMLTextAreaElement>('words'), copied = el('copied'), REAL = { share: el('share'), x: el('quick-x'), line: el('quick-line'), copy: el('quick-copy') }; let spots: Button[] = [], placed = '', asking = false, copyT = 0; // REAL: 重ねる本物のボタン、spots: それを置く所、copyT: 「コピーした」を見せる残りの時間
const brag = () => `耳垢${yen(grand())}点分を掃除！\n#ミミホリ`, post = () => `${brag()}\n${HOME}`; // post: アドレスまで入れた文。つなぎ方を相手のアプリに任せると、ハッシュタグとアドレスがくっつくことがあるので、改行で分けて1つの文で渡す
const aim = (x: HTMLElement, line: HTMLElement) => { (x as HTMLAnchorElement).href = `https://x.com/intent/tweet?text=${encodeURIComponent(post())}`; (line as HTMLAnchorElement).href = `https://social-plugins.line.me/lineit/share?url=${encodeURIComponent(HOME)}&text=${encodeURIComponent(brag())}`; }; // 押す前に、投稿の画面の行き先を入れておく
const placeShare = () => { const at = spots.length ? spots.map(b => [b.id, b.x, b.y, b.w, b.h].join()).join() + grand() : ''; if (at === placed) return; placed = at; const r = cv.getBoundingClientRect(); for (const [id, e] of Object.entries(REAL)) { const b = spots.find(b => b.id === id); e.hidden = !b; if (b) Object.assign(e.style, { left: `${r.left + b.x}px`, top: `${r.top + b.y}px`, width: `${b.w}px`, height: `${b.h}px` }); } if (spots.length) aim(REAL.x, REAL.line); };
const openCard = () => { words.value = post(); copied.textContent = ''; aim(el('to-x'), el('to-line')); if (!card.open) card.showModal(); }; // 端末の共有画面が使えないとき。投稿の画面を開くか、文を写す
const share = async () => { if (asking) return; snd.start(); snd.pick(); if (!navigator.share) { openCard(); return; } asking = true; try { await navigator.share({ text: post() }); } catch (e) { if ((e as Error).name !== 'AbortError') openCard(); } finally { asking = false; } }; // AbortError: 遊んだ人が、共有をやめた
const pickText = () => { words.focus(); words.select(); copied.textContent = '文を選びました。長押しか Ctrl+C でコピーできます'; };
REAL.share.onclick = () => { void share(); }; REAL.x.onclick = REAL.line.onclick = () => { snd.start(); snd.pick(); }; card.onkeydown = e => { e.stopPropagation(); }; // 文の欄で打った文字で、ゲームが動かないようにする
REAL.copy.onclick = async () => { snd.start(); snd.pick(); try { await navigator.clipboard.writeText(post()); copyT = 2.5; live.textContent = ''; live.textContent = '共有の文をコピーした'; } catch { openCard(); pickText(); } }; // 写せない環境では、文を出して、手で写せるようにする
el('copy').onclick = async () => { try { await navigator.clipboard.writeText(words.value); copied.textContent = 'コピーしました'; } catch { pickText(); } };
el('shut').onclick = () => { card.close(); };
const star = (x: number, y: number, r: number) => { g.beginPath(); for (let i = 0; i < 10; i++) { const a = i * TAU / 10 - TAU / 4, q = i % 2 ? r * .48 : r; g.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); } g.closePath(); g.lineJoin = 'round'; stroke(2.5, '#8a4a12'); g.fillStyle = '#ffc65a'; g.fill(); };
const drawPick = () => { // レベルを取り終えたあと。強化を1つ選ぶ
  ui = ui.filter(b => b.id === 'sound'); const cw = Math.min(W - 24, 440 * U), X = (W - cw) / 2, list = offers(), own = mine(), head = 78 * U + (own.length ? 34 * U : 0), foot = 72 * U, gap = 8 * U, n = list.length, rh = Math.min(96 * U, (H - 76 - foot - head - gap * (n - 1)) / n), k = Math.min(U, rh / 74), h = head + n * rh + gap * (n - 1) + foot, y0 = H - 12 - h, top = y0 + head; // 中身の分だけの高さにして、上に耳を見せる
  g.fillStyle = 'rgba(44,28,34,.4)'; g.fillRect(0, 62, W, H); round(X, y0, cw, h, 26 * U); g.fillStyle = '#fff0d4'; g.fill();
  text(phase === 'end' && path.done === level && after(level) ? `レベル${after(level)}が開いた` : path.clear.length === LEVELS.length ? 'ぜんぶのレベルを取り終えた' : '取り終えたごほうび', W / 2, y0 + 27 * U, 20 * U, '#3a1d12', 'center', BIG, 400); text(own.length < OFFERS.length ? '道具を1つ強化する。残りも、あとで選べる' : '道具を1つ強化する', W / 2, y0 + 55 * U, 13.5 * U, '#6a4433', 'center', FONT, 900);
  own.forEach((q, i) => { const w = 34 * U, x = W / 2 + (i - (own.length - 1) / 2) * w; g.beginPath(); g.arc(x, y0 + 86 * U, 14 * U, 0, TAU); g.fillStyle = '#15525b'; g.fill(); icon(q.tool, x, y0 + 86 * U, .5 * U); star(x + 11 * U, y0 + 77 * U, 4.5 * U); }); // もう持っているもの
  list.forEach((q, i) => { const x = X + 14, w = cw - 28, y = top + i * (rh + gap), on = cand === q.id, tx = x + 66 * k, room = w - 76 * k; round(x, y, w, rh, 16 * U); g.fillStyle = on ? '#0f454e' : '#fffaf0'; g.fill(); stroke(on ? 3.4 : 2, on ? '#ffb23e' : '#0f454e'); g.beginPath(); g.arc(x + 34 * k, y + rh / 2, 24 * k, 0, TAU); g.fillStyle = '#15525b'; g.fill(); icon(q.tool, x + 34 * k, y + rh / 2, .86 * k); star(x + 53 * k, y + rh / 2 - 17 * k, 7 * k);
    text(q.name, tx, y + rh / 2 - 13 * k, 17 * k, on ? '#fff3df' : '#3a1d12', 'left', FONT, 900);
    text(q.what, tx, y + rh / 2 + 12 * k, Math.min(13 * k, room / q.what.length), on ? '#cfeeea' : '#6a4433', 'left'); ui.push({ id: `up${q.id}`, x, y, w, h: rh }); });
  const go = y0 + h - 58 * U, ok = !!cand; round(W / 2 - 105 * U, go, 210 * U, 46 * U, 23 * U); g.fillStyle = ok ? '#c2561c' : '#dcc9a8'; g.fill(); text(ok ? 'これにする' : '1つ選ぶ', W / 2, go + 24 * U, 17 * U, ok ? '#fffaf0' : '#a08a6c', 'center', FONT, 900); if (ok) ui.push({ id: 'take', x: W / 2 - 110 * U, y: go - 5, w: 220 * U, h: 56 * U });
};
let shadow: { c: HTMLCanvasElement; p: Plug } | null = null; // 大物の影絵
const drawPack = () => { // レベルを始める前。もちものを選ぶ。頭に膜をかぶった大物がいるレベルでは、その影絵も見せる
  ui = ui.filter(b => b.id === 'sound' || typeof b.id === 'string' && b.id.startsWith('lv')); const cw = Math.min(W - 24, 440 * U), X = (W - cw) / 2, most = rule().bag!, seen = !!rule().sheets?.some(q => q.cap), sh = Math.min(200 * U, (H - 76) * .29), head = (seen ? 64 * U + sh : 32 * U) + 30 * U, foot = 72 * U, gap = 9 * U, n = ITEMS.length, rh = Math.min(92 * U, (H - 76 - foot - head - 48 * U - gap * (n - 1)) / n), k = Math.min(U, rh / 74), h = head + 48 * U + n * rh + gap * (n - 1) + foot, y0 = H - 12 - h, ty = y0 + head; // 中身の分だけの高さにして、上にこのレベルの耳を見せる
  g.fillStyle = 'rgba(44,28,34,.3)'; g.fillRect(0, 62, W, H); round(X, y0, cw, h, 26 * U); g.fillStyle = '#fff0d4'; g.fill(); if (seen) drawShadow(X, y0 + 46 * U, cw, sh);
  text(seen ? 'いちばん奥の大物' : `レベル${level}　${rule().name}`, W / 2, y0 + 26 * U, 18 * U, '#3a1d12', 'center', BIG, 400);
  text(bag.length < most ? `持っていくものを、${most}つまで選ぶ` : 'これで行く', W / 2, ty, 15.5 * U, '#c2561c', 'center', BIG, 400); text('液、耳かき、吸引、ピンセットは、いつも使える', W / 2, ty + 22 * U, 12 * U, '#6a4433', 'center');
  ITEMS.forEach((q, i) => { const x = X + 14, w = cw - 28, y = ty + 40 * U + i * (rh + gap), on = bag.includes(q.id), tx = x + 66 * k; round(x, y, w, rh, 16 * U); g.fillStyle = on ? '#0f454e' : '#fffaf0'; g.fill(); stroke(on ? 3.4 : 2, on ? '#ffb23e' : '#0f454e'); g.beginPath(); g.arc(x + 34 * k, y + rh / 2, 24 * k, 0, TAU); g.fillStyle = '#15525b'; g.fill(); icon(q.tool, x + 34 * k, y + rh / 2, .86 * k); text(q.name, tx, y + rh / 2 - 13 * k, 17 * k, on ? '#fff3df' : '#3a1d12', 'left', FONT, 900); text(q.what, tx, y + rh / 2 + 12 * k, Math.min(13 * k, (w - 76 * k) / q.what.length), on ? '#cfeeea' : '#6a4433', 'left'); ui.push({ id: `kit${i}`, x, y, w, h: rh }); });
  const go = y0 + h - 60 * U; round(W / 2 - 105 * U, go, 210 * U, 46 * U, 23 * U); g.fillStyle = '#c2561c'; g.fill(); text(bag.length ? '始める' : '何も持たずに始める', W / 2, go + 24 * U, 17 * U, '#fffaf0', 'center', FONT, 900); ui.push({ id: 'start', x: W / 2 - 110 * U, y: go - 5, w: 220 * U, h: 58 * U });
};
const drawShadow = (X: number, sy: number, cw: number, sh: number) => { // 影絵と、材質の見分け方。下の端の高さを返す
  const P = PLUGS.at(-1)!; tissue(X + 14, sy, cw - 28, sh);
  if (shadow?.p !== P) { const c = document.createElement('canvas'); c.width = 1360; c.height = 520; shadow = { c, p: P }; const was = g, s = side.make(P, 0), ns = s.node.map((n, k) => ({ ...n, step: k < s.link.length ? 24 : 0, link: s.link[k] }) as PieceNode); g = c.getContext('2d')!; g.setTransform(2, 0, 0, 2, 680, 260); side.drawWax(side.laid(ns, (ns.length - 1) * 24 + 14), ns.map(n => ({ ...n.link, pull: 0 }))); g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = 'source-atop'; g.fillStyle = 'rgba(58,36,42,.5)'; g.fillRect(0, 0, 1360, 520); g.globalCompositeOperation = 'source-over'; g = was; }
  const k = Math.min((cw - 44) / 680, (sh - 8) / 200); g.drawImage(shadow.c, W / 2 - 340 * k, sy + sh / 2 - 130 * k, 680 * k, 260 * k); const ly = sy + sh + 18 * U, list: [string, string][] = [['#b89a68', '乾いた所'], ['#a3611f', 'ねばる所'], ['#2f1d1c', '黒いこぶ'], ['#f3cd7c', '頭に薄い膜']], lw = (cw - 24) / 4; list.forEach(([c, t], n) => { const x = X + 12 + lw * (n + .5); g.beginPath(); g.arc(x - 34 * U, ly, 5 * U, 0, TAU); g.fillStyle = c; g.fill(); text(t, x + 5 * U, ly + 1, 11.5 * U, '#6a4433', 'center'); });
  return ly;
};
const drawLedger = (e: number) => { // 総合の点と、レベルごとの内訳。ここから、はじめからやり直すか、共有する
  const h = Math.min(H * .84, 640 * U), y = H - h * e, cw = Math.min(W - 36, 460), X = (W - cw) / 2, l = legs(), done = full5(), k = calm ? 1 : smooth(.15, 1.3, ledgerT); g.fillStyle = '#fff0d4'; round(0, y, W, h + 60, 28 * U); g.fill();
  text(done ? '5つの耳の総合' : '5つの耳の総合（とちゅう）', W / 2, y + 28 * U, 18 * U, '#3a1d12', 'center', BIG, 400); text(`${yen(Math.round(grand() * k))}点`, W / 2, y + 66 * U, 36 * U, '#c2561c', 'center', BIG, 400);
  text(record ? '総合の最高点こうしん！' : tour.best ? `総合の最高 ${yen(tour.best)}点` : 'ぜんぶのレベルを取り終えると、記録に残る', W / 2, y + 97 * U, 13.5 * U, '#8a5a3a', 'center', FONT, 900);
  const top = y + 116 * U, quick = full5(), foot = (quick ? 196 : 134) * U, rh = (h - 116 * U - foot) / l.length, low = l.reduce((a, q, i) => q?.p !== undefined && (a < 0 || q.p < l[a]!.p!) ? i : a, -1), many = l.filter(q => q?.p !== undefined).length > 1;
  l.forEach((q, i) => { const cy = top + rh * (i + .5), a = calm ? 1 : smooth(.2 + i * .15, .5 + i * .15, ledgerT), hot = many && i === low && q!.p! < .97; g.globalAlpha = .2 + .8 * a; round(X, cy - rh / 2 + 3, cw, rh - 6, 13 * U); g.fillStyle = hot ? '#ffe2ae' : '#fffaf0'; g.fill(); if (hot) stroke(2.4, '#ffb23e');
    g.beginPath(); g.arc(X + 22 * U, cy, 13 * U, 0, TAU); g.fillStyle = '#0f454e'; g.fill(); text(`${i + 1}`, X + 22 * U, cy + 1, 15 * U, '#fff3df', 'center', BIG, 400); const tx = X + 44 * U, ex = X + cw - 12 * U; text(LEVELS[i].name, tx, cy - 9 * U, 14.5 * U, '#3a1d12', 'left', FONT, 900); text(q ? yen(q.n) : 'まだ', ex, cy - 9 * U, 17 * U, q ? '#c2561c' : '#a58c7c', 'right', FONT, 900);
    const bw = hot ? ex - tx - 118 * U : ex - tx - 44 * U; round(tx, cy + 7 * U, bw, 7 * U, 3.5 * U); g.fillStyle = '#ead7b4'; g.fill(); if (q?.p) { round(tx, cy + 7 * U, Math.max(7 * U, bw * q.p * a), 7 * U, 3.5 * U); g.fillStyle = '#d98a34'; g.fill(); } text(`${hot ? 'いちばん伸ばせる ' : ''}${q?.p !== undefined ? `${Math.floor(q.p * 100)}%` : q ? '前の記録' : ''}`, ex, cy + 11 * U, (hot || q?.p !== undefined ? 11.5 : 9.5) * U, '#6a4433', 'right', FONT, 900); g.globalAlpha = 1; });
  text('棒は、取れる最高の点までの割合。やり直したら、良いほうを数える', W / 2, y + h - foot + 12 * U, Math.min(11.5 * U, (W - 24) / 31), '#6a4433', 'center');
  const bw = Math.min(180 * U, (W - 42) / 2), bh = 50 * U, yy = y + h - 106 * U, miss = l.findIndex(q => !q) + 1, go: [ButtonId, string][] = [['tour', 'はじめからやり直す'], miss ? [`lv${miss}`, `レベル${miss}へ`] : ['share', '共有する']]; // まだのレベルがあれば、共有の代わりに、そこへ行けるようにする
  go.forEach(([id, name], n) => { const x = W / 2 + (n - 1) * (bw + 10 * U) + 5 * U, b = { id, x: x - 4, y: yy - 6, w: bw + 8, h: bh + 12 }; round(x, yy, bw, bh, 25 * U); g.fillStyle = n ? '#c2561c' : '#fffaf0'; g.fill(); if (!n) stroke(2.5, '#0f454e'); text(name, x + bw / 2, yy + bh / 2 + 1, Math.min(16 * U, (bw - 20) / name.length), n ? '#fffaf0' : '#0f454e', 'center', FONT, 900); if (e < 1) return; if (id === 'share') spots.push(b); else ui.push(b); });
  if (quick) { const all = 2 * bw + 10 * U, gap = 8 * U, w = (all - 2 * gap) / 3, y1 = yy - 64 * U; ([['x', 'Xで投稿', '#1d1a1c'], ['line', 'LINEで送る', '#05803a'], ['copy', copyT > 0 ? 'コピーした' : 'コピー', copyT > 0 ? '#8a4a12' : '#0f454e']] as [ButtonId, string, string][]).forEach(([id, name, c], n) => { const x = W / 2 - all / 2 + n * (w + gap); round(x, y1, w, 48 * U, 16 * U); g.fillStyle = c; g.fill(); text(name, x + w / 2, y1 + 25 * U, Math.min(15 * U, (w - 10) / 5.6), '#fffaf0', 'center', FONT, 900); if (e >= 1) spots.push({ id, x: x - gap / 2, y: y1 - 4, w: w + gap, h: 48 * U + 8 }); }); } // 1回押せば、投稿の画面が開くか、文を写せる
  const back = `レベル${level}の結果を見る`, ly = yy + bh + 26 * U, lw = back.length * 13.5 * U; text(back, W / 2, ly, 13.5 * U, '#0f454e', 'center', FONT, 900); g.beginPath(); g.moveTo(W / 2 - lw / 2, ly + 10 * U); g.lineTo(W / 2 + lw / 2, ly + 10 * U); stroke(1.5, '#0f454e'); if (e >= 1) ui.push({ id: 'sheet', x: W / 2 - lw / 2 - 12, y: yy + bh + 6, w: lw + 24, h: 44 * U });
};
const result = (e: number) => { // 取れたものを、大きい順にティッシュへ並べ、1つずつの点と合計を見せる
  const r = sums ?? tally(), { whole } = r, row = 20 * U, foot = 130 * U + row * 5, h = Math.min(H * .8, 590 * U), y = H - h * e; g.fillStyle = '#fff0d4'; round(0, y, W, h + 60, 28 * U); g.fill(); const cw = Math.min(W - 40, 480), X = (W - cw) / 2, by = y + 86 * U, bh = h - 86 * U - foot, sheets = sheetsIn(), bigs = PLUGS.reduce((a, p) => a + (p.twins?.length ?? 1), 0);
  const from = (n: number) => 2 + n * .35, seen = (n: number) => calm ? 1 : smooth(from(n), from(n) + .3, endT), shown = r.base * (calm ? 1 : smooth(1.1, 1.9, endT)) + r.lines.reduce((a, l, n) => a + l.gain * seen(n), 0); // 土台のあと、ボーナスを1行ずつ足していく
  text(`${[bigs && `大物${bigs}つ`, sheets && `薄いもの${sheets}枚`].filter(Boolean).join('と、')}、${whole ? 'まるごと' : 'ぜんぶ取れた'}`, W / 2, y + 28 * U, 19 * U, '#3a1d12', 'center', BIG, 400); text(`合計 ${yen(Math.round(shown))}点`, W / 2, y + 61 * U, 27 * U, '#c2561c', 'center', BIG, 400); tissue(X, by, cw, bh);
  const all = [...tray].sort((a, b) => span(b) - span(a)), pad = 10, cap = 14 * U, cell = (i: Got) => Math.max(span(i) * k, String(points(i)).length * 7 * U) + pad; let k = 1.5, rows!: Got[][]; for (; k > .2; k -= .03) { rows = [[]]; let x = 0; for (const i of all) { const w = cell(i); if (x + w > cw - 30 && rows.at(-1)!.length) { rows.push([]); x = 0; } rows.at(-1)!.push(i); x += w; } if (rows.reduce((a, r) => a + Math.max(...r.map(tall)) * k + cap + pad, 0) < bh - 12 && span(all[0]) * k < cw - 30) break; }
  const high = (r: Got[]) => Math.max(...r.map(tall)) * k + cap + pad; let ry = by + (bh - rows.reduce((a, r) => a + high(r), 0)) / 2, n = 0; for (const r of rows) { const rh = high(r); let x = (W - r.reduce((a, i) => a + cell(i), 0)) / 2; for (const i of r) { const w = cell(i), p = smooth(1.3 + n * .05, 1.6 + n * .05, endT); n++; if (p > 0) { g.save(); g.translate(x + w / 2, ry + (rh - cap) / 2); g.rotate(((n * 2.4) % 1 - .5) * (i.kind !== 'flake' ? .06 : .7)); piece(i, k * (p + Math.sin(p * Math.PI) * .2)); g.restore(); g.globalAlpha = p; text(yen(points(i)), x + w / 2, ry + rh - cap / 2 - 2, 11 * U, '#8a5a3a', 'center', FONT, 900); g.globalAlpha = 1; } x += w; } ry += rh; }
  [{ name: '取れたもの', note: `ボーナスなしの最高 ${yen(highs[level] ?? r.base)}`, gain: r.base }, ...r.lines.map((l, n) => n || !cleans[level] ? l : { ...l, note: `${l.note}（最高 ${cleans[level]}%）` })].forEach((l, n) => { const at = by + bh + (17 + n * 20) * U, q = n ? seen(n - 1) : 1; g.globalAlpha = n ? .25 + .75 * q : 1; text(l.name, X + 4, at, 13.5 * U, '#3a1d12', 'left', FONT, 900); text(l.note, X + 118 * U, at, 12.5 * U, '#6a4433', 'left'); text(`${n ? '+' : ''}${yen(l.gain)}`, X + cw - 4, at, 14.5 * U, l.gain ? '#c2561c' : '#a58c7c', 'right', FONT, 900); g.globalAlpha = 1; });
  const under = by + bh + row * 5, long = all.filter(i => i.kind === 'big').sort((a, b) => (b.cm ?? 0) - (a.cm ?? 0) || b.mm - a.mm)[0], sheer = Math.max(0, ...all.map(i => i.kind === 'film' ? i.mm ?? 0 : 0)), torn = film.tears + tube.tears; const best2 = `${beat ? '最高点こうしん！' : `最高 ${yen(tops[level] ?? 0)}点`}${before(level) ? `（前の並びでは ${yen(before(level))}点）` : ''}　いちばん長いのは ${long ? sizeText(long) : `${Math.round(sheer)}mm`}${fresh ? '（記録こうしん！）' : ''}`; text(best2, W / 2, under + 25 * U, Math.min(14 * U, (W - 20) / best2.length * 1.12), '#c2561c', 'center', FONT, 900);
  text(!whole && torn ? `薄いものが破れた回数 ${torn}。大きいまま取るほど、点が高い` : whole ? winces ? 'もっとやさしくこすると、ビクッとさせずに取れる' : '割らずに、ぜんぶそのまま取れた' : winces > 1 ? 'やさしくこすると、早くて、まるごと抜ける' : tray.some(i => i.kind === 'big' && i.sub?.kind === 'lump') ? '引くのは、ぜんぶはがれてから。ゆするだけで、はがれていく' : tray.some(i => i.kind === 'big' && !i.whole && i.sub?.kind === 'chain') ? '糸が白くなったらゆるめると、1本のまま出てくる' : tray.some(i => i.kind === 'big' && !i.whole && i.worth) ? 'こぶがミシミシいったらゆるめると、割れずに外せる' : broke ? { thin: '両側を削って、細くなった所で折れた', room: 'こぶを逃がす隙間がなくて、折れた', lean: '隙間はあったのに、引く向きが合わなくて折れた', wet: 'ふやけた所が、引く力に負けてちぎれた' }[broke] : 'くっつきを減らしてから引くと、まるごと抜ける', W / 2, under + 47 * U, 13 * U, '#6a4433', 'center');
  const go: [ButtonId, string][] = path.clear.length === LEVELS.length || !after(level) ? [['again', 'もう一回'], ['total', '総合の点を見る']] : path.owed ? [['again', 'もう一回'], ['next', '道具を強化する']] : after(level) ? [['again', 'もう一回'], ['next', '次のレベルへ']] : [['again', 'もう一回']], gap = 10 * U, bw = go.length > 1 ? Math.min(170 * U, (W - 44 - gap) / 2) : Math.min(230 * U, W - 44), yy = under + 66 * U;
  go.forEach(([id, name], q) => { const x = W / 2 + (q - go.length / 2) * (bw + gap) + gap / 2, main = q === go.length - 1; round(x, yy, bw, 48 * U, 24 * U); g.fillStyle = main ? '#0f454e' : '#fffaf0'; g.fill(); if (!main) stroke(2.5, '#0f454e'); text(name, x + bw / 2, yy + 25 * U, 16.5 * U, main ? '#fff3df' : '#0f454e', 'center', FONT, 900); if (e > .9) ui.push({ id, x: x - 4, y: yy - 8, w: bw + 8, h: 64 * U }); });
};

// ── 進める ───────────────────────────────────────────
let last = 0;
const now = () => mode === 'side' ? side : mode === 'film' ? wound(here) ? tube : film : above;
const reset = (plugs?: PlacedPlug[], lv = level) => { level = lv; ledger = record = false; copyT = 0; picking = null; packing = !!LEVELS[lv - 1].bag; equip(); here = null; film.clear(); tube.clear(); if (tool > 2) tool = 1; PLUGS = plugs ?? deal(Math.random() * 1e9 | 0); gains = []; beat = false; show = null; fresh = false; mark = best; mode = 'above'; turn = null; phase = 'play'; tray = []; fly = []; broke = ''; tornAll = winces = endT = slow = hold = nudgeT = 0; nudge = -1; finger = null; for (const k of ['scrape', 'suck', 'slide']) snd.loop(k, 0); above.reset(); born = above.items.filter(i => i.kind === 'flake').map(i => points(i as Flake)); used = spent = 0; begun = false; sums = null; tank = full(); say(`レベル${level}　${rule().name}`); };
let rise = 0; // もちものを選ぶあいだ、耳を上へ寄せて見せる
const draw = () => { rise = packing ? 1 : calm ? 0 : rise * .88; const up = rise > .01 ? rise * Math.min(150 * U, H * .19) : 0; reel.start(); g.setTransform(DPR, 0, 0, DPR, 0, 0); g.fillStyle = LEVELS[level - 1].look.hair; g.fillRect(0, 0, W, H); if (up) g.translate(0, -up); if (turn && !turn.wait) reel.live(BODY, drawTurn); else if (turn) view(turn.i).draw(); else now().draw(); drawUI(); reel.show(); };
const frame = (t: number) => {
  let dt = Math.min(.05, (t - last) / 1000 || 0); lag += (Math.min(60, t - last) - lag) * .05; last = t; clock += dt; const real = dt; if (hold > 0) { hold -= dt; dt = 0; } else if (slow > 0) { slow -= dt; dt *= .32; }
  if (finger && !finger.dead && !turn) now().aim(finger.x, finger.y - finger.up);
  if (turn) { if (turn.wait) turn.wait = Math.max(0, turn.wait - real); else { turn.t = Math.min(1, turn.t + real / turn.d); if (turn.t >= 1) { if (turn.dir > 0) { mode = turn.i.kind === 'sheet' ? 'film' : 'side'; if (finger && mode === 'side') { finger.dead = false; finger.up = finger.mouse ? 0 : side.up; side.aim(finger.x, finger.y - finger.up); side.press(); } } turn = null; } } if (turn?.dir! < 0) above.run(real); } else if (dt > 0) now().run(dt);
  if (finger || above.walking) begun = true; if (begun && phase === 'play' && !turn && !show && !tube.show && !packing && !picking) spent += real;
  if (show && (show.t += real) >= show.d) show = null;
  for (const f of fly) { if (f.wait > 0) { f.wait -= real; continue; } f.t += real * 2; if (f.t >= 1) { tray.push(f.i); snd.set(); } } fly = fly.filter(f => f.t < 1); for (const q of gains) q.t += real; gains = gains.filter(q => q.t < 1.2); hintT -= real; nudgeT -= real;
  if (phase === 'end') { endT += real; ledgerT += real; copyT -= real; } else if (mode === 'above' && !turn && !fly.length && !above.rest().length && !above.held().length) { phase = 'end'; endT = -1.5; settle(); const was = path.clear.length; climb(); above.lift(); snd.shine(); if (level === LEVELS.length) { ledger = true; endT = -.5; ledgerT = endT - 1.2; } /* 最後のレベルは、結果を挟まずに、総合をすぐ出す */ say(ledger && full5() ? `5つの耳の総合は、${yen(grand())}点` : was < path.clear.length && path.clear.length === LEVELS.length ? `${was + 1}つの耳を、ぜんぶ取り終えた` : 'ぜんぶ取れた', 9); }
  draw(); requestAnimationFrame(frame);
};

// ── 入力（指は道具の少し下を持つ） ─────────────────────────
const fit = () => { W = cv.clientWidth || innerWidth; H = cv.clientHeight || innerHeight; DPR = Math.min(2, devicePixelRatio || 1); cv.width = W * DPR; cv.height = H * DPR; U = clamp(Math.min(W / 390, H / 760), .86, 1.25); above.fit(); side.fit(); film.fit(); tube.fit(); reel.dirty(); placed = '?'; };
const goBack = () => { if (!here || turn) return; now().lift(); if (here && !turn) leave(here, false); };
const choose = (id: ButtonId) => { if (id === 'sound') snd.toggle(); else if (picking) { if (id === 'take') takeGear(); else if (typeof id === 'string' && id.startsWith('up')) { cand = id.slice(2); snd.pick(); live.textContent = GEARS.find(q => q.id === cand)?.what ?? ''; } } else if (id === 'start') { if (!packing) return; packing = false; equip(); say(bag.length ? `${ITEMS.filter(q => bag.includes(q.id)).map(q => q.name).join('、')}を持って行く` : `レベル${level}　${rule().name}`); snd.pick(); } else if (typeof id === 'string' && id.startsWith('kit')) { const { id: q } = ITEMS[+id.slice(3)], most = rule().bag ?? 0; bag = bag.includes(q) ? bag.filter(i => i !== q) : [...bag, q].slice(-most); snd.pick(); } else if (id === 'total' || id === 'sheet') { ledger = id === 'total'; ledgerT = 0; snd.pick(); } else if (id === 'tour') { tour.anew = true; saveTour(); visit(1); snd.pick(); } else if (packing && !(typeof id === 'string' && (id === 'next' || id === 'again' || id.startsWith('lv')))) return; else if (id === 'again') { reset(); snd.pick(); } else if (id === 'next' || typeof id === 'string' && id.startsWith('lv')) { const to = id === 'next' ? after(level) || level : +id.slice(2); if (opened(to)) { visit(to); snd.pick(); } else { snd.miss(); say(`レベル${to - 1}を取り終えると、開く`, 3); } } else if (id === 'back') goBack(); else if (id === 'near' || id === 'far') { if (mode === 'above') above.go(id === 'far' ? 1 : -1); } else if (phase === 'play' && !turn) { now().swap(); if (turn) return; if (!kit().includes(id as number)) return; tool = id as number; hintT = nudgeT = 0; if (finger) finger.dead = true; snd.pick(); } };
const where = (e: PointerEvent) => { const r = cv.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
cv.addEventListener('pointerdown', e => {
  snd.start(); if (finger) return; const [x, y] = where(e), b = ui.find(b => x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h); if (b) { choose(b.id); return; }
  if (phase !== 'play' || turn || packing || picking || y > H - 104 * U) return; try { cv.setPointerCapture(e.pointerId); } catch {}
  finger = { id: e.pointerId, x, y, mouse: e.pointerType === 'mouse', up: e.pointerType === 'mouse' ? 0 : now().up }; now().aim(x, y - finger.up); now().press();
});
cv.addEventListener('pointermove', e => { if (finger?.id === e.pointerId) [finger.x, finger.y] = where(e); });
const release = (e: PointerEvent) => { snd.start(); if (finger?.id !== e.pointerId) return; const live = !finger.dead; finger = null; if (live) now().lift(); };
cv.addEventListener('pointerup', release); cv.addEventListener('pointercancel', release);
cv.addEventListener('touchstart', e => e.preventDefault(), { passive: false }); cv.addEventListener('contextmenu', e => e.preventDefault());
addEventListener('keydown', e => { const k = ({ 1: 0, 2: 1, 3: 2, 4: 3, 5: 4, r: 'again', m: 'sound', escape: 'back' } as Record<string, ButtonId | undefined>)[e.key.toLowerCase()]; if (k !== undefined && !e.metaKey && !e.ctrlKey) { snd.start(); choose(typeof k === 'number' ? kit()[k] ?? k : k); } });
const WAY: Record<string, ButtonId | undefined> = { arrowdown: 'far', arrowup: 'near', w: 'far', s: 'near' }; // キーでは、下（Wキー）で奥へ、上（Sキー）で手前へ。ホイールでも進む
addEventListener('keydown', e => { const k = WAY[e.key.toLowerCase()]; if (!k || e.repeat || finger || e.metaKey || e.ctrlKey) return; e.preventDefault?.(); choose(k); });
cv.addEventListener('wheel', e => { e.preventDefault(); if (!finger && Math.abs(e.deltaY) > 8) choose(e.deltaY > 0 ? 'far' : 'near'); }, { passive: false });
addEventListener('resize', fit); document.addEventListener('visibilitychange', () => { last = performance.now(); reel.dirty(); }); document.fonts?.addEventListener?.('loadingdone', () => { reel.dirty(); }); cv.addEventListener('contextrestored', () => { reel.dirty(); });
document.fonts?.load?.('400 20px "Mochiy Pop One"', 'まるごと、輪筒袋のまま抜けたひと回り長さいちばん奥の大物持っていく道具を、あとつ選ぶこの行くミミホリビクッピリのびーミシ枚のままと薄いもの合計点つながった,+大物3つ、まるごとぜんぶ取れた大きい！とんでもなく0123456789mmこれまでで一番長い').catch(() => {});
document.fonts?.load?.('700 16px "Zen Maru Gothic"', '透けて見える輪がくっつきひびは割れやすい青緑なら通せる').catch(() => {}); document.fonts?.load?.('400 20px "Mochiy Pop One"', 'レベルが開いたぜんぶのを取り終えた123456持っていくものを、つまで選ぶこれで行く' + LEVELS.map(q => q.name).join('')).catch(() => {}); document.fonts?.load?.('900 16px "Zen Maru Gothic"', GEARS.map(q => q.name).join('') + '液あと道具を強化するこれにする残りも、で1つ選べるぶ何も持たずに始ピンセット' + ITEMS.map(q => q.name).join('')).catch(() => {});
document.fonts?.load?.('700 16px "Zen Maru Gothic"', [...GEARS, ...ITEMS].map(q => q.what).join('') + 'レベルを取り終えると、開く持った' + Object.values(HELP).flat().join('') + 'はりついた引いたままほかの道具を使える薄い膜浮いた端をさがす破れ重なって沿うすべっ上に別つっぱ待向変横切裂ねばる粒貼近づほぐ伸ゆするふちぜんぶ一気にすくう頭に膜がかぶさっている壁側をつまんで外す引けるのばして切る全部入り使い切ほかの道具もげた取れるのはこれだけレベルはじめての耳乾きとねばり曲がり角黒いこぶが出っぱりに引っかかったミシミシいっている。いま離せば折れないふやけてやわらかくなったあと滴点使い切次までこす上から手前へ「奥」を押すと先進む何かいる道をふさいで来た残0123456789頑固な所が外れたねばって取れない乾いた割れ残り滑奥届反対').catch(() => {}); document.fonts?.load?.('900 16px "Zen Maru Gothic"', 'きれいに取れた率痛がらせた回数余った液早さもの+0').catch(() => {}); document.fonts?.load?.('700 16px "Zen Maru Gothic"', 'ボーナスなしの最高%（目安分秒）回滴のうちぜんぶまるごとときだけ付く').catch(() => {}); document.fonts?.load?.('900 16px "Zen Maru Gothic"', '液耳かき吸引ピンセット始める全部で滴もう一回次のレベルへ最高,点いちばん長いのは0123456789mm記録こうしん！（これまでの）').catch(() => {});
fit(); reset(undefined, latest()); if (path.owed) visit(level); if (globalThis.__earTest) globalThis.__earTest({ GEARS, tour, get ledger() { return ledger; }, get path() { return path; }, set path(v) { path = tidy(v); savePath(); equip(); }, get picking() { return picking; }, visit, offers, paint(c: CanvasRenderingContext2D) { g = c; }, reset, get best() { return best; }, get show() { return show; }, get mode() { return mode; }, get turn() { return turn; }, get tool() { return tool; }, get phase() { return phase; }, get tray() { return tray; }, get fly() { return fly; }, get ui() { return ui; }, get hint() { return hint; }, get winces() { return winces; }, get torn() { return tornAll; }, above, side, film, tube, mostOf, reel, get here() { return here; }, get level() { return level; }, get tank() { return tank; }, get total() { return total(); }, get used() { return used; }, get spent() { return spent; }, get sums() { return sums; }, tally, par, ration, peak, best1, BONUS, knot, hook, tangle, sponge, makeTwins, makeChain, makeWind, makeGiant, chain, wind, giant, clash, get bag() { return bag; }, set bag(v) { bag = v; packing = false; equip(); }, ITEMS, get packing() { return packing; }, get broke() { return broke; }, get PLUGS() { return PLUGS; }, enter });
requestAnimationFrame(t => { last = t; frame(t); });
}
