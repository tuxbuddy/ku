# 快速开始

> **先隔离试用**　服务端和控制台都用 v0.11.0。新装请使用独立空库和测试集群。旧版 0.6.0 和 0.6.1 存在列表权限和会话详情问题，请勿混用。保留原实例和原入口，按[同版验收和回切说明](/kubuddy/guide/versions.html)检查。

准备一个独立的 MySQL 8 或 PostgreSQL 16 空库和只访问此库的数据库用户。在本地测试时，以当前用户创建权限为 `0600` 的环境变量文件 `install.env`，写入以下五项并替换所有示例值。数据库主机需能从服务端所在网络访问。

```dotenv
DB_DRIVER=postgresql
DB_URL=jdbc:postgresql://db.example:5432/kubuddy
DB_USERNAME=kubuddy
DB_PASSWORD=<数据库用户密码>
KUBUDDY_ADMIN_DEFAULT_PASSWORD=<新建随机管理员密码，最多 72 字节>
```

## 分别启动服务端与控制台

从 v0.11.0 开始，后端镜像只提供 API 和运维接口。以下示例让浏览器通过同一个本机端口访问两个容器。只有后端读取 `install.env`。前端镜像需要包读取权限。请先登录 `ghcr.io`，也可用下文的公开 ZIP 和对应前端源码中的 `scripts/deploy/Dockerfile` 与 `nginx.conf` 构建本地镜像，替换示例中的前端镜像名。下载并核对[示例网关配置](https://github.com/tuxbuddy/kubuddy-frontend/blob/v0.11.0/scripts/deploy/local-gateway.conf) 后启动。

```sh
curl -fsSL https://raw.githubusercontent.com/tuxbuddy/kubuddy-frontend/v0.11.0/scripts/deploy/local-gateway.conf -o local-gateway.conf
docker network create kubuddy-demo
docker run -d --name kubuddy --network kubuddy-demo --env-file install.env \
  -p 127.0.0.1:19095:19095 ghcr.io/tuxbuddy/kubuddy-service:v0.11.0
docker run -d --name kubuddy-frontend --network kubuddy-demo \
  --read-only --tmpfs /tmp:rw,noexec,nosuid,size=16m --cap-drop=ALL \
  ghcr.io/tuxbuddy/kubuddy-frontend:v0.11.0
docker run -d --name kubuddy-gateway --network kubuddy-demo \
  -v "$PWD/local-gateway.conf:/etc/nginx/conf.d/default.conf:ro" \
  -p 127.0.0.1:8080:8080 nginx:stable-alpine@sha256:83cc137be6094da4a311e2882a048eb15d463ff06250f4c05dd611d27468bdce
```

在另一个终端执行 `curl -fsS http://127.0.0.1:8080/readyz`。服务就绪后，打开 `http://127.0.0.1:8080/`，使用 `admin` 登录并修改初始密码。新密码请遵守实例的密码策略，默认最多 24 个字符。首登改密后，从启动配置移除初始化口令，保留同一测试库重建实例。确认旧口令失效、新口令可用，再用测试账号核对授权。

## 使用二进制

从[服务端 v0.11.0](https://github.com/tuxbuddy/kubuddy-service/releases/tag/v0.11.0)下载目标平台的程序、`kubuddy-checksums.txt` 和 `build-manifest.json`。从[控制台 v0.11.0](https://github.com/tuxbuddy/kubuddy-frontend/releases/tag/v0.11.0)下载 `kubuddy-frontend-v0.11.0.zip` 和同名的 `.sha256` 文件。使用新目录，在 Linux 上执行下列命令检查文件。

```sh
sha256sum --check --ignore-missing kubuddy-checksums.txt
sha256sum --check kubuddy-frontend-v0.11.0.zip.sha256
unzip kubuddy-frontend-v0.11.0.zip -d public
```

按[部署指南](/kubuddy/guide/deploy.html)获取服务端配置文件，设置以上环境变量并启动对应二进制。使用独立的静态服务提供 `public`，在同一域名下[分流页面与 API](https://github.com/tuxbuddy/kubuddy-frontend/blob/v0.11.0/scripts/deploy/README.md)。

如果无法直接拉取控制台镜像，可在对应标签的前端源码目录中准备校验通过的 ZIP，执行以下命令，再将上方的控制台镜像名换为 `kubuddy-frontend-local:v0.11.0`。

```sh
ctx=$(mktemp -d)
cp scripts/deploy/Dockerfile scripts/deploy/nginx.conf "$ctx/"
unzip -q kubuddy-frontend-v0.11.0.zip -d "$ctx/public"
docker build -t kubuddy-frontend-local:v0.11.0 "$ctx"
./scripts/deploy/smoke.sh kubuddy-frontend-local:v0.11.0 "$ctx/public"
```

## 从源码构建

```sh
git clone --branch v0.11.0 https://github.com/tuxbuddy/kubuddy-service.git
git clone --branch v0.11.0 https://github.com/tuxbuddy/kubuddy-frontend.git
(cd kubuddy-service && make build)
(cd kubuddy-frontend && pnpm install --frozen-lockfile && pnpm run build:ele)
```

在服务端目录运行 `bin/kubuddy -config etc/config.yaml`。单独发布 `kubuddy-frontend/apps/web-ele/dist`，按上面的示例配置同源入口。Go、Node.js 和 pnpm 版本按各仓库的版本文件安装。
