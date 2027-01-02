// 指を流す確認を、まとめて同時に流す。どれかがだめなら、終了コードが1になる。1つだけ流すときは、だめだった行のコマンドを test/ で打つ
// 解き方が画面に出ないように、だめだったときも、中身ではなくコマンドだけを出す
import { spawn } from 'node:child_process'; import { availableParallelism } from 'node:os'; import fs from 'node:fs';
const ALL = 'motor,hold,spring,foam,fork,wide', LV = [1, 2, 3, 4, 5], none = (out: string) => { const r = JSON.parse(out.trim().split('\n').at(-1)!); return r.全部 > 0 && !r.丸ごと && !r.終わらない; };
type Job = [what: string, cmd: string, good: (out: string) => boolean, env?: Record<string, string>];
const JOBS: Job[] = [ // [見ること, コマンド, 出力の見方, 環境変数]。長いものから先に流す
  ['ねばり: 考えない引き方では、丸ごと抜けない', 'gear.ts naive 2', none], ['ねばりと曲がり角を合わせたもの: 考えない引き方では、丸ごと抜けない', 'gear.ts naive 5 4', none], ['曲がり角: 考えない引き方では、丸ごと抜けない', 'gear.ts naive 3 2', none],
  ...LV.map((n): Job => [`レベル${n}: 9通りの指で、最後まで取れる`, `many.ts 1 9 ${n}`, out => /詰まり 0\s*$/.test(out), { MAX: '900' }]),
  ['曲がり角: ピンセットだけでは、丸ごと抜けない', 'gear.ts pinch 3 4', none], ['ねばり: ピンセットだけでは、丸ごと抜けない', 'gear.ts pinch 2 4', none],
  ...LV.map((n): Job => [`レベル${n}: でたらめに触っても、壊れない`, `monkey.ts 7 150 ${n}`, out => /^ok /m.test(out)]),
  ['ふくらむ大物: 考えない引き方では、丸ごと抜けない', 'level7.ts naive 1 2,3,6,11,23,32', none], ['曲がりくねった耳: どの道具でも、戻って開き直しても、最後まで引き出せる', 'wind.ts 1 3', () => true],
  ['ずるずる: どの道具でも、戻って開き直しても、最後まで取れる', 'chain.ts 1 5 1', () => true], ['ゾウの耳: どの道具でも、戻って開き直しても、最後まで取れる', 'giant.ts 5 1', () => true],
  ['こぶをゆるめる: 上限があり、まるごとのままで、ゆるめただけでは抜けない', 'loose.ts 4', () => true],
  ['知恵の輪: 考えずに動かしつづけても、削れてほどける', 'worn.ts 5 3', () => true],
  ...LV.map((n): Job => [`レベル${n}: 塗り直しを省いても、同じ絵になる`, `picture.ts 3 900 ${n}`, out => /^ok /m.test(out)]),
  ...LV.map((n): Job => [`レベル${n}: 強化を全部持っても、最後まで取れる`, `many.ts 3 3 ${n}`, out => /詰まり 0\s*$/.test(out), { MAX: '900', GEAR: ALL }]), ['ねばり: 強化した道具で考えずに引いても、丸ごと抜けるのは1割まで', 'gear.ts geared 2 3', out => { const r = JSON.parse(out.trim().split('\n').at(-1)!); return r.丸ごと <= r.全部 * .1 && !r.終わらない; }, { GEAR: ALL }],
  ['曲がり角: 強化していても、考えた引き方で抜ける', 'gear.ts solve 3 3', out => { const r = JSON.parse(out.trim().split('\n').at(-1)!); return r.丸ごと >= r.全部 * .8 && !r.終わらない; }, { GEAR: ALL }],
  ...['3 3', '5 3'].map((q): Job => ['曲がり角のある大物: 強化した道具で考えずに引いても、丸ごと抜けない', `gear.ts geared ${q}`, none, { GEAR: ALL }]),
  ...LV.map((n): Job => [`レベル${n}: ぜんぶ強化して、でたらめに触っても、壊れない`, `monkey.ts 9 120 ${n}`, out => /^ok /m.test(out), { GEAR: ALL }]),
  ['はりつく吸盤を、薄い膜で使える', 'filmhold.ts', () => true], ['筒むき: 強化ともちものが効き、戻って開き直しても続きから取れる', 'tube.ts', () => true],
  ...LV.map((n): Job => [`レベル${n}: ボーナスを足しても、丁寧に取るのがいちばん高い`, `bonus.ts hands ${n} 3`, out => JSON.parse(out.trim().split('\n').at(-1)!).丁寧がいちばん]),
  ['どれを1つ割っても、割らずにゆっくり取ったほうが高い', 'bonus.ts cuts', out => { const r = JSON.parse(out.trim()); return r.比べた数 > 1000 && !r.割ったほうが得; }],
  ['せき止められた耳: どちらから抜いても、何が起きても、最後まで取れる', 'dam.ts 2', () => true], ['総合の点: 5つの合計、内訳、最高点、やり直し、続きから', 'tour.ts', () => true],
  ['レベルが1つずつ開き、強化を選べる', 'gear.ts path', out => out.includes('よし') && !out.includes('だめ')],
];
const cwd = new URL('.', import.meta.url), t0 = Date.now(); fs.mkdirSync(new URL('shots/', cwd), { recursive: true }); let bad = 0, n = 0;
const run = ([what, cmd, good, env]: Job) => new Promise<void>(done => { const t = Date.now(), p = spawn(process.execPath, cmd.split(' '), { cwd, env: { ...process.env, GEAR: '', ...env } }); let out = '', err = ''; p.stdout.on('data', d => { out += d; }); p.stderr.on('data', d => { err += d; });
  p.on('close', code => { let ok = false; try { ok = code === 0 && good(out); } catch {} if (!ok) bad++; console.log(ok ? 'よし' : 'だめ', what, `${Math.round((Date.now() - t) / 1000)}秒`, ok ? '' : `node ${cmd}${err ? '\n' + err.trim().split('\n').filter(s => /Error/.test(s)).slice(0, 1) : ''}`); done(); }); });
await Promise.all(Array.from({ length: availableParallelism() }, async () => { while (n < JOBS.length) await run(JOBS[n++]); }));
console.log(`${JOBS.length}個のうち、だめ ${bad}（${Math.round((Date.now() - t0) / 1000)}秒）`); process.exitCode = bad ? 1 : 0;
