// 状態を全部たどる、小さなモデル検査。始まりの状態から、できることを残らず試し、行き着く状態がなくなるまで続ける
// next(状態) は [したこと, 次の状態] の並び。rules は、どの状態でも成り立つはずのこと。steps は、どの1手でも成り立つはずのこと
// goal は「ここまで来れば終わり」。どの状態からも goal へ行ける道が残っているかを、goal から逆にたどって調べる
// 破れたら、始まりからそこまでの、いちばん短い手順を返す。first なら、1つ見つけた所でやめる
const key = (s: unknown) => JSON.stringify(s);
export type Next<S> = [did: string, to: S];
export interface Rules<S> { starts: S[]; next: (s: S) => Next<S>[]; rules?: Record<string, (s: S) => boolean>; steps?: Record<string, (a: S, did: string, b: S) => boolean>; goal?: (s: S) => boolean; max?: number; first?: boolean }
export interface Broken<S> { name: string; start: S; did: string[]; state: S }
export function explore<S>({ starts, next, rules = {}, steps = {}, goal, max = 5e6, first = false }: Rules<S>) {
  const id = new Map<string, number>(), states: S[] = [], from: ([number, string] | null)[] = [], back: number[][] = [], bad: Broken<S>[] = []; let edges = 0;
  const add = (s: S, f: [number, string] | null) => { const k = key(s); let n = id.get(k); if (n === undefined) { n = states.length; if (n >= max) throw Error(`状態が${max}個をこえた。調べ切れていない`); id.set(k, n); states.push(s); from.push(f); back.push([]); for (const [name, ok] of Object.entries(rules)) if (!ok(s)) report(name, n); } return n; };
  const trail = (n: number) => { const t: string[] = []; for (let k = n; from[k]; k = from[k]![0]) t.unshift(from[k]![1]); let k = n; while (from[k]) k = from[k]![0]; return { start: states[k], did: t, state: states[n] }; };
  const report = (name: string, n: number, did?: string) => { if (bad.some(b => b.name === name)) return; const t = trail(n); if (did) t.did.push(did); bad.push({ name, ...t }); }; // 同じ決まりの破れは、最初の1つ（いちばん短い手順）だけ
  for (const s of starts) add(s, null);
  for (let n = 0; n < states.length && !(first && bad.length); n++) for (const [did, s] of next(states[n])) { const to = add(s, [n, did]); back[to].push(n); edges++; for (const [name, ok] of Object.entries(steps)) if (!ok(states[n], did, s)) report(name, n, did); }
  if (goal && !(first && bad.length)) {
    const can = new Uint8Array(states.length), todo: number[] = []; states.forEach((s, n) => { if (goal(s)) { can[n] = 1; todo.push(n); } }); while (todo.length) for (const n of back[todo.pop()!]) if (!can[n]) { can[n] = 1; todo.push(n); }
    const lost = can.indexOf(0); if (lost >= 0) report('どこからでも最後まで行ける', lost);
  }
  return { states, edges, bad };
}
