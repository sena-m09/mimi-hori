// いろいろな指で最後まで流し、詰まらないかを見る。node many.mjs 乱数の種 回数
import { play } from './play.mjs'; const s0 = +(process.argv[2] ?? 1), count = +(process.argv[3] ?? 40); let sd = s0 * 104729 % 2147483647; const R = () => (sd = sd * 16807 % 2147483647) / 2147483647; let bad = 0; const by = {};
for (let i = 0; i < count; i++) {
  const kind = ['加減', '速め', '雑', '液まぜ', 'でたらめな向き'][i % 5], o = { 加減: { speed: 150 + R() * 300, sway: R() * 8, look: R() < .6, aim: R() < .5 ? 1 : 0 }, 速め: { speed: 480 + R() * 200, sway: R() * 12, look: R() < .5 }, 雑: { speed: 750 + R() * 700, sway: 8 + R() * 25 }, 液まぜ: { speed: 200 + R() * 500, wet: R() * .8, sway: R() * 12 }, でたらめな向き: { speed: 100 + R() * 900, in: R() * 60 - 10, sway: R() * 20, wet: R() < .3 ? R() * .4 : 0, leave: [1, 6, 8, 9, 12].filter(() => R() < .5), aim: [-1, 0, 1][R() * 3 | 0] } }[kind];
  const r = play(o, { seed: s0 * 1000 + i, max: 400 }); (by[kind] ??= []).push(r); if (!r.終わり) { bad++; console.log('詰まり', kind, JSON.stringify(o), JSON.stringify(r)); }
}
const mid = a => a.sort((x, y) => x - y)[a.length >> 1];
for (const [k, a] of Object.entries(by)) console.log(k, `${a.length}回`, '丸ごと', a.filter(r => r.塊 === '15').length, '秒の中央値', mid(a.map(r => r.秒)), '最長', Math.max(...a.map(r => r.秒)), 'ビクッの中央値', mid(a.map(r => r.ビクッ)));
console.log('詰まり', bad);
