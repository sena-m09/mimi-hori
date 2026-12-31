// game.ts と plugs.ts で使う型。どちらもページでそのまま読み込むスクリプトなので、ここの型も import なしで使える

type Pt = { x: number; y: number };
type Told = Record<string, number | undefined>; // 一度だけ出す知らせを、もう出したか（上からでは、出した時刻）
type Stuff = 'dry' | 'goo' | 'puff' | ''; // 材質。乾いた所、ねばる所、どちらでもない
type Tone = 'a' | 'b' | 'c' | 'e'; // 大物の色
type Rand = () => number;

// ── 大物の形（plugs.ts が作る） ─────────────────────────
type Part = [part: number, off: number, wide: number]; // どの部分か（0 胴、1 と 2 二股の足）、まん中からのずれ、太さ
type Knob = [i: number, side: number, off: number, r: number]; // 何番目、左右、ずれ、大きさ
type StickSpec = [i: number, side: number, strong?: number]; // 何番目、左右（-1 左、1 右）、頑固なら1

interface Twin { side: number; top: number; t: number[]; teeth: number[]; skin: [i: number, strong: number][] } // かみ合った2つの片方。t: 節ごとの厚み、teeth: こぶのある節、skin: 壁とのくっつき
interface Half { k: number; side: number; ns: WaxNode[]; t: number[]; teeth: { i: number; soft: number; crack: number; file?: number; rock?: number; full?: boolean }[]; skin: { i: number; hp: number; strong: boolean }[]; y: number; cut: boolean; worn?: number; gone: boolean } // worn: すり減った量。断面で動く1つ。割れると2つに分かれる
interface Plug {
  twins?: Twin[]; chain?: number; wind?: number; giant?: number; // chain: 糸でつながったつぶの数、wind: 曲がりくねった穴の1本、giant: ゾウの耳の大物（1 小さめ、2 特大）
  tone: Tone; top: number; reach: number; belly: number[]; w: number[]; r: number; stick: StickSpec[];
  hole?: number[][]; bend?: number[][]; ledge?: number[]; humps?: number[][]; // 曲がり角のある穴: 穴の太さ、まん中の線、左右の出っぱりの深さ、黒いこぶ [何番目, 左右]
  tune?: Record<string, number>; tank?: number; // その大物だけの、断面の数字（SIDE から変えるもの）と、液の量（滴）
  mat?: string[]; // 左右それぞれの、上から見た材質（d 乾いた所、g ねばる所、p ふくらむ所）
  end?: number; girth?: number; gate?: number; body?: Part[][]; knobs?: Knob[]; arc?: number[]; roll?: boolean; rough?: number; gloss?: number;
  seed?: number; kind?: string; size?: number; area?: number; len?: number; mix?: string;
}
type PlacedPlug = Plug & { z: number; a: number }; // 穴の中の深さと、寄っている向き
type PlugWant = { kind?: string; size?: number; goo?: boolean; weave?: number; bend?: number }; // 決め打ちするもの。bend: 曲がり角の、何番目か。weave: レベル2の材質の並び
interface SizePart { w: number; body?: Part[]; knobs?: number[][]; arc?: number; step?: number } // 大きさを測るための節

// ── 断面 ─────────────────────────────────────────
interface WaxNode {
  sk?: Stuff[]; ws?: number[]; kind: Stuff; tone: Tone; hump?: number; ease?: number; stop?: boolean; w0: number; body?: Part[]; knobs?: number[][]; arc?: number; rim?: number[]; roll?: boolean; rough?: number; gloss?: number; // ease: こぶがゆるんだ分。sk と ws: 左右それぞれの、材質とぬれ具合
  x: number; y: number; y0: number; vx: number; vy: number; fx: number; fy: number; w: number; wet: number; off: number; fat?: number; open: number[]; gone: boolean; bump: number[];
  mark: { u: number; v: number; r: number; a: number; k: number }[]; lay?: number; // lay: 取れて、横に寝かせてあるもの
}
interface WaxLink { rest: number; base: number; bend: number; str: number; tired: number; cut: boolean; crack: number; z: number; pull?: number }
interface WaxStick { i: number; side: number; strong: boolean; goo: boolean; hp: number; seed: number; load: number; y0: number; dug: boolean } // y0 と dug: 曲がり角で、皮が壁にふれている高さと、耳かきで削ったか
type Why = '' | 'thin' | 'room' | 'lean' | 'wet'; // 曲がり角で折れたわけ
interface Hump { i: number; side: number; y: number; bend: number; done: boolean; why: Why; pinch?: number; file?: number; rock?: number; full?: boolean } // 黒いこぶ。file: 耳かきで丸くした分、rock: ピンセットでゆすった分（どちらも0〜1）。pinch: ピンセットでつまみ取るまで（0〜1）。y: 当たる出っぱりの深さ
interface Section { node: WaxNode[]; link: WaxLink[]; stick: WaxStick[]; humps: Hump[]; tornN: number; lit: number; told: Told; halves?: Half[]; grind?: number; sub?: object } // grind: かみ合ったまま動かした秒数、sub: 引き出す大物の、いまの様子。途中で上からに戻っても残しておく、断面の続き

