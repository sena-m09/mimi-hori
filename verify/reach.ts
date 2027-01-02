// 残ったものの所まで、「奥へ」「手前へ」で必ず行けるかを、本物の game.js の ahead、behind、limit、near で調べる
// 1. はじめの並びから、どの小さいものと薄いものを残しても（残し方の全部）、止まった所のどこからでも、残りの全部に手が届く所へ行ける
// 2. 奥へ落ちた1つが、sink の許す深さのどこ（1きざみの全部）にあっても、どこからでも手が届く所へ行ける
// せき止められている小さいもの（レベル4）は、どれも同じ深さにいるので、6つだけを見る。大物のうしろから出てくるもの（レベル5）は、2 で1つだけ見る
// 手が届く: near が真で、目より奥にある。画面の中の向きや、実際に取れるかは、test/ で指を流して見ている
import { boot } from '../test/run.ts';
export const SAFE = 'はじめの並び', FALLEN = '奥へ落ちたもの';
export function reach(level: number, { src = new URL('../game.js', import.meta.url), layouts = true }: { src?: URL; layouts?: boolean } = {}) {
  const b = boot({ blind: true, src }), G = b.G, A = G.above, T = A.T, cam = A.cam; G.reset(undefined, level); G.bag = []; b.tick();
  if (!A.items.some(i => i.kind === 'flake')) A.items.push({ ...A.chip(12), a: 1, z: 60, z0: 60, where: 'wall' }); for (const i of A.items) i.stuck = false; const dammed = A.dam.front, all = A.items, bigs = all.filter(i => i.kind === 'big').sort((p, q) => p.z - q.z), small = all.filter(i => i.kind !== 'big' && !i.cap).slice(0, dammed ? 6 : 99), cap = all.find(i => i.cap), bad: { what: string; z: number; kind: string; bigs: number; from?: number }[] = []; let looked = 0;
  // cam.z から、「奥へ」「手前へ」で行ける所の全部。go と depart の計算と同じ: 1より近ければ動かない
  const go = (z: number, way: number) => { cam.z = z; const to = way > 0 ? A.ahead() : A.behind() ?? Math.max(0, z - 220); return to === null || Math.abs(to - z) < 1 ? z : to; };
  const stops = (from: number[]) => { const got = new Set(from), todo = [...from]; while (todo.length) { const z = todo.pop()!; for (const w of [1, -1]) { const to = go(z, w); if (!got.has(to)) { got.add(to); todo.push(to); } } } return got; };
  const touch = (i: Item, z: number) => { cam.z = z; return A.near(i) && i.z > z; };
  // 今ある並びで、始まりの所から行ける所の全部について、そこから残りの全部に届くかを見る
  const look = (what: string, from: number[]) => {
    looked++; const spots = [...stops(from)], rest = [...A.rest().filter(i => i.kind !== 'big' && i.z < A.limit() + T.light), ...([A.next()].filter(Boolean) as Big[])]; if (what === FALLEN) for (const i of A.rest()) if (!rest.includes(i) && !A.next()) rest.push(i); // 次の大物より奥にあるものは、大物を抜くまで届かなくてよい
    for (const i of rest) { const back = new Map(spots.map((z): [number, number[]] => [z, []])); for (const z of spots) for (const w of [1, -1]) back.get(go(z, w))?.push(z); const can = spots.filter(z => touch(i, z)), got = new Set(can); while (can.length) for (const z of back.get(can.pop()!)!) if (!got.has(z)) { got.add(z); can.push(z); }
      if (got.size < spots.length) bad.push({ what, z: i.z, kind: i.kind, bigs: A.bigs().length, from: spots.find(z => !got.has(z)) }); }
  };
  const set = (gone: number, keep: Item[]) => { for (const i of all) i.where = 'gone'; bigs.forEach((i, k) => { if (k >= gone) i.where = 'wall'; }); for (const i of keep) i.where = 'wall'; if (cap && gone === bigs.length - 1) cap.where = 'wall'; };
  // 本物で、いちばん奥まで進み、耳かきに乗せたものを穴のまん中の奥で落として、いちばん深く落ちる所を測る
  const deepest = (gone: number, one: Flake) => { set(gone, [one]); cam.z = A.limit(); [cam.x, cam.y] = A.axis(cam.z); const far = cam.z + 400, q = A.at3(...A.axis(far), far); A.tip.sx = q.x; A.tip.sy = q.y; one.where = 'spoon'; A.swap(); if ((one.where as string) !== 'wall') throw Error('落とせなかった'); return one.z; };
  for (let gone = 0; gone <= bigs.length; gone++) {
    const from = gone ? bigs[gone - 1].z - T.stop : 0; // 大物を抜いた所か、入り口から
    if (layouts) for (let m = 0; m < 2 ** small.length; m++) { set(gone, small.filter((_, k) => m >> k & 1)); if (A.rest().length) look(SAFE, [from]); }
    const one = small.find(i => i.kind === 'flake')!, z0 = one.z, deep = Math.floor(deepest(gone, one)); for (let z = 20; z <= deep; z++) { set(gone, [one]); one.z = one.z0 = z; look(FALLEN, [0, A.limit()]); } one.z = one.z0 = z0;
  }
  return { looked, bad };
}
