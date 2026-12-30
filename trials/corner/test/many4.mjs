// レベル3: でたらめな手順を流し、詰まらず最後まで取れるかと、丸ごと抜けた割合を見る
import { solve } from './corner.mjs'; let s = +process.argv[2]; const R = () => (s = s * 16807 % 2147483647) / 2147483647, t = []; let bad = 0;
for (let i = 0; i < 24; i++) { const ops = []; for (let k = 0, m = 3 + R() * 12 | 0; k < m; k++) { const q = R(); ops.push(q < .4 ? 'LR'[R() * 2 | 0] + (1 + R() * 17 | 0) : q < .55 ? 'lr'[R() * 2 | 0] + (1 + R() * 6 | 0) : q < .6 ? 'w2' : '<>^'[R() * 3 | 0] + (R() < .5 ? '!' : '')); }
  const r = solve(ops.join(' '), { max: 200, hz: 1 + R() * 5, amp: 10 + R() * 50 }); t.push(r.数); if (!r.終わり) { bad++; console.log('詰まり', ops.join(' '), JSON.stringify(r)); } } console.log('でたらめ', t.join(' '), '丸ごと', t.filter(x => x === 1).length, '詰まり', bad);
