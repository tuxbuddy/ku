# 版本与安装

## 隔离环境的配对版本

| 组件 | 发布 | 用途 |
| --- | --- | --- |
| 服务端 | [v0.6.1](https://github.com/tuxbuddy/ku-service/releases/tag/v0.6.1) | 二进制、校验文件与构建清单 |
| 控制台 | [v0.6.1](https://github.com/tuxbuddy/ku-frontend/releases/tag/v0.6.1) | 同版本控制台 ZIP，镜像用户已内置 |
| Go SDK | [go/v0.10.1](https://github.com/tuxbuddy/ku-sdk/releases/tag/go/v0.10.1) | Go 依赖使用 `v0.10.1` |
| 官网 | [v0.6.1](https://github.com/tuxbuddy/ku/releases/tag/v0.6.1) | 文档和部署模板 |

## 已验证范围与限制

2026-12-27 UTC 在 Linux arm64 上验证了 0.6.0 和 0.6.1 两套服务端与同版控制台。MySQL 8.0.46 和 PostgreSQL 16.16 均通过空库首登、改密和重启。两版的镜像静态文件分别与对应 ZIP 的 595 个文件一致。

**暂缓共享控制台。** 这两版发行包在隔离测试中出现过列表超出命名空间范围、会话失效后旧详情仍可见的问题。仅用可信的测试用户和独立测试集群，不接生产凭据。源码已修复，待新的同版服务端与控制台发布并复测后再评估。详见[安装与授权实测](https://github.com/tuxbuddy/ku-service/blob/e95af159c53da13f4f7066df4822ae694bc7160a/docs/installation-check.md)和[浏览器复核](https://github.com/tuxbuddy/ku-frontend/blob/a117ff8954f9320687cd4317501b6fe60e00cf6c/docs/browser-check.md)。

## 安装前检查

本次更换仓库地址、镜像名和 Go 模块路径。KuBuddy 数据库结构版本未变。新实例必须使用单独的空库和新的观察凭据。请保留原实例和原库，验证新实例的身份提供方、集群连接、权限与审计后再切换流量。请勿把老库的表或会话复制到新库，也不要手工补写数据库版本标记。

首次创建管理员需要设置 `KUBUDDY_ADMIN_DEFAULT_PASSWORD`。重启只校验数据库标记与必需表，修改此变量不会重置管理员密码。`-skip-ddl` 同样会验证表结构。

## 核实运行版本

在控制台查看服务端诊断的 `platform.version`。二进制与发布页的校验文件比对，容器核实镜像摘要。Go 进程使用 `go version -m` 检查模块来源和依赖版本。

## 失败时回切

1. 停止测试入口的新请求，清点待审批、执行中和已完成的变更。保留审计与测试库，另行核对集群实际状态。恢复数据库不会撤销集群变更。
2. 切回保留的旧实例、原服务器配置和原库。使用原版本控制台及匹配的旧客户端，重新登录，复核只读查询和拒绝结果。
3. 对照集群 UID、工作负载 UID 和权限范围。若旧入口不可用，先在隔离空库中检验备份恢复结果。不要将两代实例同时指向一个库。
