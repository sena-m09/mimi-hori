// レベル3: 液をしみさせる所、先に削る所、途中で削り足す所を総当たりし、丸ごと抜ける割合を出す（分けて同時に流す: grid3.mjs 番号 全体数）
// 引く向きはどの手順でも、当たっているこぶに合わせる。向きを変えない引き方は corner.mjs の < > ^ で見る
import { solve } from './corner.mjs'; const [, , me, of] = process.argv.map(Number), all = [];
for (const wet of ['', 'l5', 'r5', 'L6 l5', 'R6 r5', 'L11 l5', 'R10 r5']) for (const pre of ['', 'L13', 'R10', 'R13', 'L13 R13']) for (const [a, b] of [['L15', 'R16'], ['R16', 'L15'], ['L', 'R'], ['L R', 'L R'], ['', '']]) all.push([wet, pre, '*', a, '*', b, '*'].join(' ').replace(/ +/g, ' ').trim());
for (let i = me; i < all.length; i += of) { const r = solve(all[i], { max: 120 }); console.log(JSON.stringify([all[i], r.数, r.理由, r.引き, r.終わり])); }
