// ボーナスを足した点で、丁寧に取るのがいちばん得になるかを見る。解き方は書いていない
// node bonus.ts hands レベル 種の数   丁寧、早い、雑の指で流し、点の内訳を並べる。レベル4は、考えずに流す指では割れるので、「丁寧」は、ぜんぶまるごと取れたときの点を計算で出す（液は半分使い、目安の1.5倍の時間で、1回痛がらせた）
// node bonus.ts cuts                 何を、どこで1つ割っても、割らずにゆっくり取ったほうが高いかを、レベルごとに種を変えて全部比べる
import { boot } from './run.ts'; import { play, type Way } from './play.ts';
const [mode = 'hands', lv = '1', count = '4'] = process.argv[1]?.endsWith('bonus.ts') ? process.argv.slice(2) : [''], MM = .068;
export const perfect = (G: Game) => { G.above.sheets().forEach(i => { for (const q of G.mostOf(i)) G.tray.push({ ...q, whole: true }); }); for (const i of G.above.items) if (i.kind === 'flake') G.tray.push(i); for (const p of G.PLUGS) for (let k = 0; k < (p.twins?.length ?? 1); k++) { const n = p.twins?.length ?? 1, v = G.best1(p) / n; G.tray.push({ kind: 'big', whole: true, mm: 10, area: v / 10 / MM / MM } as Piece); } }; // ぜんぶまるごと取れたことにする
const row = (who: string, r: Sums) => console.log(who, `合計 ${r.sum}　土台 ${r.base}（${Math.floor(r.rate * 100)}%）　ボーナス ${r.lines.map(l => l.gain).join(' / ')}`);
if (mode === 'hands') { const level = +lv, n = +count, mean = { 丁寧: 0, 早い: 0, 雑: 0 }, careful = { speed: 300, carry: 420, wise: level < 3 ? 1 : 0 };
  for (let seed = 1; seed <= n; seed++) for (const [who, way] of [['丁寧', careful], ['早い', 'quick'], ['雑', 'rough']] as ['丁寧' | '早い' | '雑', string | Way][]) { let r;
    if (who === '丁寧' && level === 4) { const { G } = boot({ blind: true, seed }); G.reset(undefined, level); perfect(G); r = G.tally({ used: G.ration() / 2, spent: G.par() * 1.5, winces: 1 }); } else r = play(way, { seed, level }).結果;
    mean[who] += r!.sum / n; row(`種${seed} ${who}`, r!); }
  console.log(JSON.stringify({ レベル: level, 平均: Object.fromEntries(Object.entries(mean).map(([k, v]) => [k, Math.round(v)])), 丁寧がいちばん: mean.丁寧 >= mean.早い && mean.丁寧 >= mean.雑 })); }
if (mode === 'cuts') { let all = 0, lost = 0, least = 9; const { G } = boot({ blind: true });
  for (let level = 1; level <= 5; level++) for (let k = 0; k < 12; k++) { G.reset(undefined, level); perfect(G); const whole = [...G.tray], used = G.ration() / 2, slow = G.tally({ used, spent: 1e4, winces: 0 });
    for (const [at, i] of whole.entries()) if (i.kind !== 'flake') for (let f = .05; f < 1; f += .05) { const part = (v: number) => i.kind === 'film' ? { ...i, whole: false, mm2: i.mm2 * v } : { ...i, whole: false, area: i.area * v, mm: i.mm * v }; G.tray.splice(0, 99, ...whole.toSpliced(at, 1, part(f), part(1 - f))); const fast = G.tally({ used, spent: 0, winces: 0 }); all++; if (fast.sum >= slow.sum) lost++; least = Math.min(least, (slow.sum - fast.sum) / slow.base); } }
  console.log(JSON.stringify({ 比べた数: all, 割ったほうが得: lost, いちばん小さい差: +(least * 100).toFixed(2) + '%' })); }
