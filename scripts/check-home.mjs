// Check the published HTML and the stylesheets it actually loads. A successful
// VuePress build alone does not catch a changed userStyle entry point.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

import { recommended } from './recommended.mjs';

const dist = new URL('../src/.vuepress/dist/', import.meta.url);
const read = (name) => readFileSync(new URL(name, dist), 'utf8');
const html = read('index.html');
const headings = [...html.matchAll(/<h1\b[^>]*>([\s\S]*?)<\/h1>/g)];
assert.equal(headings.length, 1, '首页应有一个主标题');
const heading = headings[0][1].replace(/<[^>]+>/g, '');
assert.match(heading, /KuBuddy/);
assert.doesNotMatch(heading, /v\d+\.\d+\.\d+/, '安装版本不应进入主标题');
const version = html.match(/href="\/kubuddy\/guide\/versions\.html">([^<]+)<\/a>/);
assert.equal(version?.[1], recommended.service, '首页版本与推荐组合不一致');

const sheets = [...html.matchAll(/<link\b[^>]*\brel="stylesheet"[^>]*>/g)]
  .map(([link]) => link.match(/\bhref="\/kubuddy\/(assets\/[^"]+\.css)"/)?.[1])
  .filter(Boolean);
const css = sheets.map(read).join('\n');
assert.ok(css.includes('.kubuddy-start') && css.includes('.kubuddy-release'),
  '首页样式缺失，请核对 VuePress 主题的样式入口');
for (const file of ['logo.svg', 'favicon.svg']) {
  const strokes = read(file).match(/<path\b[^>]*\bstroke="[^"]+"[^>]*>/g) || [];
  assert.ok(strokes.length && strokes.every((path) => path.includes('fill="none"')),
    file + ' 的 K 形折线不应被填充');
}
console.log('✓ 首页标题、推荐版本、样式与默认图标');
