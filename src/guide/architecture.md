# 系统架构

## 请求链路

控制台通过同源 HTTP API 请求 KuBuddy。服务端校验身份、权限范围与请求参数，按目标集群转发请求或读取缓存。用户、角色、审计和变更审批记录存储在专用数据库中。

| 组件 | 主要职责 |
| --- | --- |
| [服务端](https://github.com/tuxbuddy/kubuddy-service) | Hertz 路由、集群接入、权限、数据库、Kitex RPC 与 MCP |
| [控制台](https://github.com/tuxbuddy/kubuddy-frontend) | Vue 资源管理、审计、告警与变更审批 |
| [Go SDK](https://github.com/tuxbuddy/kubuddy-sdk) | HTTP 和 RPC 客户端、观察凭据校验和部署核对 |
| [文档](https://github.com/tuxbuddy/kubuddy) | 版本清单、部署模板、可编译的 SDK 示例 |

## 发布系统接入

Fuxi 等服务通过服务发现连接 `kubuddy-rpc`。独立观察凭据限定集群、命名空间、Deployment 与容器。读取工作负载树时以 Kubernetes UID 关联 ReplicaSet 和 Pod。事件详情按需读取并核对根对象 UID，防止同名重建引入错误关联。

一般只读操作使用专用机器账号。需要写入集群的任务独立创建变更计划，交给另一位审批人审核。执行进程按授权提交操作，调用方保存计划 ID 并读取最终状态。

## 故障边界

新建数据库时使用数据库级锁串行初始化。重启遇到缺表、未知版本或未完成初始化时会停止。观察授权失效或响应不完整时，调用方应返回实际错误并保留上一次成功观测的时间。