// ── 上から ────────────────────────────────────────
interface ItemBase {
  foam?: number; // 泡がついている残りの秒数
  id: number; a: number; z: number; r: number; len: number; hp: number[]; wet: number; loose: boolean; where: 'wall' | 'spoon' | 'gone'; hurt: number; wob: number; wobV: number;
  fall: number; z0: number; lift: number; found: boolean; stuck?: boolean; heap?: number; spin: number; lump: number[]; pop?: number; slot?: number;
}
interface Flake extends ItemBase { kind: 'flake' }
interface Big extends ItemBase { kind: 'big'; plug: number; sec?: Section }
type Item = Flake | Big | Sheet;

// ── 壁の正面（薄いもの） ─────────────────────────────────
interface FilmSpec { at: number[]; size: number[]; ends: number; dots: number; seams: number } // まん中、半径、浮いた端の数、ねばる粒の数、裂けやすいすじの数
interface Cell { x: number; y: number; hp: number; skin: number; dot: boolean; seam: boolean; wet: number; tick: number; near: Cell[]; under?: boolean; pull?: number } // 膜の点。hp: 壁へのくっつき、skin: 耳かきでこそげるまで、under: 上に別の膜がある
interface Film { x: number; y: number; w: number; h: number; cells: Cell[]; ends: { x: number; y: number; nx: number; ny: number; cell: Cell; t: number }[]; dots: { x: number; y: number; r: number; k: number }[]; seams: { o: number; p: number }[]; way: number[]; rim: Pt[]; full: number; front: HTMLCanvasElement; back: HTMLCanvasElement } // way: すじの向き、full: 初めの点の数
interface Sheet extends ItemBase { kind: 'sheet'; spec: FilmSpec[]; seed: number; films?: Film[]; most?: number[]; tank?: number; cap?: boolean; wrap?: number; tube?: Tube } // cap: 大物の頭にかぶさっているもの。most: 初めにあった膜の、点の数（取れる最高点を出すため）。上から見た、薄いもの。重なった膜は合わせて1つ
interface Tube { // 穴のひと回りを覆うもの。b、f、e: 列ごとの、手前のふち、はがれが進んだ所、奥のふち。sl: 引き抜いた長さ、dome: 奥が袋に閉じている、first: はじめに浮いている列
  kind: number; dome: boolean; len: number; cap: number; deep: number; full: number; R: number; p: number; bend: number[]; seed: number; first: number; b: number[]; f: number[]; e: number[]; b0: number[]; sl: number[]; noise: number[]; tears: number; popped: boolean;
  wets: { j: number; s: number; t: number; run: number; r: number; foam?: boolean }[]; spots: { j: number; s: number; r: number; off: boolean }[]; pts: { x: number; y: number; z: number; vx: number; vy: number; vz: number }[][];
}
interface FilmPiece { kind: 'film'; img: HTMLCanvasElement; mm2: number; w: number; h: number; ox: number; oy: number; r: number; whole: boolean; slot?: number; res?: number; worth?: number; mm?: number; round?: number; big?: number } // 取れた膜。ox, oy: 絵のまん中からのずれ。筒むきで取れたものは、res: 絵の細かさ、worth: 点の倍率、mm: 長さ、round: ひと回り（mm）、big: 飛び始める大きさ

// ── 取れたもの ──────────────────────────────────────
type PieceNode = WaxNode & { step: number; link: WaxLink };
interface Piece { // 大物か、そのかけら。whole: まるごと、grade: 大きさ（0〜2）、mm: 長さ
  kind: 'big'; ns: PieceNode[]; len: number; r: number; sag: number; area: number; mm: number; whole: boolean; grade: number; type?: string; slot?: number; row?: unknown[]; cm?: number; worth?: number; long?: boolean; sub?: { kind: string; [k: string]: unknown }; // sub: 引き出す大物の、取れたもの
}
type Got = Piece | Flake | FilmPiece;
interface Flying { i: Got; t: number; x: number; y: number; wait: number }

// ── 画面と入力 ──────────────────────────────────────
type ButtonId = 'start' | 'take' | `up${string}` | `kit${number}` | 'sound' | 'again' | 'back' | 'near' | 'far' | 'next' | 'total' | 'sheet' | 'tour' | 'share' | 'x' | 'line' | 'copy' | `lv${number}` | number; // 数は道具
interface Button { id: ButtonId; x: number; y: number; w: number; h: number }
interface Finger { id: number; x: number; y: number; mouse: boolean; up: number; dead?: boolean }
type Spot = { x: number; y: number; s: number; r: number };
interface Turn { i: Big | Sheet; dir: number; t: number; d: number; from: Spot; to?: { x: number; y: number; r: number }; wait?: number; gone?: boolean }

// 確認用のスクリプト（test/）が、中を見るために置く入り口
declare var __earTest: ((game: object) => void) | undefined;
declare var webkitAudioContext: typeof AudioContext | undefined;
