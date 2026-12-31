// game.js をそのまま動かし、指の動きを流して画面を画像に書き出す（ブラウザなしの確認用）
import { createCanvas, GlobalFonts } from '@napi-rs/canvas'; import fs from 'node:fs'; import vm from 'node:vm';
GlobalFonts.registerFromPath('/usr/share/fonts/opentype/ipafont-gothic/ipagp.ttf', 'Hiragino Sans');
export function boot({ W = 390, H = 740, dpr = 2, src = process.env.GAME || '../game.js', seed = 1, path = { done: 5, owed: 0, gear: (process.env.GEAR ?? '').split(',').filter(Boolean) }, store = {}, shut = false, blind = false, stock = false } = {}) { // store: 前に遊んだときの保存、shut: 保存が使えない端末、blind: 絵を描かず、ボタンだけを置く（決まりだけを速く見るとき）、stock: 大物の形を作り直さずに使い回す（形を見ないとき）
  const canvas = createCanvas(W, H), L = {}, wl = {}; let raf = null, now = 0, G = null; const errs = [], calls = { snd: 0 };
  Object.defineProperties(canvas, { clientWidth: { get: () => W }, clientHeight: { get: () => H } });
  canvas.addEventListener = (t, f) => (L[t] ??= []).push(f); canvas.setPointerCapture = () => {}; canvas.getBoundingClientRect = () => ({ left: 0, top: 0, width: W, height: H });
  const dull = new Proxy({}, { get: (t, k) => k in t ? t[k] : k === 'measureText' ? s => ({ width: s.length * 10 }) : k === 'createImageData' ? () => ({ data: [] }) : () => dull, set: (t, k, v) => (t[k] = v, true) }); if (blind) canvas.getContext = () => dull;
  const param = () => ({ value: 0, setValueAtTime(v) { if (!isFinite(v)) throw Error('音の値が不正'); }, exponentialRampToValueAtTime(v) { if (!(v > 0)) throw Error('音の値が0以下 ' + v); }, setTargetAtTime(v) { if (!isFinite(v)) throw Error('音の値が不正'); } });
  const nodeA = () => new Proxy({ gain: param(), frequency: param(), Q: param(), threshold: param() }, { get: (t, k) => k in t ? t[k] : () => { calls.snd++; }, set: (t, k, v) => (t[k] = v, true) });
  class AC { sampleRate = 8000; currentTime = 0; state = 'suspended'; destination = {}; resume() { this.state = 'running'; return Promise.resolve(); } createGain = nodeA; createBiquadFilter = nodeA; createOscillator = nodeA; createBufferSource = nodeA; createDynamicsCompressor = nodeA; createBuffer(c, n) { return { getChannelData: () => new Float32Array(n) }; } }
  let sd = seed * 7919 % 2147483647; const M = Object.create(Math, Object.getOwnPropertyDescriptors(Math)); M.random = () => (sd = sd * 16807 % 2147483647) / 2147483647; // 流すたびに同じ結果にする
  const kept = { ...store }, els = {}, nav = {}, ctx = { console, localStorage: { getItem: k => { if (shut) throw Error('保存が使えない'); return kept[k] ?? null; }, setItem: (k, v) => { if (shut) throw Error('保存が使えない'); kept[k] = String(v); } }, Math: M, performance: { now: () => now }, devicePixelRatio: dpr, innerWidth: W, innerHeight: H, navigator: nav, AudioContext: AC, matchMedia: () => ({ matches: false }), requestAnimationFrame: f => { raf = f; }, addEventListener: (t, f) => (wl[t] ??= []).push(f),
    document: { getElementById: id => id === 'c' ? canvas : els[id] ??= { textContent: '', style: {}, showModal() { this.open = true; }, close() { this.open = false; } }, createElement: () => blind ? { getContext: () => dull } : createCanvas(1, 1), addEventListener() {}, fonts: { load: () => Promise.resolve() } }, __earTest: g => { G = g; } };
  ctx.globalThis = ctx; vm.createContext(ctx); ctx.__skip = false; const shapes = fs.readFileSync(new URL('../plugs.js', import.meta.url), 'utf8'), reuse = shapes.replace('return { makePlug,', 'const made = {}; return { makePlug: (seed, i, want) => made[i + JSON.stringify(want)] ??= makePlug(seed, i, want),'); if (stock && reuse === shapes) throw Error('stock で変える行が、plugs.js に見つからない');
  vm.runInContext((stock ? reuse : shapes) + ';globalThis.makePlug = makePlug', ctx); const js = fs.readFileSync(src, 'utf8'), only = js.replace(' else now().draw(); drawUI();', ' drawUI();'); if (blind && only === js) throw Error('blind で外す行が、game.js に見つからない');
  vm.runInContext((blind ? only : js).replace('  draw(); requestAnimationFrame(frame);', '  if (!globalThis.__skip) draw(); requestAnimationFrame(frame);'), ctx);
  const tick = (n = 1) => { for (let i = 0; i < n; i++) { ctx.__skip = i < n - 1 || n === 1 && !api.draw; now += 1000 / 60; const f = raf; raf = null; f(now); } };
  const ev = (t, x, y, type = 'touch') => (L[t] || []).forEach(f => f({ pointerId: 1, pointerType: type, clientX: x, clientY: y, preventDefault() {} }));
  const shot = name => { ctx.__skip = false; ctx.__noop = 1; now += 1; const f = raf; raf = null; f(now); fs.writeFileSync(name, canvas.toBuffer('image/png')); };
  const tool = i => { const b = G.ui.find(b => b.id === i); ev('pointerdown', b.x + b.w / 2, b.y + b.h / 2); ev('pointerup', b.x + b.w / 2, b.y + b.h / 2); tick(4); };
  const api = { draw: false, canvas, makePlug: ctx.makePlug, get G() { return G; }, tick, ev, shot, tool, calls, H, W, kept, els, nav, key: k => wl.keydown.forEach(f => f({ key: k })) };
  if (path) G.path = path; // 確認では、全部のレベルを開けておく。GEAR=tank,swab のように書くと、強化したことにする。null なら、初めて遊ぶ人と同じ
  return api;
}
