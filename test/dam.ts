// せき止められた耳: どちらの大物から抜いても、途中で何が起きても、最後まで取れるかを見る。node dam.ts [種の数]
import { play } from './play.ts';
const count = +(process.argv[2] ?? 2); let bad = 0, runs = 0;
for (const first of [0, 1]) for (const fate of [0, 1, 2]) for (const way of ['gentle', 'rough', 'hop']) for (let seed = 1; seed <= count; seed++) { process.env.FIRST = String(first); process.env.FATE = String(fate); const r = play(way, { seed, level: 4, max: 700 }); runs++; if (!r.終わり || r.残り) { bad++; console.log('詰まり', first, fate, way, seed); } }
console.log(`${runs}回、詰まり ${bad}`); process.exitCode = bad ? 1 : 0;
