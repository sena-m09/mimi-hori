// 引き抜いたあとと終わりの画面を画像に出す
import fs from 'node:fs'; fs.mkdirSync('shots', { recursive: true });
import { boot } from './run.mjs'; for (const lv of [1,2]) { const b=boot(); b.tick(5); if(lv===2)b.tool('lv2'); for(const s of b.G.stick)s.hp=0; b.tick(60); b.tool(2); const h=b.G.node[0]; let [x,y]=b.pos(h.x,h.y-16); b.ev('pointerdown',x,y); let k=0; for(let i=0;i<300;i++){y=Math.max(90,y-5);b.ev('pointermove',x,y);b.tick(); if(b.G.outT&&++k===25){b.shot(`shots/out${lv}.png`);break}} if(lv===1){b.ev('pointerup',x,y);b.tick(30);b.shot('shots/clean.png');b.tick(140);b.shot('shots/end1.png')} }
