// かみ合った2つを、考えずに動かしつづけても、削れてほどけ、いつまでも終わらないことがないのを見る。node worn.mjs [最初の種 個数]
import { play } from './play.mjs';
const [s = 5, k = 3] = process.argv.slice(2); let bad = 0;
for (const way of ['quick', 'rough']) for (let i = 0; i < +k; i++) { const r = play(way, { seed: +s + i * 2, level: 5 }), long = Math.max(...r.大物の秒.split(' ').map(Number)); if (!r.終わり || long > 100) bad++; console.log(way, +s + i * 2, '1つにかかった秒', r.大物の秒, '点', r.点); }
console.log('長すぎ', bad); process.exitCode = bad ? 1 : 0;
