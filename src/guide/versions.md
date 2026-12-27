---
title: 版本与升级
---

# 版本与升级

## 当前安装推荐

| 组件 | 正式版本 | 适用范围 |
| --- | --- | --- |
| 服务端 | [v0.5.5](https://github.com/yi-nology/kubuddy-service/releases/tag/v0.5.5) | 集群查询、部署核对、单项资源读取 |
| 控制台 | [v0.5.3](https://github.com/yi-nology/kubuddy-frontend/releases/tag/v0.5.3) | 可下载的控制台压缩包 |
| Go SDK | [go/v0.9.0](https://github.com/yi-nology/kubuddy-sdk/releases/tag/go/v0.9.0) | 类型化读取与审批计划，扩展能力见[接入说明](/kubuddy/guide/sdk.html) |

这些组件可单独发布。安装时按上表选择各组件，升级前确认已部署的服务端支持所需能力。聚合读取和部分数据库下的变更计划需要后续服务端修复。[历史发布记录](/kubuddy/changelog/)保留每次发布当时的版本组合。

## 升级到 v0.5.3

服务端、控制台和官网使用 `v0.5.3`，Go SDK 使用 `go/v0.7.0`。本版升级 oekit 依赖并清理 kitexotel 弃用接口，观察凭据可选用 `resources` 放开目标 Deployment 名下的 ReplicaSet、Pod、Event，以及按 Pod 选择器归属的 Service。旧策略不写 `resources` 时保持原有的 Deployment 核对行为。详见 [Go SDK 服务接入](/kubuddy/guide/sdk.html)。

## 升级到 v0.5.0

升级前请备份数据库、密钥、现有配置与部署清单。将旧启动参数 `-conf` 和 `conf/config.yaml` 迁至 `-config etc/config.yaml`。PVC 部署要同时更新挂载文件和容器命令。单独替换二进制会导致旧启动参数失效。

请按[迁移清单](https://github.com/yi-nology/kubuddy-service/blob/v0.5.0/docs/upgrade-v0.5.0.md)逐项核对 OIDC、Webhook 响应签名、数据库列和其他客户端调用。使用[多服务观察授权](/kubuddy/guide/sdk.html)前先升级所有服务端副本。

## 两个版本号

KuBuddy 有两个版本号，**语义不同、互不冒充**：

| 名称 | 示例 | 含义 | 出现在哪 |
| --- | --- | --- | --- |
| **产品版本** | `vX.Y.Z`（见本页安装推荐） | KuBuddy 自己的发布版本 | 服务端 `platform.version`、备份导出 `metadata.kubuddyVersion`、登录页右上角、「关于」页、镜像 tag、站点版本页 |
| **上游基线** | `v4.3.3.0` | 本版对齐的 Kuboard v4 版本 | 版本页「上游基线」字段、版本清单 `data/releases.json` 的 `upstreamBaseline` |

**为什么必须分开**：上游基线是**对打基线** —— 它回答「本版对齐原版的哪个发布」，
它一动，对打结论就失去参照。产品版本是 KuBuddy 自己的迭代号，随发布变。

服务端对外**只报产品版本**：诊断接口的 `platform.version`、备份导出的
`metadata.kubuddyVersion` 都是 KuBuddy 自己的版本号；原版对应位置是上游基线
（`v4.3.3.0`）与 `metadata.kuboardVersion` ⇒ 差分台对这两处做**刻意豁免**
（路径级 / 存在性），不算差异，对打能力零损失。

分开之后，KuBuddy 发自己的新版本**不需要**同步发新版 Kuboard，
也不会因为「版本号不一样」而让差分台误判。

## 按组件核对版本

服务端、控制台与官网使用 `vX.Y.Z` 标签。Go SDK 位于模块子目录，仓库标签带 `go/` 前缀，安装命令只写 `@vX.Y.Z`。见[Go SDK 服务接入](/kubuddy/guide/sdk.html)。

- **部署服务端**时，让镜像标签或二进制与选定的服务端版本一致。启动后用诊断页的 `platform.version` 核对运行版本。
- **安装控制台**时，选用已发布的 ZIP，核验同版本的 SHA-256 文件。自行构建时选择对应的前端标签。
- **维护文档**时，将推荐版本写入 `data/recommended.json`，同步更新安装命令。`npm run check:version` 检查站内引用，`npm run check:published` 检查 GitHub 正式发布、下载文件和 SDK 示例编译结果。

## 升级路径

KuBuddy 的数据库变更走「按版本目录的升级脚本」：

```
pkg/ddl/mysql/upgrade/<版本>/...
pkg/ddl/postgre/upgrade/<版本>/...
```

新增一条升级脚本时，还要在 `script-list.yaml` 里登记 ——
登记与落地必须同时进行，否则脚本不会被执行。

::: warning 升级脚本要幂等
升级脚本会被重复执行（重试、回滚再升级）。例如品牌配置的写入用
`UPDATE ... WHERE` 形式，第二次执行影响 0 行 —— 这是**预期行为**，不是缺陷。
:::

## 站点版本页

站点的版本页是**生成物**，不要手工编辑：

```bash
# 改 data/releases.json，然后
npm run gen:changelog     # 重新生成 src/changelog/*
npm run check:changelog    # CI 校验生成物与清单一致
```

逐仓的完整变更记录在各自仓的 CHANGELOG 里，站点不复制 —— 两处维护同一份内容必然漂移。
