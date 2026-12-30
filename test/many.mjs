// いろいろな指で最後まで流し、詰まらないかを見る。node many.mjs 乱数の種 回数
import { play } from './play.mjs'; const s0 = +(process.argv[2] ?? 1), count = +(process.argv[3] ?? 40); let sd = s0 * 104729 % 2147483647; const R = () => (sd = sd * 16807 % 2147483647) / 2147483647; let bad = 0; const by = {};
const kinds = { 丁寧: () => ({ speed: 200 + R() * 220, carry: 300 + R() * 300, miss: R() * 4, wise: 1 }), 速め: () => ({ speed: 480 + R() * 150, carry: 600 + R() * 400, miss: R() * 6 }), 雑: () => ({ speed: 850 + R() * 700, carry: 1000 + R() * 900, miss: 5 + R() * 10 }), 液と吸引: () => ({ speed: 300, carry: 300 + R() * 500, miss: R() * 5, only: [0, 2], suckTop: 1 }), 耳かきと吸引: () => ({ speed: 200 + R() * 400, carry: 300 + R() * 600, miss: R() * 6, only: [1, 2] }), いきなり引く: () => ({ speed: 300, carry: 300 + R() * 600, only: [2], rush: 1, suckTop: R() < .5 }), 行き来: () => ({ speed: 250 + R() * 250, carry: 400, miss: R() * 5, hop: 1 }), むやみにこする: () => ({ speed: 300 + R() * 900, carry: 500, scrub: 1 }) }, names = Object.keys(kinds);
for (let i = 0; i < count; i++) {
  const kind = names[i % names.length], o = kinds[kind](), mouse = R() < .3, size = [[390, 740], [320, 568], [820, 1180], [1280, 720]][R() * 4 | 0], r = play(o, { seed: s0 * 1000 + i, max: 500, mouse, size }); (by[kind] ??= []).push(r); if (!r.終わり || r.残り) { bad++; console.log('詰まり', kind, s0 * 1000 + i, size.join('x'), mouse, JSON.stringify(o), JSON.stringify(r)); }
}
const mid = a => a.sort((x, y) => x - y)[a.length >> 1];
for (const [k, a] of Object.entries(by)) console.log(k, `${a.length}回`, '秒の中央値', mid(a.map(r => r.秒)), '最長', Math.max(...a.map(r => r.秒)), '大物のかけらの中央値', mid(a.map(r => r.大物のかけら)), 'ビクッの中央値', mid(a.map(r => r.ビクッ)));
console.log('詰まり', bad);
