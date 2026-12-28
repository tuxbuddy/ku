# 快速开始

> **先隔离试用**　服务端和控制台都用 v0.6.2。新装请使用独立空库和测试集群。旧版 0.6.0 和 0.6.1 存在列表权限和会话详情问题，请勿混用。保留原实例和原入口，按[同版验收和回切说明](/ku/guide/versions.html)检查。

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
  -p 127.0.0.1:9090:9090 -p 127.0.0.1:19095:19095 \
  ghcr.io/tuxbuddy/ku-service:v0.6.2
```

在另一个终端执行 `curl -fsS http://127.0.0.1:19095/readyz`。服务就绪后，打开 `http://127.0.0.1:9090/`，使用 `admin` 登录并修改初始密码。首登改密后，从启动配置移除初始化口令，保留同一测试库重建实例。确认旧口令失效、新口令可用，再用测试账号核对授权。

## 使用二进制

从[服务端 v0.6.2](https://github.com/tuxbuddy/ku-service/releases/tag/v0.6.2)下载目标平台的程序、`ku-checksums.txt` 和 `build-manifest.json`。从[控制台 v0.6.2](https://github.com/tuxbuddy/ku-frontend/releases/tag/v0.6.2)下载 `ku-frontend-v0.6.2.zip` 和同名的 `.sha256` 文件。使用新目录，在 Linux 上执行下列命令检查文件。

```sh
sha256sum --check --ignore-missing ku-checksums.txt
sha256sum --check ku-frontend-v0.6.2.zip.sha256
unzip ku-frontend-v0.6.2.zip -d public
```

按[部署指南](/ku/guide/deploy.html)获取服务端配置文件，设置以上环境变量及 `STATIC_LOCATIONS`，启动对应二进制。

## 从源码构建

```sh
git clone --branch v0.6.2 https://github.com/tuxbuddy/ku-service.git
git clone --branch v0.6.2 https://github.com/tuxbuddy/ku-frontend.git
(cd ku-service && make build)
(cd ku-frontend && pnpm install --frozen-lockfile && pnpm run build:ele)
```

在服务端目录运行 `bin/kubuddy -config etc/config.yaml`，将 `STATIC_LOCATIONS` 指向控制台构建输出 `apps/web-ele/dist` 的绝对路径。Go、Node.js 和 pnpm 版本按各仓库的版本文件安装。
