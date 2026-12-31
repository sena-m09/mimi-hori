// 総合の点: 5つの合計、レベルごとの内訳、最高点、やり直したとき、続きから、通しで遊び直すとき、前の並びの記録からの引きつぎ
import { boot } from './run.mjs'; let bad = 0; const ok = (what, v) => { if (!v) bad++; console.log(v ? 'よし' : 'だめ', what); };
const KEY = 'mimihori.tour5', blank = { path: null, blind: true }, play = (b, level, r) => { b.G.reset(undefined, level); b.G.bag = []; b.G.tray.push(b.G.above.chip(r)); for (const i of b.G.above.items) i.where = 'gone'; b.tick(); return b.G.sums.sum; }, press = (b, id) => { b.draw = true; b.tick(); b.tool(id); };
let b = boot(blank), T = b.G.tour; const got = [1, 2, 3, 4].map(n => play(b, n, 20 + n)); ok('4つまででは、最高点にならない', !T.best && [1, 2, 3, 4].every(n => T.now[n].n === got[n - 1]));
b = boot({ ...blank, store: { ...b.kept } }); T = b.G.tour; got.push(play(b, 5, 30)); const sum = () => Object.values(T.now).reduce((a, q) => a + q.n, 0); ok('閉じて続きから遊んでも、合計に入る', sum() === got.reduce((a, n) => a + n) && T.best === sum());
b.tick(400); press(b, 'total'); b.tick(2); ok('総合の画面が開き、戻れる', b.G.ledger); press(b, 'sheet'); ok('結果に戻る', !b.G.ledger && b.G.phase === 'end');
const was = sum(); play(b, 2, 10); ok('やり直して下がっても、減らない', sum() === was); play(b, 2, 60); ok('やり直して上がると、総合と最高点が上がる', sum() > was && T.best === sum());
const top = T.best; b.tick(400); press(b, 'total'); b.tick(2); press(b, 'tour'); b.tick(2); ok('通しで遊び直すと決めただけでは、消えない', sum() === top); const one = play(b, 1, 25); ok('レベル1を取り終えると、新しく数え始める。最高点は残る', sum() === one && T.best === top && JSON.parse(b.kept[KEY]).best === top);
const old = { 'mimihori.high2': '{"1":100,"2":200,"3":300,"4":400,"5":500,"6":600,"7":700}', 'mimihori.high3': '{"1":150,"6":900}', 'mimihori.path2': JSON.stringify({ done: 7, clear: [1, 2, 3, 4, 5, 6, 7], owed: 0, gear: ['motor', 'hold', 'spring', 'foam', 'fork', 'wide'] }) };
b = boot({ ...blank, store: old }); T = b.G.tour; ok('前の並びのレベル1から3の点は、総合に入る。4と5は入らない', T.now[1].n === 150 && T.now[2].n === 200 && T.now[3].n === 300 && !T.now[4] && !T.now[5]); ok('前に開いていた所と、強化が残る', b.G.path.done === 4 && b.G.path.gear.length === 6 && b.G.level === 4);
play(b, 4, 30); ok('前の記録は、書きかえない', Object.keys(old).every(k => b.kept[k] === old[k]));
for (const v of ['', '{', 'null', '[]', '{"now":7,"best":"x"}', '{"now":{"1":null,"9":{"n":5}}}']) ok(`壊れた保存 ${v} でも始まる`, boot({ ...blank, store: { [KEY]: v } }).G.level === 1);
process.exitCode = bad ? 1 : 0;
