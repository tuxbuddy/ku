#!/usr/bin/env node
import { execSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

import { recommended } from './recommended.mjs';

const SITE = resolve(dirname(fileURLToPath(import.meta.url)), '..');

/**
 * 调 git。参数逐个加引号 —— 不加会被 shell 展开。
 */
const git = (...args) =>
  execSync(
    `git ${args
      .map((a) => `'${String(a).replace(/'/g, "'\\''")}'`)
      .join(' ')}`,
    { cwd: SITE, encoding: 'utf8', stdio: ['pipe', 'pipe', 'ignore'] },
  ).trim();

const fail = (msg) => {
  console.error(`❌ ${msg}`);
  process.exitCode = 1;
};

const pkg = JSON.parse(readFileSync(join(SITE, 'package.json'), 'utf8'));
const version = pkg.version;
const manifest = JSON.parse(
  readFileSync(join(SITE, 'data', 'releases.json'), 'utf8'),
);
const releases = manifest.releases ?? [];

// 核对安装命令、模块版本和发布链接。
function checkInstallVersions(repos) {
  const check = (path, pattern, expected) => {
    const source = readFileSync(join(SITE, path), 'utf8');
    const contents = path === 'src/guide/versions.md'
      ? source.split(/^## /m).find((section) => section.startsWith('隔离环境的配对版本\n')) ?? ''
      : source;
    const matches = [...contents.matchAll(pattern)];
    if (!expected || !matches.length) {
      fail(`${path} 缺少安装示例或对应的发布标签（${pattern.source}）`);
      return;
    }
    for (const [command, actual] of matches) {
      if (actual !== expected) {
        fail(`${path} 中的 ${command} 应使用 ${expected}`);
      }
    }
  };
  for (const path of ['src/README.md', 'src/guide/quickstart.md']) {
    for (const repo of ['service', 'frontend']) {
      const clone = new RegExp(`git clone --branch (\\S+) https://github\\.com/tuxbuddy/kubuddy-${repo}\\.git`, 'g');
      check(path, clone, repos[repo]);
    }
  }
  const quickstart = 'src/guide/quickstart.md';
  const deploy = 'src/guide/deploy.md';
  const versions = 'src/guide/versions.md';
  const sdk = 'src/guide/sdk.md';
  for (const path of [quickstart, deploy, versions]) {
    check(path, /kubuddy-service\/(?:releases\/(?:tag|download)|blob)\/([^/)\s]+)/g, repos.service);
    check(path, /kubuddy-frontend\/releases\/(?:tag|download)\/([^/)\s]+)/g, repos.frontend);
  }
  check(versions, /kubuddy-sdk\/releases\/tag\/(go\/[^/)\s]+)/g, repos.go);
  check(quickstart, /kubuddy-frontend-(v[\d.]+)\.zip/g, repos.frontend);
  for (const path of [quickstart, deploy]) {
    check(path, /ghcr\.io\/tuxbuddy\/kubuddy-service:([^`\s]+)/g, repos.service);
    check(path, /ghcr\.io\/tuxbuddy\/kubuddy-frontend:([^`\s]+)/g, repos.frontend);
    check(path, /kubuddy-frontend\/blob\/([^/)\s]+)/g, repos.frontend);
  }
  check(sdk, /kubuddy-service\/(?:releases\/tag|blob)\/([^/)\s]+)/g, repos.service);
  const moduleVersion = repos.go?.replace(/^go\//, '');
  check(sdk, /go get github\.com\/tuxbuddy\/kubuddy-sdk\/go@(\S+)/g, moduleVersion);
  check(sdk, /go install github\.com\/tuxbuddy\/kubuddy-sdk\/go\/cmd\/kubuddy-observer@(\S+)/g, moduleVersion);
  check(sdk, /kubuddy-sdk\/(?:blob|releases\/tag)\/(go\/[^/)\s]+)/g, repos.go);
}

if (releases.length === 0) {
  fail('data/releases.json 里没有 releases');
} else {
  const latest = releases[0];
  // 当前安装推荐与历史发布记录互相独立。
  checkInstallVersions(recommended);
  // package.json 用 npm 惯例（不带 v），版本清单用 tag 惯例（带 v）⇒ 比较前统一去前缀
  const siteVersion = String(latest.repos?.site ?? '').replace(/^v/, '');
  if (siteVersion !== version) {
    fail(
      `package.json version（${version}）与最新发布条目 ${latest.version} 的 repos.site（${latest.repos?.site}）不一致`,
    );
  } else {
    console.log(`✅ package.json version 与版本页一致（${version}）`);
  }

  for (const [key, value] of Object.entries(recommended)) {
    if (latest.repos?.[key] !== value) fail(`${key} 的发布版本和安装版本不一致`);
  }
  const service = process.env.KUBUDDY_SERVICE_DIR ?? join(SITE, '..', 'kubuddy-service');
  const file = join(service, 'pkg', 'version', 'version.go');
  if (existsSync(file)) {
    const current = readFileSync(file, 'utf8').match(/DefaultVersion\s*=\s*"(v[\d.]+)"/)?.[1];
    if (current !== recommended.service) fail(`服务端源码为 ${current}，预期 ${recommended.service}`);
  } else if (process.env.KUBUDDY_SERVICE_DIR) {
    fail('指定的服务端目录缺少版本文件');
  }
}

const argTag = (() => {
  const i = process.argv.indexOf('--tag');
  return i > -1 ? process.argv[i + 1] : undefined;
})();

let tag = argTag;
if (!tag) {
  try {
    tag = git('describe', '--tags', '--exact-match', 'HEAD');
  } catch {
    tag = '';
  }
}

if (tag) {
  const tagVersion = tag.replace(/^v/, '');
  if (tagVersion !== version) {
    fail(`tag ${tag} 与 package.json version ${version} 不一致`);
  } else {
    console.log(`✅ tag ${tag} 与版本号一致`);
  }
} else {
  console.log('· HEAD 未落在 tag 上（开发态），跳过 tag 对账');
}

if (process.exitCode) {
  console.error('');
  console.error('版本号门禁未通过。');
} else {
  console.log('');
  console.log(`版本号门禁通过：${version}`);
}
