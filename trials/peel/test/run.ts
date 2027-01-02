// game.js をそのまま動かし、指の動きを流して画面を画像に書き出す（ブラウザなしの確認用）
import { createCanvas, GlobalFonts, type Canvas } from '@napi-rs/canvas'; import fs from 'node:fs'; import vm from 'node:vm';
GlobalFonts.registerFromPath('/usr/share/fonts/opentype/ipafont-gothic/ipagp.ttf', 'Hiragino Sans');
type Heard = (e: object) => void; type Loose = Record<string | symbol, unknown>;
type Screen = Canvas & { addEventListener(t: string, f: Heard): void; setPointerCapture(): void; getBoundingClientRect(): object };
interface Shown { ui: { id: unknown; x: number; y: number; w: number; h: number }[] }
export function boot<T extends Shown>({ W = 390, H = 740, dpr = 2, src = process.env.GAME || '../game.js', seed = 1 }: { W?: number; H?: number; dpr?: number; src?: string; seed?: number } = {}) {
  const canvas = createCanvas(W, H) as Screen, L: Record<string, Heard[]> = {}, wl: Record<string, Heard[]> = {}; let raf = null as ((t: number) => void) | null, now = 0, G = null as T | null; const errs = [], calls = { snd: 0 };
  Object.defineProperties(canvas, { clientWidth: { get: () => W }, clientHeight: { get: () => H } });
  canvas.addEventListener = (t, f) => (L[t] ??= []).push(f); canvas.setPointerCapture = () => {}; canvas.getBoundingClientRect = () => ({ left: 0, top: 0, width: W, height: H });
  const param = () => ({ value: 0, setValueAtTime(v: number) { if (!isFinite(v)) throw Error('音の値が不正'); }, exponentialRampToValueAtTime(v: number) { if (!(v > 0)) throw Error('音の値が0以下 ' + v); }, setTargetAtTime(v: number) { if (!isFinite(v)) throw Error('音の値が不正'); } });
  const nodeA = () => new Proxy<Loose>({ gain: param(), frequency: param(), Q: param(), threshold: param() }, { get: (t, k) => k in t ? t[k] : () => { calls.snd++; }, set: (t, k, v) => (t[k] = v, true) });
  class AC { sampleRate = 8000; currentTime = 0; state = 'suspended'; destination = {}; resume() { this.state = 'running'; return Promise.resolve(); } createGain = nodeA; createBiquadFilter = nodeA; createOscillator = nodeA; createBufferSource = nodeA; createDynamicsCompressor = nodeA; createBuffer(c: number, n: number) { return { getChannelData: () => new Float32Array(n) }; } }
  let sd = seed * 7919 % 2147483647; const M: Math = Object.create(Math, Object.getOwnPropertyDescriptors(Math)); M.random = () => (sd = sd * 16807 % 2147483647) / 2147483647; // 流すたびに同じ結果にする
  const ctx: vm.Context = { console, Math: M, performance: { now: () => now }, devicePixelRatio: dpr, innerWidth: W, innerHeight: H, navigator: {}, AudioContext: AC, matchMedia: () => ({ matches: false }), requestAnimationFrame: (f: (t: number) => void) => { raf = f; }, addEventListener: (t: string, f: Heard) => (wl[t] ??= []).push(f),
    document: { getElementById: (id: string) => id === 'c' ? canvas : { textContent: '' }, createElement: () => createCanvas(1, 1), addEventListener() {}, fonts: { load: () => Promise.resolve() } }, __earTest: (g: T) => { G = g; } };
  ctx.globalThis = ctx; vm.createContext(ctx); ctx.__skip = false; vm.runInContext(fs.readFileSync(src, 'utf8').replace('  draw(); requestAnimationFrame(frame);', '  if (!globalThis.__skip) draw(); requestAnimationFrame(frame);'), ctx);
  const tick = (n = 1) => { for (let i = 0; i < n; i++) { ctx.__skip = i < n - 1 || n === 1 && !api.draw; now += 1000 / 60; const f = raf; raf = null; f!(now); } };
  const ev = (t: string, x: number, y: number, type = 'touch') => (L[t] || []).forEach(f => f({ pointerId: 1, pointerType: type, clientX: x, clientY: y, preventDefault() {} }));
  const shot = (name: string) => { ctx.__skip = false; ctx.__noop = 1; now += 1; const f = raf; raf = null; f!(now); fs.writeFileSync(name, canvas.toBuffer('image/png')); };
  const tool = (i: unknown) => { const b = G!.ui.find(b => b.id === i)!; ev('pointerdown', b.x + b.w / 2, b.y + b.h / 2); ev('pointerup', b.x + b.w / 2, b.y + b.h / 2); tick(4); };
  const api = { draw: false, get G() { return G!; }, tick, ev, shot, tool, calls, H, W, key: (k: string) => wl.keydown.forEach(f => f({ key: k })) };
  return api;
}
