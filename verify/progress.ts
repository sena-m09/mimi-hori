// レベルの開放と、道具の強化ともちものの決まり。src/game.ts の climb、visit、takeGear、offers、choose を、画面と手触りを抜いて書いたもの
// done: 次のレベルまで開いている、clear: 取り終えたレベル、owed: まだ選んでいない強化の数、gear: 選んだ強化、level: いまのレベル、end: 取り終えた画面か、ledger: 総合の点の画面か、packing: もちものを選ぶ画面か、bag: 選んだもちもの、to: 強化を選ぶ画面なら、そのあと始めるレベル（0 は選ぶ画面でない）、cand: 選びかけ
import type { Next, Rules } from './explore.ts';
export interface State { done: number; clear: number[]; owed: number; gear: string[]; level: number; end: boolean; ledger: boolean; packing: boolean; bag: string; to: number; cand: string }
type Kept = Pick<State, 'done' | 'clear' | 'owed' | 'gear' | 'bag'>; type Model = ReturnType<typeof model>;
export const RULES = { levels: 5, bags: [0, 0, 1, 1, 1], gifts: [0, 1, 2, 3, 5, 6], items: ['swab', 'light'], gears: ['motor', 'hold', 'spring', 'foam', 'fork', 'wide'], offers: [['motor', 'hold', 'foam'], ['spring', 'wide', 'motor', 'hold', 'foam']] };
export const model = (R = RULES) => {
  const offers = (s: State) => { const left = R.gears.filter(g => !s.gear.includes(g)), now = (R.offers[s.gear.length] ?? []).filter(g => left.includes(g)).slice(0, 3); return now.length ? now : left; };
  const all = Array.from({ length: R.levels }, (_, i) => i + 1), latest = (s: Pick<State, 'clear'>) => all.find(n => !s.clear.includes(n)) ?? R.levels, opened = (s: State, n: number) => n <= s.done + 1;
  const reset = (s: Kept, level: number): State => ({ ...s, level, end: false, ledger: false, packing: !!R.bags[level - 1], to: 0, cand: '' });
  const visit = (s: State, level: number): State => s.owed ? { ...s, to: level, cand: '' } : reset(s, level);
  const load = (done: number, clear: number[], owed: number, gear: string[]) => { const s = reset({ done, clear, owed, gear, bag: '' }, latest({ clear })); return s.owed ? visit(s, s.level) : s; }; // ページを開いたところ
  const order = (g: string[]) => R.gears.filter(q => g.includes(q));
  const next = (s: State) => {
    const out: Next<State>[] = [['開き直す', load(s.done, s.clear, s.owed, s.gear)]], go = (did: string, to: State) => out.push([did, to]);
    if (s.to) { // 強化を選ぶ画面。ほかのボタンは効かない
      for (const g of offers(s)) go('up' + g, { ...s, cand: g }); go('again', s);
      if (offers(s).includes(s.cand)) go('take', visit({ ...s, owed: s.owed - 1, gear: order([...s.gear, s.cand]), to: 0, cand: '' }, s.to)); return out;
    }
    for (let n = 1; n <= R.levels; n++) go('lv' + n, opened(s, n) ? visit(s, n) : s);
    go('again', reset(s, s.level)); if (s.ledger) { go('sheet', { ...s, ledger: false }); go('tour', visit(s, 1)); } else if (s.end && (s.clear.length === R.levels || s.level === R.levels)) go('total', { ...s, ledger: true }); else if (s.end) go('next', opened(s, s.level + 1) ? visit(s, s.level + 1) : s);
    if (s.packing) { R.items.forEach((q, i) => go('kit' + i, { ...s, bag: s.bag === q ? '' : q })); go('start', { ...s, packing: false }); }
    else if (!s.end) go('取り終える', { ...s, end: true, ledger: s.level === R.levels, ...(!s.clear.includes(s.level) && { clear: [...s.clear, s.level].sort(), done: Math.max(s.done, s.level), owed: Math.max(s.gear.length + s.owed, R.gifts[s.clear.length + 1]) - s.gear.length }) });
    return out;
  };
  return { next, load, offers, opened, latest };
};
// 初めての人と、並べ直す前から遊んでいた人（前のレベル1を取り終えた人と、そうでない人）
export const starts = (M: Model) => [M.load(0, [], 0, []), M.load(3, [1], 1, []), M.load(3, [], 0, [])];
export const checks = (M: Model, R = RULES): Rules<State> => ({
  next: M.next, starts: starts(M), goal: s => s.clear.length === R.levels && !s.owed,
  rules: {
    '取り終えたレベルは、開いている': s => s.clear.every(n => n <= s.done), '開いていないレベルにはいない': s => s.level <= s.done + 1 && s.level <= R.levels,
    '強化は、取り終えたレベルの数で決まる分だけ': s => s.owed >= 0 && s.owed + s.gear.length === R.gifts[s.clear.length],
    '同じ強化を2つ持たない': s => new Set(s.gear).size === s.gear.length,
    '選ぶ画面には、選べるものがある': s => !s.to || s.owed > 0 && M.offers(s).length > 0,
    'もちものは、持てる数まで': s => !s.bag || R.items.includes(s.bag),
  },
  steps: {
    'レベルは、いま取り終えたものの次だけが開く': (a, did, b) => b.done === a.done || did === '取り終える' && a.level === a.done + 1 && b.done === a.done + 1,
    '選んだ強化も、開いたレベルもなくならない': (a, _, b) => b.done >= a.done && a.clear.every(n => b.clear.includes(n)) && a.gear.every(g => b.gear.includes(g)),
    '強化が増えるのは、選んだときの1つだけ': (a, did, b) => b.gear.length === a.gear.length || did === 'take' && b.gear.length === a.gear.length + 1 && b.owed === a.owed - 1,
  },
});
