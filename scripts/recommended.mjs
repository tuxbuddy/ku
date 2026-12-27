import { readFileSync } from 'node:fs';

export const recommended = JSON.parse(
  readFileSync(new URL('../data/recommended.json', import.meta.url), 'utf8'),
);

for (const key of ['service', 'frontend', 'go']) {
  const tag = recommended[key];
  const pattern = key === 'go'
    ? /^go\/v(?:0|[1-9]\d*)(?:\.(?:0|[1-9]\d*)){2}$/
    : /^v(?:0|[1-9]\d*)(?:\.(?:0|[1-9]\d*)){2}$/;
  if (typeof tag !== 'string' || !pattern.test(tag)) {
    throw new Error(`data/recommended.json 缺少有效的 ${key} 正式标签`);
  }
}
