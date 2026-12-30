// いろいろな指で最後まで流し、詰まらないかを見る。node many.mjs 乱数の種 回数
import { play } from './play.mjs'; const s0 = +(process.argv[2] ?? 1), count = +(process.argv[3] ?? 40); let sd = s0 * 104729 % 2147483647; const R = () => (sd = sd * 16807 % 2147483647) / 2147483647; let bad = 0; const by = {};
for (let i = 0; i < count; i++) {
  const kind = ['丁寧', '速め', '雑', '耳かきだけ', '吸引だけ', 'むやみにこする'][i % 6], o = { 丁寧: { speed: 150 + R() * 300, carry: 250 + R() * 350, miss: R() * 6, know: R() < .7 }, 速め: { speed: 480 + R() * 200, carry: 600 + R() * 500, miss: R() * 10, know: 1 }, 雑: { speed: 750 + R() * 700, carry: 900 + R() * 900, miss: 6 + R() * 14, know: R() < .5 }, 耳かきだけ: { speed: 120 + R() * 900, carry: 300 + R() * 900, miss: R() * 10, only: [1] }, 吸引だけ: { speed: 280, carry: 300 + R() * 900, miss: R() * 12, only: R() < .5 ? [2] : [0, 2] }, むやみにこする: { speed: 300 + R() * 1000, carry: 500, scrub: 1 } }[kind];
  const mouse = R() < .3, r = play(o, { seed: s0 * 1000 + i, max: 400, mouse, size: [[390, 740], [320, 568], [820, 1180], [1280, 720]][R() * 4 | 0] }); (by[kind] ??= []).push(r); if (!r.終わり || r.残り) { bad++; console.log('詰まり', kind, JSON.stringify(o), JSON.stringify(r)); }
}
const mid = a => a.sort((x, y) => x - y)[a.length >> 1];
for (const [k, a] of Object.entries(by)) console.log(k, `${a.length}回`, '秒の中央値', mid(a.map(r => r.秒)), '最長', Math.max(...a.map(r => r.秒)), '増えたかけらの中央値', mid(a.map(r => r.増えた)), 'ビクッの中央値', mid(a.map(r => r.ビクッ)));
console.log('詰まり', bad);
