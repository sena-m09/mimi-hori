// 確認用のスクリプト（test/、verify/）から見える、ゲームの中。game.ts が __earTest に渡すものと合っているかは、npm run check が見る
// いちばん外の名前は全部、その中は、スクリプトが使うものだけを書く

interface Game {
  readonly GEARS: Boost[]; readonly ITEMS: Boost[]; readonly BONUS: object; readonly PLUGS: PlacedPlug[]; tour: Tour; get path(): Path; set path(v: Partial<Path>); bag: string[];
  readonly picking: { to: number } | null; readonly ledger: boolean; readonly packing: boolean; readonly best: number; readonly show: object | null; readonly mode: 'above' | 'side' | 'film'; readonly turn: Turn | null; readonly tool: number; readonly phase: 'play' | 'end'; readonly tray: Haul[]; readonly fly: (Omit<Flying, 'i'> & { i: Haul })[]; readonly ui: Button[]; readonly hint: string; readonly winces: number; readonly torn: number; readonly here: Big | Sheet | null; readonly level: number; readonly tank: number; readonly broke: Why;
  readonly total: number; readonly used: number; readonly spent: number; readonly sums: Sums | null; tally(hand?: { used: number; spent: number; winces: number }): Sums; par(): number; ration(): number; peak(): number; best1(p: Plug): number; mostOf(i: Sheet): FilmPiece[];
  visit(lv: number): void; offers(): Boost[]; paint(c: CanvasRenderingContext2D): void; reset(plugs?: PlacedPlug[], lv?: number): void; enter(i: Big | Sheet): void;
  knot(seed: number, i: number): Plug; hook(seed: number, i: number): Plug; tangle(seed: number): Plug; sponge(seed: number, i: number): Plug; makeTwins(seed: number, how: number): Plug; makeChain(seed: number, turn: number): Plug; makeWind(seed: number): Plug; makeGiant(seed: number, turn: number): Plug; clash(hole: number[][], y0: number, a: number[], y1: number, b: number[], slack?: number): number;
  readonly above: AboveView; readonly side: SideView; readonly film: FilmView; readonly tube: TubeView; readonly chain: ChainView; readonly wind: WindView; readonly giant: GiantView; readonly reel: { reuse: boolean };
}
interface Boost { id: string; tool: number; tank?: number; side?: Partial<Record<string, number>>; above?: Partial<Record<string, number>>; sheet?: Partial<Record<string, number>> } // 強化か、もちもの。side、above、sheet: 手触りの数字に掛ける倍率
interface Path { done: number; clear: number[]; owed: number; gear: string[] }
interface Tour { now: Record<string, { n: number; p?: number }>; best: number; anew: boolean }
interface Sums { base: number; peak: number; rate: number; lines: { name: string; note: string; gain: number }[]; sum: number; whole: boolean }

type Feel = Record<string, number | number[]>; // 手触りの数字
// ない名前を undefined と書き、種類を見分ける前でも読めるようにする
type Thing = (Flake & { plug?: undefined; sec?: undefined; cap?: undefined; wrap?: undefined; tube?: undefined }) | (Big & { cap?: undefined; wrap?: undefined; tube?: undefined }) | (Sheet & { plug?: undefined; sec?: undefined });
type Haul = Piece | FilmPiece | (Flake & { whole?: undefined });

interface AboveView {
  readonly dam: { readonly front: boolean; fate: number }; readonly T: Feel & { light: number; stop: number }; readonly cam: { x: number; y: number; z: number }; readonly tip: { sx: number; sy: number; x: number; y: number; z: number }; readonly items: Thing[];
  readonly S: number; readonly O: number[]; readonly up: number; readonly rim: number; readonly zoom: number; readonly pain: number; readonly walking: number; readonly peeking: boolean;
  seen(i: Item): { x: number; y: number }; at3(x: number, y: number, z: number): { x: number; y: number }; axis(z: number): [number, number]; near(i: Item): boolean; limit(): number; ahead(): number | null; behind(): number | null;
  rest(): Thing[]; held(): Flake[]; bigs(): Big[]; sheets(): Sheet[]; reachable(): Item[]; next(): Big | undefined; chip(r: number): Flake; swap(): void; update(i: Big | Sheet, gone: boolean): void;
}
interface SideView {
  readonly T: Feel; readonly node: WaxNode[]; readonly link: WaxLink[]; readonly stick: WaxStick[]; readonly humps: Hump[]; readonly caught: Hump | null; readonly peg: Pt | null; readonly tip: Pt; readonly twin: TwinView | null;
  readonly S: number; readonly OX: number; readonly cam: number; readonly up: number; readonly grab: number; readonly outT: number; readonly tension: number; readonly cork: number; readonly pops: number; readonly pain: number; readonly torn: number;
  frontier(side: number): WaxStick | null; cx(y: number): number; half(y: number): number; reach(): number; W2(n: WaxNode, side: number): number; keep(i: Big): void; make(p: Plug, id: number): Section; laid(ns: PieceNode[], len: number): WaxNode[]; drawWax(ns: WaxNode[], links: WaxLink[]): void;
}
interface TwinView { readonly halves: Half[]; readonly held: Half | null; readonly jam: { y: number; k: number } | null; skinOf(side: number): { h: Half; y: number } | null; body(h: Half): number[] }
interface FilmView { readonly T: Feel; readonly films: Film[]; readonly pin: { stay?: Pt } | null; readonly tense: number; readonly tears: number; readonly S: number; readonly O: number[]; readonly up: number }
interface TubeView {
  readonly w: Tube; readonly gs: { cols: number[]; loose: boolean }[]; readonly pin: { stay?: Pt } | null; readonly show: { t: number } | null; readonly tense: number; readonly tears: number; readonly S: number; readonly O: number[]; readonly up: number; readonly N: number; readonly DA: number;
  at3(w: Tube, a: number, s: number): number[]; pr(p: number[]): [number, number];
}
interface PullView { readonly S: number; readonly OX: number; readonly CX: number; readonly tense: number; readonly over: boolean; readonly tip: Pt } // 引き出す大物に共通のもの
interface Bead { x: number; y: number; glue: number; free: boolean }
interface ChainView extends PullView { readonly beads: Bead[]; readonly next: number; readonly prog: number; readonly gone: number; readonly cuts: number; readonly held: number; readonly GATE: number }
interface Coil { x: number; y: number; r: number; k: number; d: number; out: boolean; gone: boolean; glue: number }
interface WindView extends PullView { readonly ns: Coil[]; readonly path: (Pt & { turn: number })[]; readonly MI: number; readonly cuts: number; readonly held: number }
interface Patch { side: number; ly: number; slack: number; hp: number; hard: boolean; e: number; k: number; warn: number }
interface GiantView extends PullView { readonly body: Pt & { L: number; a: number; va: number; out: Pt[] }; readonly patches: Patch[]; readonly left: number; readonly held: Pt | null; readonly bites: number; readonly outT: number; readonly MOUTH: number; at(x: number, y: number): [number, number]; edge(p: Patch): Pt }
