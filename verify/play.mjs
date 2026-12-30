// 1つのレベルを遊んでいるあいだの、液の量と、残りの決まり。src/game.ts の pour、swab、enter、leave、update、rule を、画面と手触りを抜いて書いたもの
// 前提（ここでは証明しない。test/ で指を流して見ている）: 大物も薄いものも小さいものも、液が0滴でも、時間をかければ取れる
// 簡単にした所: 大物は手前から順に1つずつ。小さいものは、残りが0、1、2以上の3通りだけを区別する。場所は reach.mjs で別に見る
// at: '' 上から、'big' 断面、'film' 薄いもの、'cap' 大物の頭の薄いもの。tank: いまの液、spare: 薄いものを取るあいだ取っておく液、cap: 大物の頭に、まだかぶさっているか
// left: まだ取っていない薄いものごとの、液の残り（-1 はまだ開けていない）。いま開いているものは入れない。どれがどれかは区別しない
export const LEVELS = [ // tank と filmTank は LEVELS と同じ。cap: 最後の薄いものが大物の頭にかぶさっている。refill: 大物を取ると満タンに戻る
  { tank: 20, bigs: 3, sheets: 0, refill: 1 }, { tank: 13, bigs: 3, sheets: 0, refill: 1 }, { tank: 6, bigs: 2, sheets: 0, refill: 1, bag: 1 }, { tank: 13, filmTank: 6, bigs: 2, sheets: 3, refill: 1, bag: 1 }, { tank: 20, bigs: 1, sheets: 2, cap: 1, bag: 1 },
];
export const model = (L, { more = 1, swab = false } = {}) => {
  const full = Math.round(L.tank * more), film = L.filmTank ? Math.round(L.filmTank * more) : 0, start = { at: '', tank: full, spare: 0, bigs: L.bigs, small: 2, cap: !!L.cap, left: Array(L.sheets - (L.cap ?? 0)).fill(-1), used: false };
  const next = s => {
    const out = [], go = (did, to) => out.push([did, { ...s, ...to }]); if (s.tank > 0) go('液を1滴', { tank: s.tank - 1, used: true }); else go('液を1滴', {}); // 0滴なら、何も起きない
    if (swab && s.at === 'big' && s.used && s.tank < full) go('綿棒で1滴戻る', { tank: s.tank + 1 }); // 綿棒の液が戻るのは断面だけ。本物は吸ったぶんしか戻らないが、ここでは、かけたことがあれば何度でも戻るとゆるく見る
    if (s.at === 'big') { go('戻る', { at: '' }); go('大物を取る', { at: '', bigs: s.bigs - 1, tank: L.refill ? full : s.tank }); return out; }
    if (s.at) { const away = { at: '', tank: film ? s.spare : s.tank, spare: 0 }, cap = s.at === 'cap'; go('戻る', cap ? { ...away, cap: true } : { ...away, left: [...s.left, film ? s.tank : 0].sort((a, b) => a - b) }); go('薄いものを取る', away); return out; }
    if (s.small) { go('小さいものを取る', { small: s.small - 1 }); if (s.small === 2) go('小さいものを取る（まだ2つ以上）', {}); go('割れて増える', { small: 2 }); }
    if (s.cap) go('頭の薄いものにふれる', { at: 'cap', cap: false }); else if (s.bigs) go('大物にふれる', { at: 'big' });
    s.left.forEach((v, i) => { if (s.left.indexOf(v) === i) go('薄いものにふれる', { at: 'film', spare: film ? s.tank : 0, tank: film ? (v === -1 ? film : v) : s.tank, left: s.left.toSpliced(i, 1) }); }); return out;
  };
  return { next, start, full, film, goal: s => !s.at && !s.bigs && !s.small && !s.cap && !s.left.length };
};
const things = s => s.bigs + s.left.length + (s.cap ? 1 : 0) + (s.at === 'film' || s.at === 'cap' ? 1 : 0); // 残っている大物と薄いもの
export const checks = M => ({
  next: M.next, starts: [M.start], goal: M.goal,
  rules: { '液は0滴より減らない': s => s.tank >= 0 && s.spare >= 0 && s.left.every(v => v >= -1), '液は満タンをこえない': s => s.tank <= (s.at === 'film' && M.film || M.full) && s.spare <= M.full },
  steps: {
    '液が増えるのは、大物を取ったときと、綿棒だけ': (a, did, b) => { const all = s => s.tank + s.spare + (M.film ? s.left.reduce((t, v) => t + (v === -1 ? M.film : v), 0) : 0); return all(b) <= all(a) || ['大物を取る', '綿棒で1滴戻る'].includes(did); },
    '取り終えたものは戻らない': (a, _, b) => things(b) <= things(a),
  },
});
