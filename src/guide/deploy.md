# 部署指南

> **安装范围**　以下步骤供独立的测试环境验证。共享访问前请用不同权限的账号验收，核对[版本、授权限制与回切方法](/kubuddy/guide/versions.html)。

## 选择部署方式

服务端 `ghcr.io/tuxbuddy/kubuddy-service:v0.11.0` 和控制台 `ghcr.io/tuxbuddy/kubuddy-frontend:v0.11.0` 各自支持 Linux amd64 和 arm64，使用各自的镜像摘要独立部署。二进制部署请校验 [服务端 v0.11.0](https://github.com/tuxbuddy/kubuddy-service/releases/tag/v0.11.0) 和 [控制台 v0.11.0](https://github.com/tuxbuddy/kubuddy-frontend/releases/tag/v0.11.0) 的下载文件。

已有实例请先更新部署和回退脚本中的镜像地址。将 `ghcr.io/tuxbuddy/ku-service` 换成 `ghcr.io/tuxbuddy/kubuddy-service`，保留 v0.6.2、v0.6.3、v0.6.5 或 v0.6.6 对应的标签和摘要。旧镜像路径不提供重定向。

## 配置数据库

按[快速开始](/kubuddy/guide/quickstart.html)准备独立空库，通过环境变量注入凭据。MySQL 使用 `DB_DRIVER=mysql` 和 `DB_URL=jdbc:mysql://db.example:3306/kubuddy`。PostgreSQL 使用 `DB_DRIVER=postgresql` 和 `DB_URL=jdbc:postgresql://db.example:5432/kubuddy`。请按实际数据库启用 TLS 和证书校验。数据库用户需要在专用库内创建表和索引的权限。

首次安装可能因网络、存储配额或权限不足而中断。遇到不完整的表结构时服务拒绝继续写入。先检查错误原因，改用新的空库重试，保留原库供排查。

## Kubernetes

以下命令用于新安装。从旧模板升级时，给渲染命令加上 `KUBUDDY_LEGACY_NAMES=1`，保持已有的 Deployment 名、Pod 标签和选择器。如果启用了 Nacos 并沿用旧的默认 HTTP 注册名，请显式设置 `NACOS_SERVICE_NAME=ku-service`。已有自定义名称保持原值。先[核对原位升级步骤](https://github.com/tuxbuddy/kubuddy-service/blob/v0.11.0/deploy/k8s-home/README.md#旧实例原位升级)，避免让两个工作负载共用一个库。

1. 为当前环境选择正确的集群上下文，准备 `kubuddy` 命名空间。将环境变量文件作为 `kubuddy-install` Secret 注入。示例在[部署模板说明](https://github.com/tuxbuddy/kubuddy-service/blob/v0.11.0/deploy/k8s-home/README.md)。
2. 在已核验的服务端源代码目录中，设置 `DIGEST` 为镜像的多架构摘要，执行下列命令。

```sh
./scripts/render-deploy-manifest.sh v0.11.0 "$DIGEST" kubuddy.yaml
kubectl apply -f kubuddy.yaml
kubectl -n kubuddy rollout status deployment/kubuddy-service
kubectl -n kubuddy get service kubuddy
```

3. 从对应的控制台仓库运行[独立部署脚本](https://github.com/tuxbuddy/kubuddy-frontend/blob/v0.11.0/scripts/deploy/README.md)，将 `FRONTEND_DIGEST` 设置为前端镜像的多架构摘要。新建入口时替换示例域名、入口类型和证书名。拉取私有包时追加 `--pull-secret` 指定已有的仓库凭据，也可先同步到内部仓库并核对摘要。无包读取权限时可按[快速开始](/kubuddy/guide/quickstart.html)使用公开 ZIP 构建独立前端镜像。

```sh
python3 scripts/deploy/render.py --namespace kubuddy \
  --image "ghcr.io/tuxbuddy/kubuddy-frontend@$FRONTEND_DIGEST" \
  --host console.example.com --ingress-class nginx --tls-secret console-tls > console.json
kubectl apply --dry-run=server -f console.json
kubectl apply -f console.json
kubectl -n kubuddy rollout status deployment/kubuddy-frontend
```

4. 已有入口时，省略域名、入口类型和证书三个参数，避免重复创建根路由。将脚本中的路径规则合并到现有入口，保留原有 TLS、访问限制和其他路径。首次拆分请先部署前端并切换路由，确认页面与 API 同源可达，再升级后端。回切时先恢复可提供旧页面的后端，再恢复原有入口。
5. 检查 `/readyz`、`/version`、`/login` 并登录。服务发现可通过 `NACOS_ADDR`、`NACOS_NAMESPACE_ID`、`NACOS_GROUP` 及对应环境凭据配置。按命名空间隔离不同环境，限制网络访问。
6. 为每个调用服务分配独立授权。服务端挂载 `policy.json`，调用方只读挂载自己的 `client.json`。见 [SDK 接入](/kubuddy/guide/sdk.html)。

## 二进制与反向代理

使用[同版本配置](https://github.com/tuxbuddy/kubuddy-service/blob/v0.11.0/etc/config.yaml)。默认不提供静态文件，请把控制台 ZIP 解压到单独的静态服务器。需要兼容旧版外部目录挂载时才显式设置 `STATIC_LOCATIONS`。以非特权用户执行 `./kubuddy-linux-amd64 -config ./etc/config.yaml`，按主机平台替换文件名。

| 端口 | 内容 | 建议 |
| --- | --- | --- |
| 前端 8080 | 控制台、静态资源 | 同域入口的根路径 |
| 后端 8080 | HTTP API、MCP、探针与运维接口 | 由同域入口按路径转发，限制运维接口的访问 |
| 9090 | Kitex RPC | 仅允许授权的内部调用方 |
| 19095 | 日志流、终端与事件流 | 限制可访问路径和网络来源，保持长连接 |

在开放流量前验证新旧账户隔离、登录回调、目标集群只读查询和审计记录。需要多副本部署时先配置共享缓存及外部持久存储，再验证各副本的会话和观察授权一致。
