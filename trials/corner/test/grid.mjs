// 順番と液の配分を総当たりで流し、丸ごと抜ける割合を出す（分けて同時に流す: grid.mjs 番号 全体数）
import { solve } from './puzzle.mjs'; const [, , me, of, TANK] = process.argv.map(Number), all = [];
for (const [A, B] of [['L', 'R'], ['R', 'L']]) for (const x of [2, 3, 4, 6, 8]) for (const y of [0, 2, 4]) for (const deep of ['l', 'r', 'lr']) { const a = A.toLowerCase(), b = B.toLowerCase(), rest = TANK - x - y; if (rest > 0) all.push(`${A} ${B} ${a}${x} w4 ${A} ${B} ${y ? b + y + ' w4 ' : ''}${A} ${B} ${deep.length > 1 ? `l${rest >> 1} r${rest - (rest >> 1)}` : deep + rest} w5 L R`); }
for (let i = me; i < all.length; i += of) { const r = solve(all[i], { max: 90 }); console.log(JSON.stringify([all[i], r.数, r.乾いた所, r.引く前, r.終わり])); }
