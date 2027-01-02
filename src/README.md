---
type: home
title: 首页
hero:
  name: KuBuddy
  text: Kubernetes 多集群管理
  tagline: 跨集群查看工作负载、Pod 和事件。<br>按权限提交变更，回查审批和执行记录。
  image:
    src: /cluster-map.svg
    alt: KuBuddy 连接多个独立集群
  actions:
    - text: 快速开始
      link: /guide/quickstart.html
    - text: 部署指南
      link: /guide/deploy.html
      theme: alt
---

<div class="kubuddy-intro">
  <div class="kubuddy-release">
    <a href="/kubuddy/guide/versions.html">v0.11.0</a>
    <p>镜像含同版控制台。试用需独立空库和测试集群。</p>
    <a href="/kubuddy/changelog/">版本记录 <span aria-hidden="true">→</span></a>
  </div>
  <nav class="kubuddy-start" aria-label="按任务选文档">
    <a href="/kubuddy/guide/architecture.html">
      <svg viewBox="0 0 24 24" aria-hidden="true"><rect x="8" y="3" width="8" height="6" rx="1.5"/><rect x="2" y="15" width="8" height="6" rx="1.5"/><rect x="14" y="15" width="8" height="6" rx="1.5"/><path d="M12 9v3H6v3m6-3h6v3"/></svg>
      <strong>了解系统架构</strong>
      <span>查看控制台、服务端和集群如何通信，确认每一端的权限范围。</span>
    </a>
    <a href="/kubuddy/guide/sdk.html">
      <svg viewBox="0 0 24 24" aria-hidden="true"><path d="m7 6-5 6 5 6m10-12 5 6-5 6M14 3l-4 18"/></svg>
      <strong>接入 Go SDK</strong>
      <span>为发布系统签发只读凭据，按 UID 核对部署、镜像和资源状态。</span>
    </a>
    <a href="/kubuddy/guide/mcp.html">
      <svg viewBox="0 0 24 24" aria-hidden="true"><path d="m12 2 8 3v6c0 5-4 9-8 11-4-2-8-6-8-11V5Z"/><path d="m8.5 11.5 2.5 2.6 4.8-5"/></svg>
      <strong>审批 Agent 变更</strong>
      <span>检查 MCP 提议的目标和差异，审批后跟踪执行结果与回滚记录。</span>
    </a>
  </nav>
</div>

## 从源码开始

控制台与服务端各自发布镜像。请分别部署配套版本，通过同一域名访问页面和 API。

```sh
git clone --branch v0.11.0 https://github.com/tuxbuddy/kubuddy-service.git
git clone --branch v0.11.0 https://github.com/tuxbuddy/kubuddy-frontend.git
```

[服务端](https://github.com/tuxbuddy/kubuddy-service) · [控制台](https://github.com/tuxbuddy/kubuddy-frontend) · [Go SDK](https://github.com/tuxbuddy/kubuddy-sdk) · [文档](https://github.com/tuxbuddy/kubuddy)

## 控制台能做什么

- **资源管理**　按集群查看节点、工作负载、服务拓扑与自定义资源。维护配置、存储和 Helm 发布，核对升级与回滚事件。
- **权限与审计**　按用户组、角色、集群和命名空间分配权限。查看操作审计和容器日志访问记录。
- **日常值班**　检查集群健康、异常工作负载与备份情况。为自动化工具单独设置访问范围，写操作走变更审批。
