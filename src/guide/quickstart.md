# 快速开始

> **先隔离试用**　服务端和控制台都用 v0.10.1。新装请使用独立空库和测试集群。旧版 0.6.0 和 0.6.1 存在列表权限和会话详情问题，请勿混用。保留原实例和原入口，按[同版验收和回切说明](/kubuddy/guide/versions.html)检查。

准备一个独立的 MySQL 8 或 PostgreSQL 16 空库和只访问此库的数据库用户。在本地测试时，以当前用户创建权限为 `0600` 的环境变量文件 `install.env`，写入以下五项并替换所有示例值。数据库主机需能从服务端所在网络访问。

```dotenv
DB_DRIVER=postgresql
DB_URL=jdbc:postgresql://db.example:5432/kubuddy
DB_USERNAME=kubuddy
DB_PASSWORD=<数据库用户密码>
KUBUDDY_ADMIN_DEFAULT_PASSWORD=<新建随机管理员密码，最多 72 字节>
```

## 启动带控制台的镜像

```sh
docker run --name kubuddy --env-file install.env \
  -p 127.0.0.1:8080:8080 -p 127.0.0.1:19095:19095 \
  ghcr.io/tuxbuddy/kubuddy-service:v0.10.1
```

在另一个终端执行 `curl -fsS http://127.0.0.1:8080/readyz`。服务就绪后，打开 `http://127.0.0.1:8080/`，使用 `admin` 登录并修改初始密码。新密码请遵守实例的密码策略，默认最多 24 个字符。首登改密后，从启动配置移除初始化口令，保留同一测试库重建实例。确认旧口令失效、新口令可用，再用测试账号核对授权。

## 使用二进制

从[服务端 v0.10.1](https://github.com/tuxbuddy/kubuddy-service/releases/tag/v0.10.1)下载目标平台的程序、`kubuddy-checksums.txt` 和 `build-manifest.json`。从[控制台 v0.10.1](https://github.com/tuxbuddy/kubuddy-frontend/releases/tag/v0.10.1)下载 `kubuddy-frontend-v0.10.1.zip` 和同名的 `.sha256` 文件。使用新目录，在 Linux 上执行下列命令检查文件。

```sh
sha256sum --check --ignore-missing kubuddy-checksums.txt
sha256sum --check kubuddy-frontend-v0.10.1.zip.sha256
unzip kubuddy-frontend-v0.10.1.zip -d public
```

按[部署指南](/kubuddy/guide/deploy.html)获取服务端配置文件，设置以上环境变量及 `STATIC_LOCATIONS`，启动对应二进制。

## 从源码构建

```sh
git clone --branch v0.10.1 https://github.com/tuxbuddy/kubuddy-service.git
git clone --branch v0.10.1 https://github.com/tuxbuddy/kubuddy-frontend.git
(cd kubuddy-service && make build)
(cd kubuddy-frontend && pnpm install --frozen-lockfile && pnpm run build:ele)
```

在服务端目录运行 `bin/kubuddy -config etc/config.yaml`，将 `STATIC_LOCATIONS` 指向控制台构建输出 `apps/web-ele/dist` 的绝对路径。Go、Node.js 和 pnpm 版本按各仓库的版本文件安装。
