// はりつく吸盤を、壁の正面の薄いもので使う。引いたまま残るか、残したまま耳かきでこすると早く浮くか、外し方と戻り方
process.env.GEAR = 'hold'; const { boot } = await import('./run.ts'); let bad = 0; const ok = (what: string, v: unknown) => { if (!v) bad++; console.log(v ? 'よし' : 'だめ', what); };
const start = (seed: number) => { const b = boot({ dpr: 1, seed }), G = b.G, F = G.film; b.tick(2); b.tool('lv2'); G.bag = []; b.tick(2); const it = G.above.items.filter(i => i.kind === 'sheet')[1]; G.enter(it); b.tick(50); const f = F.films.at(-1)!, P = (x: number, y: number): [number, number] => [F.O[0] + (f.x + x) * F.S, F.O[1] + (f.y + y) * F.S + F.up];
  const pull = (tool: number) => { b.tool(tool); const e = f.ends.find(e => e.cell.hp <= 0 && !e.cell.under)!; let q!: [number, number]; b.ev('pointerdown', ...P(e.x, e.y)); b.tick(4); for (let i = 0; i < 90; i++) { q = P(e.x + e.nx * i * 1.2, e.y + e.ny * i * 1.2); b.ev('pointermove', ...q); b.tick(); } b.ev('pointerup', ...q); b.tick(3); return q; };
  const rub = (n: number) => { b.tool(1); let k = 0; for (; k < n && G.mode === 'film' && F.films.includes(f); k++) { const c = f.cells.filter(c => c.hp > 0 && !c.dot && (c.near.length < 8 || c.near.some(z => z.hp <= 0)))[0]; if (!c) break; b.ev(k ? 'pointermove' : 'pointerdown', ...P(c.x + Math.sin(k * .25) * 12, c.y + Math.cos(k * .25) * 4)); b.tick(); } b.ev('pointerup', 0, 0); b.tick(3); return k; };
  return { b, G, F, f, it, pull, rub, left: () => f.cells.filter(c => c.hp > 0).length }; };
for (let seed = 1; seed < 4; seed++) {
  let t = start(seed), q = t.pull(2); ok('離しても残る', t.F.pin?.stay); const n = t.left(); t.b.tick(600); ok('待つだけでは終わらず、破れない', t.left() > n * .3 && !t.F.tears); t.b.ev('pointerdown', ...q); t.b.tick(3); ok('持ち直せる', t.F.pin && !t.F.pin.stay); t.b.ev('pointerup', ...q); t.b.tick(3); ok('また残る', t.F.pin?.stay);
  t.b.tool('back'); t.b.tick(60); ok('上からに戻れる', t.G.mode === 'above'); t.G.enter(t.it); t.b.tick(60); ok('開き直すと外れている', t.G.mode === 'film' && !t.F.pin);
  t = start(seed); t.pull(2); const a = t.rub(2400); const u = start(seed), c = u.rub(2400); ok(`引いたままこすると早い ${a} ${c}`, a < c * .85 && !t.F.tears);
  t = start(seed); t.pull(3); ok('ピンセットは、離すと残らない', !t.F.pin);
}
process.exitCode = bad ? 1 : 0;
