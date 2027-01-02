// 塗り直しを省く仕組み（src/game.ts の reel）の検査。本物の reel を、色のます目だけの画面で動かし、起こりうる状態を全部たどる
// 1コマごとに、各段の中身を自由に入れかえ、省きながら塗った画面が、毎コマ全部塗り直した画面と、いつも同じかを見る
import fs from 'node:fs';
const N = 18, js = fs.readFileSync(new URL('../game.js', import.meta.url), 'utf8'), from = js.indexOf('// ── 描く手間を省く'), to = js.indexOf('const hex = ', from);
if (from < 0 || to < 0) throw Error('game.js に reel が見つからない');
const PEEK = "peek: () => JSON.stringify([stale, was, strips.map(s => [s.shown, Math.min(2, s.still), s.wasBox, s.wasLive, s.sheaf && s.sheaf.ver > 0 && [s.sheaf.row, s.sheaf.x, s.sheaf.y, s.sheaf.under === (strips[BACK].sheaf?.ver ?? 0)]])]), dirty() {";
const block = js.slice(from, to).replace('dirty() {', PEEK); if (!block.includes(PEEK)) throw Error('reel の dirty が見つからない');
const board = () => { // 色のます目だけの画面。reel が使う命令だけを持つ
  let w = N, h = N, px = new Array(N * N).fill(0), st = { m: [1, 0, 0, 1, 0, 0], clip: [0, 0, 1e9, 1e9], fillStyle: 0 }, rect = null; const kept = [];
  const area = (x, y, a, b) => { const [, , , , e, f] = st.m, c = st.clip; return [Math.max(0, c[0], x + e), Math.max(0, c[1], y + f), Math.min(w, c[2], x + a + e), Math.min(h, c[3], y + b + f)]; }, each = (r, f) => { for (let y = r[1]; y < r[3]; y++) for (let x = r[0]; x < r[2]; x++) f(y * w + x, x, y); };
  const p = { save() { kept.push({ ...st }); }, restore() { if (kept.length) st = kept.pop(); }, setTransform(...m) { st.m = m; }, translate(x, y) { st.m = [1, 0, 0, 1, st.m[4] + x, st.m[5] + y]; }, beginPath() {}, rect(...r) { rect = area(...r); }, clip() { st.clip = rect; }, clearRect(...r) { each(area(...r), i => { px[i] = 0; }); },
    fillRect(...r) { each(area(...r), i => { px[i] = st.fillStyle; }); }, drawImage(c, sx, sy, a, b, x, y) { const [, , , , e, f] = st.m; each(area(x, y, a, b), (i, X, Y) => { const v = c.at(X - e - x + sx, Y - f - y + sy); if (v) px[i] = v; }); } };
  Object.defineProperty(p, 'fillStyle', { get: () => st.fillStyle, set: v => { st.fillStyle = v; } });
  const c = { getContext: () => p, at: (x, y) => px[y * w + x], see: () => px.join() }; const size = () => { px = new Array(w * h).fill(0); };
  Object.defineProperties(c, { width: { get: () => w, set: v => { w = v; size(); } }, height: { get: () => h, set: v => { h = v; size(); } } }); return c;
};
// 全部の段を一度に変えると、組み合わせが多すぎて終わらない。使い回しの決まりが関わり合う段ごとに分け、それぞれで全部たどる
const all = L => L.back.flatMap(back => L.body.flatMap(body => L.top.flatMap(top => L.head.map(head => ({ back, body, top, head })))));
export const SETS = { '耳と壁を1コマおきに描く': all({ back: [1, 2, 'そのまま'], body: ['3', '4', 'その場'], top: ['5'], head: ['6'] }), '下の2段': all({ back: [1, 2], body: ['3', '4'], top: ['5'], head: ['6'] }), 'その場で描く段': all({ back: [1, 2], body: ['', '3', 'その場', 'その場（横へ）', 'その場（全体）'], top: ['5'], head: ['6'] }), 'その場で描く段と画面の部品': all({ back: [1, 2], body: ['3', 'その場'], top: ['5'], head: ['6', '7'] }), '道具と画面の部品': all({ back: [1], body: ['3', '4'], top: ['', '5'], head: ['6'] }), '画面の部品と耳': all({ back: [1, 2], body: ['3'], top: ['5'], head: ['6', '7'] }) };
const start = (edit = s => s) => { const cv = board(), make = new Function('document', 'cv', 'screen', `let g = screen, DPR = 1; ${edit(block)}; return { reel, frame: f => { reel.start(); g.setTransform(1, 0, 0, 1, 0, 0); f(() => g); reel.show(); } };`), o = make({ createElement: board }, cv, cv.getContext()); let beat = 0, wall = 1;
  const box = (g, c, x, y, w, h) => { g.fillStyle = c; g.fillRect(x, y, w, h); };
  const paint = (f, g, r) => { const same = f.back === 'そのまま'; if (!same) wall = f.back; if (!(same && r?.hold())) box(g(), wall, 0, 0, N, N); else box(g(), 99, 0, 0, N, N); // そのまま: 耳と壁は前のコマのまま。そのあとに描いた 99 は、捨てられるはず
    const n = 10 + beat % 3, X = f.body === 'その場（横へ）' ? 1 : 6, live = () => { box(g(), n, X, 7, 5, 5); }; // その場で描く段は、毎コマ中身が変わる
    if (r) { if (f.body.startsWith('その場')) r.live(1, live, f.body === 'その場（全体）' ? undefined : [X, 7, X + 5, 12]); else { r.mark(1); if (f.body) box(g(), +f.body, +f.body * 2, 6, 5, 5); } r.mark(2); } else if (f.body.startsWith('その場')) live(); else if (f.body) box(g(), +f.body, +f.body * 2, 6, 5, 5);
    if (f.top) box(g(), 5, 10, 9, 6, 4); r?.mark(3); box(g(), +f.head, +f.head === 6 ? 2 : 11, 3, 5, 6); r?.mark(5); box(g(), 8, 0, 15, N, 3); };
  return { peek: () => o.reel.peek() + wall, step(f) { beat++; if (f === 'サイズが変わる') { cv.width = N; o.reel.dirty(); return true; } o.frame(g => { paint(f, g, o.reel); }); const all = board(), p = all.getContext(); paint(f, () => p, null); return cv.see() === all.see(); } };
};
export function look(frames, edit) { // 新しい状態がなくなるまでたどる。状態は、始まりからの手順をやり直して作る
  const seen = new Set([start(edit).peek()]), todo = [[]]; let edges = 0; while (todo.length) { const did = todo.pop(); for (const f of [...frames, 'サイズが変わる']) { const o = start(edit); for (const q of did) o.step(q); if (!o.step(f)) return { states: seen.size, edges, bad: [...did, f] }; edges++; const k = o.peek(); if (!seen.has(k)) { seen.add(k); todo.unshift([...did, f]); } } } return { states: seen.size, edges, bad: null };
}
if (process.argv[1]?.endsWith('reel.mjs')) { for (const [name, frames] of Object.entries(SETS)) { const t = Date.now(), r = look(frames); console.log(name, JSON.stringify(r), `${Date.now() - t}ミリ秒`); } }
