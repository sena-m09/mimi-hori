// progress.ts に書いた決まりが、本物の game.js と同じかを見る。たどった状態のすべてに本物を置き、できることを1つずつ本物でも試して、次の状態を比べる
// 1手ずつ全部が合えば、progress.ts で調べた「取りうる状態」は、本物のボタンの動きと一致している。指の動きと「取り終える」までの遊びは、ここでは見ない
// node verify/same.ts 何番目 全体数   分けて同時に流す
import { boot, type Booted } from '../test/run.ts';
import { explore } from './explore.ts'; import { model, checks, RULES, type State } from './progress.ts';
type Real = Booted & { cand?: string }; // cand: 選びかけの強化
const [part, all] = [+(process.argv[2] ?? 0), +(process.argv[3] ?? 1)], M = model(), { states } = explore(checks(M)), src = new URL('../game.js', import.meta.url), KEY = 'mimihori.path5';
const order = (g: string[]) => RULES.gears.filter(q => g.includes(q)), fresh = (store: Record<string, string> = {}): Real => boot({ W: 390, H: 740, blind: true, stock: true, src, path: null, store });
const read = (b: Real): State => { const G = b.G; return { done: G.path.done, clear: [...G.path.clear], owed: G.path.owed, gear: order(G.path.gear), level: G.level, end: G.phase === 'end', ledger: G.ledger, packing: G.packing, bag: G.bag.join(), to: G.picking?.to ?? 0, cand: b.cand ?? '' }; };
const see = (b: Real) => { b.draw = true; b.tick(); b.draw = false; }, press = (b: Real, id: string) => { see(b); const u = b.G.ui.find(u => u.id === id); if (!u) return false; b.ev('pointerdown', u.x + u.w / 2, u.y + u.h / 2); b.ev('pointerup', u.x + u.w / 2, u.y + u.h / 2); return true; };
const finish = (b: Real) => { b.G.tray.push(b.G.above.chip(12)); for (const i of b.G.above.items) i.where = 'gone'; b.tick(); };
const put = (b: Real, s: State) => { const G = b.G; G.path = { done: s.done, clear: s.clear, owed: s.owed, gear: s.gear }; const bag = s.bag ? [s.bag] : []; G.bag = bag; G.reset(undefined, s.level); if (!s.packing) G.bag = bag; /* 入れると、選ぶ画面が閉じる */  if (s.end) finish(b); if (s.ledger !== G.ledger) { b.tick(200); press(b, s.ledger ? 'total' : 'sheet'); } if (s.to) G.visit(s.to); b.cand = ''; if (s.cand) { press(b, 'up' + s.cand); b.cand = s.cand; } };
const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b), wrong: string[] = [], loads = new Set<string>(); let edges = 0;
const plain = (s: State) => Object.fromEntries((['done', 'clear', 'owed', 'gear', 'level', 'end', 'ledger', 'packing', 'bag', 'to', 'cand'] as const).map(k => [k, s[k]])) as unknown as State; // 並びをそろえる
const act = (b: Real, s: State, did: string) => { if (did === '取り終える') finish(b); else if (did === 'again') b.key('r'); else if (!press(b, did)) return 'ボタンがない'; if (did.startsWith('up')) b.cand = did.slice(2); else if (did === 'take' || !b.G.picking || !s.to) b.cand = ''; return ''; };
const b = fresh(); if (!same(b.G.GEARS.map(g => g.id).sort(), [...RULES.gears].sort()) || !same(b.G.ITEMS.map(g => g.id), RULES.items)) wrong.push('強化か、もちものの種類が、progress.ts と違う');
for (let n = part; n < states.length && wrong.length < 5; n += all) {
  const s = plain(states[n]);
  for (const [did, to] of M.next(s)) {
    let c = b, note = '';
    if (did === '開き直す') { const store = JSON.stringify([s.done, s.clear, s.owed, s.gear]); if (loads.has(store)) { edges++; continue; } loads.add(store); c = fresh({ [KEY]: JSON.stringify({ done: s.done, clear: s.clear, owed: s.owed, gear: s.gear }) }); }
    else { put(c, s); const now = read(c); if (!same(now, s)) { wrong.push(`本物を、この状態に置けない: ${JSON.stringify(s)} → ${JSON.stringify(now)}`); break; } if (['next', 'total', 'sheet', 'tour'].includes(did)) c.tick(200); note = act(c, s, did); } // 結果や総合のボタンは、画面が出きってから
    const got = read(c), kept = c.kept[KEY] && JSON.parse(c.kept[KEY]), want = plain(to); edges++;
    if (note || !same(got, want)) wrong.push(`${JSON.stringify(s)} で ${did}: ${note || `本物は ${JSON.stringify(got)}、決まりでは ${JSON.stringify(want)}`}`);
    else if (kept && !same([kept.done, kept.clear, kept.owed, order(kept.gear)], [got.done, got.clear, got.owed, got.gear])) wrong.push(`${JSON.stringify(s)} で ${did}: 保存した中身が、いまの進み具合と違う`);
  }
}
// 並べ直す前の記録から始める人も、同じ始まりになるか
if (part === 0) for (const [name, store, want] of [['初めて', {}, [0, [], 0]], ['前のレベル1の最高点だけ', { 'mimihori.high': '{"1":100}' }, [3, [1], 1]], ['前の3つの最高点', { 'mimihori.high': '{"1":100,"2":100,"3":100}' }, [3, [1], 1]], ['前のレベル2の最高点だけ', { 'mimihori.high': '{"2":100}' }, [3, [], 0]], ['いちばん長い記録だけ', { 'mimihori.longest': '20' }, [3, [], 0]]] as [string, Record<string, string>, [number, number[], number]][]) { const c = fresh(store); if (!same(read(c), plain(M.load(...want, [])))) wrong.push(`${name}の始まり: ${JSON.stringify(read(c))}`); }
for (const w of wrong) console.log('違う', w);
console.log(`本物と比べた手 ${edges}、違い ${wrong.length}`); process.exitCode = wrong.length ? 1 : 0;
