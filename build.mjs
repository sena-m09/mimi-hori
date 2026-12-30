// src/*.ts から型だけを消して、ページが読み込む game.js と plugs.js を作る。node build.mjs
// --check を付けると、書き出さずに、いまの game.js と plugs.js が src/ と合っているかだけを見る
import blank from 'ts-blank-space'; import fs from 'node:fs';
const check = process.argv.includes('--check'); let bad = 0;
for (const name of ['game', 'plugs']) {
  const src = fs.readFileSync(new URL(`src/${name}.ts`, import.meta.url), 'utf8'), out = new URL(`${name}.js`, import.meta.url);
  const js = `// src/${name}.ts から作ったもの。直すときは src/${name}.ts を直して npm run build\n` + blank(src, n => { bad++; console.error(`src/${name}.ts: 型を消すだけでは済まない書き方`, n.getText().slice(0, 80)); }).replace(/[ \t]+$/gm, '');
  if (!check) fs.writeFileSync(out, js); else if (!fs.existsSync(out) || fs.readFileSync(out, 'utf8') !== js) { bad++; console.error(`${name}.js が src/${name}.ts と合っていない。npm run build を流す`); }
}
process.exitCode = bad ? 1 : 0;
