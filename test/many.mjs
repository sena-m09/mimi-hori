// いろいろな速さと振れ幅の指で、必ず最後まで取れるかを見る
import { play } from './force.mjs'; let s = +process.argv[2]; const R = () => (s = s * 16807 % 2147483647) / 2147483647; const out = [];
for (let i = 0; i < 9; i++) { const o = { hz: 1 + R() * 5.5, amp: 10 + R() * 70, x: R() * 45, inward: R() < .3 ? R() * 40 : 0 }; const r = play('m' + i, o, 150); out.push([r.平均速さ, r.全部で秒, r.ビクッ, r.塊.split('+').length]); if (!r.終わり) console.log('詰まり', JSON.stringify(o), JSON.stringify(r)); } console.log(JSON.stringify(out));
