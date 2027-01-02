// リンター。まちがいになりやすい書き方だけを見て、見た目（長い行、改行、かっこ）には口を出さない。npm run lint で流す
import js from '@eslint/js'; import ts from 'typescript-eslint'; import globals from 'globals'; import { defineConfig } from 'eslint/config';
export default defineConfig(
  { ignores: ['game.js', 'plugs.js', 'trials/', '**/node_modules/', 'test/shots/'] }, // 書き出したものと、本体に入れる前の試しは見ない
  js.configs.recommended, ts.configs.recommended,
  { rules: {
    'no-empty': ['error', { allowEmptyCatch: true }], // 保存が使えない端末では、だまって続ける
    'no-irregular-whitespace': ['error', { skipTemplates: true }], // 画面の文の全角の空き
    '@typescript-eslint/no-unused-expressions': ['error', { allowTernary: true, allowShortCircuit: true }],
    'prefer-const': 'off', // 変わる値と変わらない値を、1つの let に並べて書いている
    // 知らせるだけで、止めない。入れたときからある分は、動きを変えないように、そのままにしてある
    '@typescript-eslint/no-unused-vars': ['warn', { args: 'none', varsIgnorePattern: '^(makePlug|canalOf|sizeOf)$' }], // この3つは game.ts が使う
    '@typescript-eslint/no-non-null-asserted-optional-chain': 'warn',
    'no-useless-assignment': 'warn',
  } },
  { files: ['src/**/*.ts'], languageOptions: { sourceType: 'script', globals: globals.browser } },
  { files: ['src/types.d.ts'], rules: { 'no-var': 'off' } }, // ページ全体の名前は var でしか書けない
  { files: ['**/*.ts'], ignores: ['src/'], languageOptions: { globals: globals.node } },
);
