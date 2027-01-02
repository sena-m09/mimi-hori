// 大物の見本を並べた画像を作る。node sheet.ts 出力先 種,種,…（種の後ろに :順番 や :順番:型:大きさ を付けられる）
import { boot } from './run.ts'; import { createCanvas } from '@napi-rs/canvas'; import fs from 'node:fs';
const [out = 'shots/sheet.png', list = Array.from({ length: 24 }, (_, i) => `${i + 1}:${i % 3}`).join(), colsN = '3'] = process.argv.slice(2), cols = +colsN, items = list.split(',').map(s => s.split(':')), rows = Math.ceil(items.length / cols);
const cw = 720, ch = 262, pad = 40, headH = 0, W = cw * cols + pad * 2, H = ch * rows + pad * 2 + headH; const { G, makePlug } = boot({ W, H, dpr: 1 });
const cv = createCanvas(W, H), c = cv.getContext('2d'); c.fillStyle = '#f6e3cd'; c.fillRect(0, 0, W, H); G.paint(c as unknown as CanvasRenderingContext2D);
items.forEach(([seed, turn = 0, kind, size], n) => { const p = makePlug(+seed, +turn, { kind: kind || undefined, size: size ? +size : undefined }), sec = G.side.make(p, +seed % 50), ns = sec.node.map((q, i) => ({ ...q, step: sec.link[i]?.rest ?? 0, link: sec.link[i] ?? { crack: 0, tired: 0 } })), len = (p.w.length - 1) * 24 + 14, x = pad + (n % cols) * cw, y = pad + headH + (n / cols | 0) * ch;
  c.fillStyle = '#fffaf2'; c.beginPath(); c.roundRect(x + 8, y + 8, cw - 16, ch - 16, 22); c.fill();
  const flat = G.side.laid(ns, len), ys = flat.map(q => q.y + 0); let lo = 1e9, hi = -1e9; flat.forEach(q => { lo = Math.min(lo, -q.arc! - q.w); hi = Math.max(hi, -q.arc! + q.w); }); c.save(); c.translate(x + cw / 2 + 14, y + ch / 2 + 8 - (lo + hi) / 2); G.side.drawWax(flat, ns.map(q => ({ ...q.link, pull: 0 }))); c.restore();
  c.fillStyle = '#7a5442'; c.font = '700 26px "Hiragino Sans"'; c.textAlign = 'left'; c.textBaseline = 'top'; c.fillText(process.env.LABEL ? `${n + 1} ${p.kind}　${Math.round(p.len! * .068)}mm` : `${n + 1} ${p.kind} s${p.size} #${seed}:${turn} ${p.mix}${p.mat ? ' goo' : ''}`, x + 24, y + 20); });
fs.writeFileSync(out, cv.toBuffer('image/png'));
