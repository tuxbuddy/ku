# 版本与安装

## 隔离环境的配对版本

| 组件 | 发布 | 用途 |
| --- | --- | --- |
| 服务端 | [v0.11.0](https://github.com/tuxbuddy/kubuddy-service/releases/tag/v0.11.0) | 二进制、校验文件与构建清单 |
| 控制台 | [v0.11.0](https://github.com/tuxbuddy/kubuddy-frontend/releases/tag/v0.11.0) | 独立控制台镜像、ZIP 与校验文件 |
| Go SDK | [go/v0.11.0](https://github.com/tuxbuddy/kubuddy-sdk/releases/tag/go/v0.11.0) | Go 依赖使用 `v0.11.0` |
| 官网 | [v0.11.0](https://github.com/tuxbuddy/kubuddy/releases/tag/v0.11.0) | 文档和部署模板 |

## 旧版升级

从 v0.11.0 开始，服务端镜像移除了控制台。请先[单独部署前端并切换同源路由](/kubuddy/guide/deploy.html)，再更新后端。分别保存两端镜像摘要和入口配置，以便独立回滚。

## 从短名版本迁移

| 使用场景 | 迁移方法 |
| --- | --- |
| 旧仓库和书签 | 使用 `tuxbuddy/kubuddy`、`kubuddy-service`、`kubuddy-frontend`、`kubuddy-sdk`。在每个检出目录用 `git remote set-url origin` 指向对应新地址。原 `/ku/` 文档入口保留。 |
| 镜像和发布文件 | 使用 `ghcr.io/tuxbuddy/kubuddy-service:v0.11.0`。旧镜像路径不提供重定向。v0.6.2、v0.6.3、v0.6.5 和 v0.6.6 仅更改仓库名，保留原标签和摘要。二进制和 ZIP 的新旧名称内容相同，分别使用对应的校验文件。历史版本按当时发布的名称下载。 |
| Kubernetes 和 Nacos | 新装使用 `kubuddy-service`。已有短名实例保留原 Deployment、Pod 标签和选择器。若需沿用旧的默认 HTTP 注册名，显式设置 `NACOS_SERVICE_NAME=ku-service`。既有自定义名称保持原值。见[原位升级步骤](https://github.com/tuxbuddy/kubuddy-service/blob/v0.11.0/deploy/k8s-home/README.md#旧实例原位升级)。 |
| Go 客户端 | 旧路径固定 `github.com/tuxbuddy/ku-sdk/go@v0.10.1`，请勿在旧路径使用 `@latest`。迁移时替换全部导入，更新模块版本并重新编译。见[接入指南](/kubuddy/guide/sdk.html)。 |

保留原配置、控制台目录、数据库备份和镜像摘要。切勿让两套工作负载共用一个库。更名不修改 API 组、RPC 注册名 `kubuddy-rpc`、数据库结构或凭据格式。

## 同版验收与旧版限制

v0.6.6 包含[服务端的授权过滤修复](https://github.com/tuxbuddy/kubuddy-service/pull/152)和[控制台的会话清理修复](https://github.com/tuxbuddy/kubuddy-frontend/pull/122)。请一起更新，使用独立测试账号完成下列检查后再决定是否切换入口。

1. 用有权访问两个命名空间的用户打开列表，再换成只能访问一个命名空间的用户。核对首屏、总数、后续各页与缓存命中结果。
2. 撤销访问权限并重新请求，确认未授权的对象已从列表和详情中移除。会话失效后检查详情清空，迟到的旧响应不会重新填入页面。
3. 重新创建同名资源并核对 UID。新 Go 客户端使用 `github.com/tuxbuddy/kubuddy-sdk/go v0.11.0`，登记新的观察凭据后核对事件和授权范围。

**旧版限制**　2026-12-27 UTC 测试的 0.6.0 和 0.6.1 均通过 MySQL 与 PostgreSQL 空库首登、改密和重启，但两版都出现过列表超出命名空间范围、会话失效后旧详情仍可见的问题。请勿用这两版提供共享访问。详见[安装与授权实测](https://github.com/tuxbuddy/kubuddy-service/blob/e95af159c53da13f4f7066df4822ae694bc7160a/docs/installation-check.md)和[浏览器复核](https://github.com/tuxbuddy/kubuddy-frontend/blob/a117ff8954f9320687cd4317501b6fe60e00cf6c/docs/browser-check.md)。

## 安装前检查

KuBuddy 数据库结构版本未变。新实例必须使用单独的空库和新的观察凭据。请保留原实例和原库，验证新实例的身份提供方、集群连接、权限与审计后再切换流量。请勿把老库的表或会话复制到新库，也不要手工补写数据库版本标记。

首次创建管理员需要设置 `KUBUDDY_ADMIN_DEFAULT_PASSWORD`。重启只校验数据库标记与必需表，修改此变量不会重置管理员密码。`-skip-ddl` 同样会验证表结构。

## 核实运行版本

在控制台查看服务端诊断的 `platform.version`。二进制与发布页的校验文件比对，容器核实镜像摘要。Go 进程使用 `go version -m` 检查模块来源和依赖版本。

## 失败时回切

1. 停止测试入口的新请求，清点待审批、执行中和已完成的变更。保留审计与测试库，另行核对集群实际状态。恢复数据库不会撤销集群变更。
2. 切回保留的旧实例、原服务器配置和原库。使用原版本控制台及匹配的旧客户端，重新登录，复核只读查询和拒绝结果。
3. 对照集群 UID、工作负载 UID 和权限范围。若旧入口不可用，先在隔离空库中检验备份恢复结果。不要将两代实例同时指向一个库。
