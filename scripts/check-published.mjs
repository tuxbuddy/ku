#!/usr/bin/env node
// Verify the actual release files and compile the examples readers copy.
// Keep the network check separate from the offline site build.
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { setTimeout as delay } from 'node:timers/promises';

import { recommended } from './recommended.mjs';

const frontendZip = `kubuddy-frontend-${recommended.frontend}.zip`;
const previousZip = `ku-frontend-${recommended.frontend}.zip`;
const repositories = [
  ['kubuddy-service', recommended.service, [
    'ku-checksums.txt', 'ku-linux-amd64', 'ku-linux-arm64', 'ku-darwin-arm64',
    'build-manifest.json', 'kubuddy-checksums.txt', 'kubuddy-linux-amd64', 'kubuddy-linux-arm64', 'kubuddy-darwin-arm64',
  ]],
  ['kubuddy-frontend', recommended.frontend, [frontendZip, `${frontendZip}.sha256`, previousZip, `${previousZip}.sha256`]],
  ['kubuddy-sdk', recommended.go, []],
];

async function checkRelease(repo, tag, assets) {
  const url = `https://api.github.com/repos/tuxbuddy/${repo}/releases/tags/${encodeURIComponent(tag)}`;
  const headers = { Accept: 'application/vnd.github+json' };
  if (process.env.GITHUB_TOKEN) headers.Authorization = `Bearer ${process.env.GITHUB_TOKEN}`;
  for (let attempt = 1; attempt <= 3; attempt++) {
    try {
      const response = await fetch(url, {
        headers, redirect: 'error', signal: AbortSignal.timeout(15_000),
      });
      if (!response.ok) throw new Error(`${repo} ${tag} HTTP ${response.status}`);
      const release = await response.json();
      if (release.tag_name !== tag || release.draft || release.prerelease || !release.published_at) {
        throw new Error(`${repo} ${tag} 并非已发布的正式版`);
      }
      for (const name of assets) {
        if (!release.assets.some((a) => a.name === name && a.state === 'uploaded' && a.size > 0)) {
          throw new Error(`${repo} ${tag} 缺少 ${name}`);
        }
      }
      console.log(`✓ ${repo} ${tag} 正式发布与下载文件`);
      return;
    } catch (error) {
      if (attempt === 3) throw error;
      await delay(1000 * attempt);
    }
  }
}

function compileGuide() {
  const markdown = readFileSync(new URL('../src/guide/sdk.md', import.meta.url), 'utf8');
  const snippets = [...markdown.matchAll(/^```go\s*\n([\s\S]*?)^```\s*$/gm)];
  if (!snippets.length) throw new Error('SDK 文档缺少 Go 示例');
  const dir = mkdtempSync(join(tmpdir(), 'kubuddy-guide-'));
  const env = { ...process.env, GOWORK: 'off', GOFLAGS: '' };
  delete env.GITHUB_TOKEN;
  const go = (...args) => execFileSync('go', args, { cwd: dir, env, encoding: 'utf8', stdio: ['ignore', 'pipe', 'inherit'] });
  try {
    for (const [index, [, source]] of snippets.entries()) {
      writeFileSync(join(dir, `sample${index + 1}.go`), source);
    }
    const sdk = 'github.com/tuxbuddy/kubuddy-sdk/go';
    const version = recommended.go.slice('go/'.length);
    go('mod', 'init', 'example.org/kubuddy-guide');
    go('mod', 'edit', `-require=${sdk}@${version}`);
    go('mod', 'tidy');
    const selected = JSON.parse(go('list', '-m', '-json', sdk));
    if (selected.Version !== version || selected.Replace) {
      throw new Error(`Go 示例没有使用正式模块 ${sdk}@${version}`);
    }
    go('build', '-mod=readonly', './...');
    console.log(`✓ ${snippets.length} 个 Go 示例使用 ${sdk}@${version} 编译通过`);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

for (const entry of repositories) await checkRelease(...entry);
compileGuide();
