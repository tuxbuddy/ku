#!/usr/bin/env node
import { existsSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const SITE = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const SRC = join(SITE, 'src')
const CHANGELOG_DIR = join(SRC, 'changelog')
const MANIFEST = join(SRC, '.vuepress', 'changelog-manifest.json')

// --- 读清单 ---------------------------------------------------------------
const manifestPath = join(SITE, 'data', 'releases.json')
const manifest = JSON.parse(readFileSync(manifestPath, 'utf8'))
const releases = manifest.releases

if (!Array.isArray(releases) || releases.length === 0) {
  console.error('❌ data/releases.json 里没有 releases')
  process.exit(1)
}

// --- 校验清单 -------------------------------------------------------------
const problems = []
const seen = new Set()
for (const rel of releases) {
  if (!/^v\d+\.\d+\.\d+$/.test(rel.version ?? '')) {
    problems.push(`版本号格式不对：${rel.version}（期望 vX.Y.Z）`)
  }
  if (seen.has(rel.version)) {
    problems.push(`版本号重复：${rel.version}`)
  }
  seen.add(rel.version)
  if (!/^\d{4}-\d{2}-\d{2}$/.test(rel.date ?? '')) {
    problems.push(`${rel.version} 的日期格式不对：${rel.date}（期望 YYYY-MM-DD）`)
  }
  // 上游基线：本版对齐的 Kubuddy v4 版本（4 段）。
  // ⚠️ 它是服务端 pkg/version.UpstreamVersion 的**副本** —— 服务端那一份是真相源，
  //    这里是站点要展示的值。改了一边忘了另一边 ⇒ 由 check-version-consistency.mjs
  //    的跨仓对账判红（两个仓都在本地时）。
  for (const key of ['service', 'frontend', 'site', 'go']) {
    if (!rel.repos?.[key]) {
      problems.push(`${rel.version} 缺少 repos.${key}`)
    }
  }
  if (rel.repos?.go && !/^go\/v\d+\.\d+\.\d+$/.test(rel.repos.go)) {
    problems.push(`${rel.version} 的 Go SDK 标签格式不对`)
  }
  if (!Array.isArray(rel.highlights) || rel.highlights.length === 0) {
    problems.push(`${rel.version} 没有 highlights`)
  }
}
if (problems.length > 0) {
  console.error('❌ data/releases.json 校验未通过：')
  for (const p of problems) console.error('   ' + p)
  process.exit(1)
}

// --- 渲染 -----------------------------------------------------------------
function detailPage(rel) {
  const links = [
    ['服务端', 'kubuddy-service', rel.repos.service],
    ['控制台', 'kubuddy-frontend', rel.repos.frontend],
    ['Go SDK', 'kubuddy-sdk', rel.repos.go],
    ['文档与部署清单', 'kubuddy', rel.repos.site],
  ].map(([label, repo, tag]) => `- [${label} ${tag}](https://github.com/tuxbuddy/${repo}/releases/tag/${tag})`)
  return `---
title: KuBuddy ${rel.version}
---

# KuBuddy ${rel.version}

${rel.date} · ${rel.summary}

## 主要变更

${rel.highlights.map(item => `- ${item}`).join('\n')}

## 下载

${links.join('\n')}

[安装前检查](/kubuddy/guide/versions.html) · [服务接入](/kubuddy/guide/sdk.html)
`
}

function indexPage(releases) {
  return `---
title: 版本发布记录
---

# 版本发布记录

| 发布 | 日期 | 服务端与控制台 | Go SDK |
| --- | --- | --- | --- |
${releases.map(rel => `| [${rel.version}](/kubuddy/changelog/${rel.version}.html) | ${rel.date} | ${rel.repos.service} · ${rel.repos.frontend} | ${rel.repos.go} |`).join('\n')}

服务端诊断中的 \`platform.version\` 和快照中的 \`metadata.kubuddyVersion\` 标识实际服务版本。SDK 使用单独的 Go 模块标签。

[部署指南](/kubuddy/guide/deploy.html) · [Go SDK 接入](/kubuddy/guide/sdk.html)
`
}

const generated = new Map()
generated.set(join(CHANGELOG_DIR, 'README.md'), indexPage(releases))
for (const rel of releases) {
  generated.set(join(CHANGELOG_DIR, `${rel.version}.md`), detailPage(rel))
}
generated.set(
  MANIFEST,
  JSON.stringify(
    releases.map((r) => ({ link: `/changelog/${r.version}.html`, text: r.version })),
    null,
    2,
  ) + '\n',
)

// --- 写入 / 校验 ----------------------------------------------------------
const check = process.argv.includes('--check')
const drift = []

for (const [path, content] of generated) {
  const exists = existsSync(path)
  const current = exists ? readFileSync(path, 'utf8') : ''
  if (current.trimEnd() !== content.trimEnd()) {
    drift.push(path)
    if (!check) {
      mkdirSync(dirname(path), { recursive: true })
      writeFileSync(path, content)
    }
  }
}

// 清单里已删除的版本，对应的详情页也要清掉（否则侧栏没有、页面还在 ⇒ 孤儿页）
if (existsSync(CHANGELOG_DIR)) {
  const wanted = new Set(releases.map((r) => `${r.version}.md`))
  for (const name of readdirSync(CHANGELOG_DIR)) {
    if (!/^v\d+\.\d+\.\d+\.md$/.test(name)) continue
    if (!wanted.has(name)) {
      if (check) { drift.push(join(CHANGELOG_DIR, name)); continue }
      rmSync(join(CHANGELOG_DIR, name))
      console.log(`   清理孤儿版本页：changelog/${name}`)
    }
  }
}

if (check) {
  if (drift.length > 0) {
    console.error('❌ 版本页与 data/releases.json 不一致，请跑 npm run gen:changelog：')
    for (const p of drift) console.error('   ' + p.replace(SITE + '/', ''))
    process.exit(1)
  }
  console.log(`✅ 版本页与 data/releases.json 一致（${releases.length} 个版本）`)
} else {
  console.log(`✅ 已生成版本页（${releases.length} 个版本）`)
}
