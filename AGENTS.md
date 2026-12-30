# ミミホリ 開発ガイド

耳垢を液、耳かき、吸引の3つの道具で抜く、ブラウザのパズルゲーム。素の JavaScript と canvas で動き、ビルドはない。`index.html` を開けば遊べる。ファイルの役割と遊び方は `README.md` にある。

パスとコマンドは、このファイルがあるディレクトリが基準。親のディレクトリから起動した場合は、git の操作も含めて、先にここへ移る。

## 決まっていること

作者が遊んで決めたことなので、頼まれずに変えない。

- 名前は「ミミホリ」。
- 適当にこするだけで済むゲームにはしない。雑にこすると耳が縮んで遠回りになる。
- 耳の反応は、おおらかめの今の加減でよい。
- レベル2の難しさは、今がちょうどいい。

加減と難しさは、`game.js` 先頭の `T` と、レベル2の塊 `LEVELS` の数字でほぼ決まる。`T` には両方のレベルに効く数字があるので、片方のために変えたときも両方を確かめる。

## 直したあとの確認

最初に1回、作業ツリーごとに入れる。

```sh
(cd test && npm install --no-package-lock)
```

`game.js` を直したら、まとめて同時に流す。

```sh
(
  cd test && mkdir -p shots
  node force.mjs > shots/force.txt 2>&1 &
  node many.mjs 3 > shots/many.txt 2>&1 &
  node many3.mjs 3 > shots/many3.txt 2>&1 &
  node monkey.mjs 7 > shots/monkey.txt 2>&1 &
  node monkey2.mjs 7 > shots/monkey2.txt 2>&1 &
  wait
  tail -n 20 shots/{force,many,many3,monkey,monkey2}.txt
)
```

結果は `test/shots/` に残り、git には入らない。詰まっても終了コードは 0 のままなので、出力を読む。

- `force`: どの行も `"終わり":true`。`gentle` から `firm` までは塊が `"18"`（丸ごと）、`rough`、`wild`、`onwax` は割れて、かかる秒数も延びる。
- `many`: 「詰まり」の行が出ない。
- `many3`: 最後が「詰まり 0」。でたらめな手順なので「丸ごと」も 0 に近い。
- `monkey`、`monkey2`: `ok` で始まる行が出る。「終わった回」の数は流すたびに変わり、0 でもよい。

`T`、`LEVELS`、塊や液の動きを変えたら、レベル2の総当たりも4つに分けて流す。

```sh
(
  cd test && mkdir -p shots
  for i in 0 1 2 3; do node grid.mjs $i 4 13 > shots/grid$i.txt 2>&1 & done
  wait
  cat shots/grid?.txt | python3 sum.py | sed -n 1p
)
```

今の難しさは「90 まるごと 22 24% 詰まり 0」。2行目以降にはレベル2の解き方が出るので、1行目だけを見る。

見た目を変えたら `(cd test && node play.mjs all && node outlook.mjs)` を流し、`test/shots/` の画像を開いて見る。音、手触り、実際のブラウザでの表示はこの確認ではわからないので、未確認と伝える。

## 気をつけること

- `test/run.mjs` は `game.js` を文字列として読み、`draw(); requestAnimationFrame(frame);` の行と、末尾の `__earTest` を使って動かす。どちらかを変えるときは `test/run.mjs` も合わせる。
- このリポジトリは公開されている。鍵や個人の情報、ほかのプロジェクトの話を、コード、コミット、PR に書かない。
