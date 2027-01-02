// 共有したリンクに出る題名、説明、画像のタグが、実物と合っているかを見る
import assert from 'node:assert/strict'; import { readFileSync } from 'node:fs'; import test from 'node:test';
const root = new URL('../../', import.meta.url), read = (f: string) => readFileSync(new URL(f, root)), html = read('index.html').toString(), HOME = read('src/game.ts').toString().match(/const HOME = '([^']+)'/)![1];
const meta = (k: string) => html.match(new RegExp(`<meta (?:property|name)="${k}" content="([^"]*)">`))?.[1], href = (rel: string) => html.match(new RegExp(`<link rel="${rel}"[^>]* href="([^"]*)">`))?.[1], size = (f: string) => { const b = read(f); assert.equal(b.toString('latin1', 1, 4), 'PNG'); return [b.readUInt32BE(16), b.readUInt32BE(20)]; };
test('共有のタグのアドレスは、共有の文に入れるアドレスと同じ', () => { assert.equal(meta('og:url'), HOME); assert.equal(href('canonical'), HOME); });
test('題名、説明、大きい画像の指定がある', () => { for (const k of ['description', 'og:title', 'og:description', 'og:image:alt']) assert.ok(meta(k), k); assert.equal(meta('twitter:card'), 'summary_large_image'); });
test('画像は全部のアドレスで書いてあり、書いた大きさのとおり', () => { const at = meta('og:image')!; assert.ok(at.startsWith(HOME)); assert.deepEqual(size(at.slice(HOME.length)), [+meta('og:image:width')!, +meta('og:image:height')!]); });
test('X に出る画像は、ほかの共有先に出る画像と同じ', () => { assert.equal(meta('twitter:image'), meta('og:image')); });
test('アイコンがある', () => { assert.deepEqual(size(href('icon')!), [64, 64]); assert.deepEqual(size(href('apple-touch-icon')!), [180, 180]); });
