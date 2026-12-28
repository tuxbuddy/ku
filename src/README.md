---
type: home
title: 首页
heroText: KuBuddy
heroImage: /logo.svg
tagline: Kubernetes 多集群管控平台 · v0.6.2 · 按授权查看集群资源
actions:
  - text: 快速开始
    link: /guide/quickstart.html
    type: primary
  - text: 部署指南
    link: /guide/deploy.html
    type: secondary
  - text: 版本发布记录
    link: /changelog/
    type: secondary
features:
  - title: 多集群统一视图
    details: 集群列表、节点与 Pod 分布、工作负载与服务拓扑集中在一屏。集群接入后资源模型自动展开，含自定义资源（CRD）。
  - title: 资源全生命周期
    details: 工作负载、配置、存储、服务、CRD 的查看 / 编辑 / 创建 / 删除，以及跨集群的 YAML 导入导出。
  - title: Helm 一体化
    details: 仓库管理、Chart 市场、在线安装、Release 视图、回滚与升级，事件流与 Helm 原生事件对齐。
  - title: 权限与审计
    details: 用户、用户组、角色三级模型。集群与命名空间维度授权。MFA 自助绑定。操作审计按资源 / 集群 / 命名空间检索，容器日志流同样落审计。
  - title: 运维健康度
    details: 集群健康检查、系统配置、许可证、备份恢复与异常工作负载聚合，首页直接给出需要处理的事。
  - title: Agent 可治理
    details: 内置 MCP 服务端，41 个工具。写操作默认对 Agent 隐藏，只能走「提议 → 审批 → 执行 → 审计 → 回滚」。
---


<div class="home-punch"><strong>KuBuddy v0.6.2</strong> 镜像内置同版控制台。先在独立空库和测试集群验证授权范围与会话切换，参阅<a href="/ku/guide/versions.html">版本限制和回切说明</a>。</div>

<div class="home-links">
  <a class="chip" href="/ku/guide/quickstart.html">快速开始</a>
  <a class="chip" href="/ku/guide/deploy.html">部署指南</a>
  <a class="chip" href="/ku/guide/sdk.html">Go SDK 接入</a>
  <a class="chip" href="/ku/guide/mcp.html">变更审批</a>
  <a class="chip" href="/ku/guide/versions.html">版本与安装</a>
</div>

## 从源码开始

```sh
git clone --branch v0.6.2 https://github.com/tuxbuddy/ku-service.git
git clone --branch v0.6.2 https://github.com/tuxbuddy/ku-frontend.git
```

[服务端](https://github.com/tuxbuddy/ku-service) · [控制台](https://github.com/tuxbuddy/ku-frontend) · [Go SDK](https://github.com/tuxbuddy/ku-sdk) · [文档](https://github.com/tuxbuddy/ku)

## 按职责分配权限

值班人员可在一个控制台查看多集群资源和事件。发布系统通过独立凭据核对指定 Deployment 的镜像与健康状态。需要执行写操作时，由单独的账号创建变更计划，经审批后执行，再从审计记录追溯结果。
