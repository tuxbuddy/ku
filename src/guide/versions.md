# 版本与安装

## 当前安装推荐

| 组件 | 发布 | 用途 |
| --- | --- | --- |
| 服务端 | [v0.6.1](https://github.com/tuxbuddy/ku-service/releases/tag/v0.6.1) | 二进制、校验文件与构建清单 |
| 控制台 | [v0.6.1](https://github.com/tuxbuddy/ku-frontend/releases/tag/v0.6.1) | 同版本控制台 ZIP，镜像用户已内置 |
| Go SDK | [go/v0.10.1](https://github.com/tuxbuddy/ku-sdk/releases/tag/go/v0.10.1) | Go 依赖使用 `v0.10.1` |
| 官网 | [v0.6.1](https://github.com/tuxbuddy/ku/releases/tag/v0.6.1) | 文档和部署模板 |

## 安装前检查

本次更换仓库地址、镜像名和 Go 模块路径。KuBuddy 数据库结构版本未变。新实例必须使用单独的空库和新的观察凭据。请保留原实例和原库，验证新实例的身份提供方、集群连接、权限与审计后再切换流量。请勿把老库的表或会话复制到新库，也不要手工补写数据库版本标记。

首次创建管理员需要设置 `KUBUDDY_ADMIN_DEFAULT_PASSWORD`。重启只校验数据库标记与必需表，修改此变量不会重置管理员密码。`-skip-ddl` 同样会验证表结构。

## 核实运行版本

在控制台查看服务端诊断的 `platform.version`。二进制与发布页的校验文件比对，容器核实镜像摘要。Go 进程使用 `go version -m` 检查模块来源和依赖版本。
