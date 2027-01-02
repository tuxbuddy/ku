# 部署指南

> **安装范围**　以下步骤供独立的测试环境验证。共享访问前请用不同权限的账号验收，核对[版本、授权限制与回切方法](/kubuddy/guide/versions.html)。

## 选择部署方式

发布镜像 `ghcr.io/tuxbuddy/kubuddy-service:v0.10.0` 支持 Linux amd64 和 arm64，内含同版本控制台。请按镜像摘要固定部署。二进制部署请校验 [服务端 v0.10.0](https://github.com/tuxbuddy/kubuddy-service/releases/tag/v0.10.0) 和 [控制台 v0.10.0](https://github.com/tuxbuddy/kubuddy-frontend/releases/tag/v0.10.0) 的下载文件。

已有实例请先更新部署和回退脚本中的镜像地址。将 `ghcr.io/tuxbuddy/ku-service` 换成 `ghcr.io/tuxbuddy/kubuddy-service`，保留 v0.6.2、v0.6.3、v0.6.5 或 v0.6.6 对应的标签和摘要。旧镜像路径不提供重定向。

## 配置数据库

按[快速开始](/kubuddy/guide/quickstart.html)准备独立空库，通过环境变量注入凭据。MySQL 使用 `DB_DRIVER=mysql` 和 `DB_URL=jdbc:mysql://db.example:3306/kubuddy`。PostgreSQL 使用 `DB_DRIVER=postgresql` 和 `DB_URL=jdbc:postgresql://db.example:5432/kubuddy`。请按实际数据库启用 TLS 和证书校验。数据库用户需要在专用库内创建表和索引的权限。

首次安装可能因网络、存储配额或权限不足而中断。遇到不完整的表结构时服务拒绝继续写入。先检查错误原因，改用新的空库重试，保留原库供排查。

## Kubernetes

以下命令用于新安装。从旧模板升级时，给渲染命令加上 `KUBUDDY_LEGACY_NAMES=1`，保持已有的 Deployment 名、Pod 标签和选择器。如果启用了 Nacos 并沿用旧的默认 HTTP 注册名，请显式设置 `NACOS_SERVICE_NAME=ku-service`。已有自定义名称保持原值。先[核对原位升级步骤](https://github.com/tuxbuddy/kubuddy-service/blob/v0.10.0/deploy/k8s-home/README.md#旧实例原位升级)，避免让两个工作负载共用一个库。

1. 为当前环境选择正确的集群上下文，准备 `kubuddy` 命名空间。将环境变量文件作为 `kubuddy-install` Secret 注入。示例在[部署模板说明](https://github.com/tuxbuddy/kubuddy-service/blob/v0.10.0/deploy/k8s-home/README.md)。
2. 在已核验的服务端源代码目录中，设置 `DIGEST` 为镜像的多架构摘要，执行下列命令。

```sh
./scripts/render-deploy-manifest.sh v0.10.0 "$DIGEST" kubuddy.yaml
kubectl apply -f kubuddy.yaml
kubectl -n kubuddy rollout status deployment/kubuddy-service
kubectl -n kubuddy port-forward service/kubuddy 8080:8080 19095:19095
```

3. 检查 `/readyz` 并登录。入口配置 TLS，保持控制台和 API 同源。服务发现可通过 `NACOS_ADDR`、`NACOS_NAMESPACE_ID`、`NACOS_GROUP` 及对应环境凭据配置。按命名空间隔离不同环境，限制网络访问。
4. 为每个调用服务分配独立授权。服务端挂载 `policy.json`，调用方只读挂载自己的 `client.json`。见 [SDK 接入](/kubuddy/guide/sdk.html)。

## 二进制与反向代理

使用[同版本配置](https://github.com/tuxbuddy/kubuddy-service/blob/v0.10.0/etc/config.yaml)，把 `STATIC_LOCATIONS` 指向含 `index.html` 的目录。以非特权用户执行 `./kubuddy-linux-amd64 -config ./etc/config.yaml`，按主机平台替换文件名。

| 端口 | 内容 | 建议 |
| --- | --- | --- |
| 8080 | 控制台、HTTP API、MCP、探针与运维接口 | 通过受信的 HTTPS 入口提供 |
| 9090 | Kitex RPC | 仅允许授权的内部调用方 |
| 19095 | 日志流、终端与事件流 | 限制可访问路径和网络来源，保持长连接 |

在开放流量前验证新旧账户隔离、登录回调、目标集群只读查询和审计记录。需要多副本部署时先配置共享缓存及外部持久存储，再验证各副本的会话和观察授权一致。
