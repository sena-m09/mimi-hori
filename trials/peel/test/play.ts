import { boot } from './run.ts'; import fs from 'node:fs'; fs.mkdirSync('shots', { recursive: true });
interface Cell { x: number; y: number; hp: number; under?: boolean }
interface Film { x: number; y: number; cells: Cell[]; ends: { cell: Cell }[]; dots: { x: number; y: number }[] }
// 画面のスクリプト（../peel.js）が、確認のために見せるもののうち、ここで使うもの
interface Peel { ui: { id: unknown; x: number; y: number; w: number; h: number }[]; films: Film[]; pin: object | null; tense: number; taken: { whole: boolean; p: number }[]; fly: unknown[]; tears: number; phase: string; scene: number; tank: number; tool: number; S: number; OX: number; OY: number }
export interface Way { v: number; care?: number; jit?: number; wet?: number; under?: number }
export type Result = ReturnType<typeof play>;
export const WAYS: Record<string, Way> = { 丁寧: { v: 200, care: 1 }, 一定: { v: 210 }, 早い: { v: 400 }, 雑: { v: 1000, jit: .5 }, 向きでたらめ: { v: 200, care: 1, jit: 1.3 }, 液も使う: { v: 220, care: 1, wet: 1 } };
export function play(o: Way, { seed = 1, shots = '', max = 240, size = [390, 740] }: { seed?: number; shots?: string; max?: number; size?: number[] } = {}) {
  const b = boot<Peel>({ W: size[0], H: size[1], dpr: shots ? 2 : 1, seed, src: '../peel.js' }), G = b.G; let n = 0, sd = seed * 77 + 3, k = 0; const R = () => (sd = sd * 16807 % 2147483647) / 2147483647, once = new Set<string>(), shot = (s: string) => { if (shots && !once.has(s)) { once.add(s); b.shot(`shots/${shots}-${s}.png`); } }, go = (c = 1) => { b.tick(c); n += c; }, P = (x: number, y: number): [number, number] => [G.OX + x * G.S, G.OY + y * G.S + 54], secs: string[] = []; go(40); let sc = 0, t0 = n;
  while (G.phase === 'play' && n < max * 60) {
    if (G.scene !== sc) { secs.push(((n - t0) / 60).toFixed(1)); sc = G.scene; t0 = n; go(30); } if (!G.films.length) { go(5); continue; } shot(`s${sc}-0`);
    if (o.wet && G.tank > 0 && G.films.at(-1)!.dots.length) { b.tool(0); n += 4; for (const d of G.films.at(-1)!.dots.slice(0, 3)) { b.ev('pointerdown', ...P(d.x + G.films.at(-1)!.x, d.y + G.films.at(-1)!.y - 18)); go(8); b.ev('pointerup', 0, 0); go(16); } shot(`s${sc}-wet`); o = { ...o, wet: 0 }; } if (G.tool !== 1) { b.tool(1); n += 4; }
    let f = G.films.at(-1)!; if (o.under && n - t0 < 20 * 60) f = G.films[0]; const e = f.ends.find(e => e.cell.hp <= 0 && f.cells.includes(e.cell)); let c = e?.cell ?? f.cells.filter(c => c.hp <= 0 && !c.under)[0]; if (k++ > 5) { const q = f.cells.filter(c => c.hp <= 0 && !c.under); c = q[R() * q.length | 0] ?? c; } if (!c) { go(10); continue; }
    let cx = 0, cy = 0, m = 0; for (const q of f.cells) if (q.hp > 0) { cx += q.x; cy += q.y; m++; } let a = Math.atan2(cy / m - c.y, cx / m - c.x) + (R() - .5) * 2 * (o.jit ?? .12); let x = c.x + f.x, y = c.y + f.y; b.ev('pointerdown', ...P(x, y)); go(6); const N = G.taken.length + G.fly.length + G.tears; let d = 0, s0 = n;
    while (G.phase === 'play' && G.pin && n - s0 < 900) { const v = o.care ? G.tense > .62 ? 0 : G.tense > .4 ? o.v * .5 : o.v : o.v; x += Math.cos(a) * v / 60; y += Math.sin(a) * v / 60; b.ev('pointermove', ...P(x, y)); go(); d += v / 60; if (d > 90) shot(`s${sc}-1`); if (d > 200) shot(`s${sc}-2`); if (G.tense > .85) shot(`s${sc}-tense`); if (d > 700) break; }
    if (G.tears) shot('torn'); b.ev('pointerup', 0, 0); go(6); }
  secs.push(((n - t0) / 60).toFixed(1)); if (shots) { b.tick(70); b.tick(140); b.shot(`shots/${shots}-end.png`); }
  return { 終わり: G.phase === 'end', 秒: +(n / 60).toFixed(0), 場面: secs.join(' '), 破れ: G.tears, 一枚のまま: G.taken.filter(i => i.whole).length, こ: G.taken.length, 点: G.taken.reduce((a, i) => a + i.p, 0) };
}
if (process.argv[1].endsWith('play.ts')) { const [, , w = 'all', s = 1, c = 1] = process.argv; for (const k of w === 'all' ? Object.keys(WAYS) : [w]) for (let i = 0; i < +c; i++) console.log(k, JSON.stringify(play(WAYS[k], { seed: +s + i, shots: process.argv.includes('-s') ? 'p' : '', size: (process.env.SIZE ?? '390x740').split('x').map(Number) }))); }
