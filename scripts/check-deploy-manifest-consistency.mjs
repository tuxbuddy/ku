#!/usr/bin/env node
/**
 * 官网和服务端发放相同的部署模板与说明。发布工作流检出推荐版本，
 * 通过 KUBUDDY_SERVICE_DIR 指定对照目录，逐字节比对两个文件。
 * 本地单仓构建仍检查模板关键字段，并报告是否进行了跨仓比对。
 */
import { existsSync, readFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const SITE = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const FILES = ['deploy/k8s-home/10-kubuddy-image.yaml.tmpl', 'deploy/k8s-home/README.md'];

for (const file of FILES) {
  if (!existsSync(join(SITE, file))) throw new Error(`Missing ${file}`);
}
const template = readFileSync(join(SITE, FILES[0]), 'utf8');
for (const field of ['image: __KUBUDDY_IMAGE__', 'name: kubuddy-install', 'name: kubuddy-rpc', 'namespace: kubuddy', 'path: /readyz']) {
  if (!template.includes(field)) throw new Error(`Missing deployment field ${field}`);
}
const serviceCandidates = [
  process.env.KUBUDDY_SERVICE_DIR,
  join(SITE, '..', 'kubuddy-service'),
].filter(Boolean);

const serviceDir = serviceCandidates.find((dir) => existsSync(join(dir, 'deploy', 'k8s-home')));
if (!serviceDir) {
  if (process.env.KUBUDDY_SERVICE_DIR) throw new Error('Missing KUBUDDY_SERVICE_DIR');
  console.log('本地部署清单检查通过。未检出服务端仓库。');
  process.exit(0);
}

let failed = false;
for (const rel of FILES) {
  const mine = join(SITE, rel);
  const theirs = join(serviceDir, rel);
  if (!existsSync(theirs)) {
    console.error(`❌ 服务端仓缺少 ${rel}（${theirs}）`);
    failed = true;
    continue;
  }
  const a = readFileSync(mine);
  const b = readFileSync(theirs);
  if (!a.equals(b)) {
    console.error(`❌ ${rel} 与服务端仓不一致（${theirs}）—— 以服务端仓为运维面真相源同步本仓`);
    failed = true;
  } else {
    console.log(`✅ ${rel} 与服务端仓一致`);
  }
}

if (failed) {
  console.error('');
  console.error('home-k8s 清单跨仓一致性门禁未通过。');
  process.exit(1);
}
console.log('');
console.log('home-k8s 清单跨仓一致性门禁通过。');
