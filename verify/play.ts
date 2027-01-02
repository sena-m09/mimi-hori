// 1つのレベルを遊んでいるあいだの、液の量と、残りの決まり。src/game.ts の pour、swab、enter、leave、update、rule を、画面と手触りを抜いて書いたもの
// 前提（ここでは証明しない。test/ で指を流して見ている）: 大物も薄いものも小さいものも、液が0滴でも、時間をかければ取れる
// 簡単にした所: 大物は手前から順に1つずつ。小さいものは、残りが0、1、2以上の3通りだけを区別する。場所は reach.ts で別に見る
// at: '' 上から、'big' 断面、'film' 薄いもの、'cap' 大物の頭の薄いもの。tank: いまの液、spare: 薄いものを取るあいだ取っておく液、cap: 大物の頭に、まだかぶさっているか
// left: まだ取っていない薄いものごとの、液の残り（-1 はまだ開けていない）。いま開いているものは入れない。どれがどれかは区別しない
import type { Next, Rules } from './explore.ts';
interface Level { tank: number; tanks: number[]; sheets: number; filmTank?: number; cap?: number; spill?: number; bag?: number }
export interface State { at: '' | 'big' | 'film' | 'cap'; tank: number; spare: number; bigs: number; small: number; cap: boolean; left: number[] }
export const LEVELS: Level[] = [ // tanks: 大物ごとの液の量（手前から）、tank: 大物がなくなったあとの量。どちらも LEVELS と、大物の作り方に合わせる。cap: 最後の大物の頭に、薄いものがかぶさっている。spill: 大物を取ると、せき止められていた小さいものが出てくる
  { tank: 20, tanks: [20, 20], sheets: 0 }, { tank: 13, tanks: [13], filmTank: 6, sheets: 3 }, { tank: 12, tanks: [12, 12], sheets: 0, bag: 1 }, { tank: 12, tanks: [12, 6, 4], sheets: 0, spill: 1, bag: 1 }, { tank: 10, tanks: [10], filmTank: 10, sheets: 2, spill: 1, bag: 1 },
];
export const model = (L: Level, { more = 1 } = {}) => {
  const fulls = [...L.tanks, L.tank].map(n => Math.round(n * more)), full = (bigs: number) => fulls[L.tanks.length - bigs], film = L.filmTank ? Math.round(L.filmTank * more) : 0, start: State = { at: '', tank: fulls[0], spare: 0, bigs: L.tanks.length, small: 2, cap: !!L.cap, left: Array(L.sheets - (L.cap ?? 0)).fill(-1) };
  const next = (s: State) => { // 綿棒も、液を1滴ずつ使うだけなので、「液を1滴」と同じ
    const out: Next<State>[] = [], go = (did: string, to: Partial<State>) => out.push([did, { ...s, ...to }]); if (s.tank > 0) go('液を1滴', { tank: s.tank - 1 }); else go('液を1滴', {}); // 0滴なら、何も起きない
    if (s.at === 'big') { go('戻る', { at: '' }); go('大物を取る', { at: '', bigs: s.bigs - 1, tank: full(s.bigs - 1), ...(L.spill && { small: 2 }) }); return out; }
    if (s.at) { const away: Partial<State> = { at: '', tank: film ? s.spare : s.tank, spare: 0 }, cap = s.at === 'cap'; go('戻る', cap ? { ...away, cap: true } : { ...away, left: [...s.left, film ? s.tank : 0].sort((a, b) => a - b) }); go('薄いものを取る', away); return out; }
    if (s.small) { go('小さいものを取る', { small: s.small - 1 }); if (s.small === 2) go('小さいものを取る（まだ2つ以上）', {}); go('割れて増える', { small: 2 }); }
    if (s.cap && s.bigs === 1) go('頭の薄いものにふれる', { at: 'cap', cap: false }); else if (s.bigs) go('大物にふれる', { at: 'big' });
    s.left.forEach((v, i) => { if (s.left.indexOf(v) === i) go('薄いものにふれる', { at: 'film', spare: film ? s.tank : 0, tank: film ? (v === -1 ? film : v) : s.tank, left: s.left.toSpliced(i, 1) }); }); return out;
  };
  return { next, start, full, film, goal: (s: State) => !s.at && !s.bigs && !s.small && !s.cap && !s.left.length };
};
const things = (s: State) => s.bigs + s.left.length + (s.cap ? 1 : 0) + (s.at === 'film' || s.at === 'cap' ? 1 : 0); // 残っている大物と薄いもの
export const checks = (M: ReturnType<typeof model>): Rules<State> => ({
  next: M.next, starts: [M.start], goal: M.goal,
  rules: { '液は0滴より減らない': s => s.tank >= 0 && s.spare >= 0 && s.left.every(v => v >= -1), '液は満タンをこえない': s => s.tank <= (s.at === 'film' && M.film || M.full(s.bigs)) && s.spare <= M.full(s.bigs) },
  steps: {
    '液が増えるのは、大物を取ったときだけ': (a, did, b) => { const all = (s: State) => s.tank + s.spare + (M.film ? s.left.reduce((t, v) => t + (v === -1 ? M.film : v), 0) : 0); return all(b) <= all(a) || did === '大物を取る'; },
    '取り終えたものは戻らない': (a, _, b) => things(b) <= things(a),
  },
});
