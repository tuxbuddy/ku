---
title: Go SDK 服务接入
description: 复用 NNS 与 Kitex 查询集群、缓存和变更计划，为发布中心核对 Deployment、预期镜像与运行中的 Pod。
---

# Go SDK 服务接入

Go 1.26 及以上版本可使用 [KuBuddy Go SDK go/v0.9.0](https://github.com/yi-nology/kubuddy-sdk/releases/tag/go/v0.9.0)。

```bash
go get github.com/yi-nology/kubuddy-sdk/go@v0.9.0
```

按服务需要选择入口。

- **查询集群、缓存对象或自己的变更计划**。用独立机器账号创建 `rpc.NewReader`。
- **核对指定的 Deployment**。用 `rpc.NewDeploymentObserver` 和限定集群、命名空间、部署与容器的观察凭据。
- **离线核对**。已有采样和本集群数据时，将两份授权范围内的数据传给 `rpc.AssessDeployments`。

两个客户端都复用进程现有的 NNS 服务发现客户端，查找 `kubuddy-rpc`。在启动时构造一次，跨请求复用。缺少 NNS 时会返回 `rpc.ErrMissingNNS`。调用方负责关闭自己创建的 NNS 客户端。

## 通用只读查询

在服务启动时用机器账号的密钥构造 `Reader`，跨请求复用。以集群 UID 查询后续资源。遇到翻页失败时丢弃本轮结果。

```go
package integration

import (
    "context"

    nnsclient "github.com/oekit/nns/client"
    "github.com/yi-nology/kubuddy-sdk/go/rpc"
)

func NewReader(nns *nnsclient.ServiceClient, ak, sk string) (*rpc.Reader, error) {
    return rpc.NewReader(nns, rpc.WithAccessKey(ak, sk))
}

func ReadyUIDs(ctx context.Context, reader *rpc.Reader) ([]string, error) {
    var ids []string
    for row, err := range reader.IterClusters(ctx, rpc.ClusterQuery{
        HealthStatus: "ready", PageSize: 50,
    }) {
        if err != nil {
            return nil, err
        }
        ids = append(ids, row.Metadata.UID)
    }
    return ids, nil
}
```

- `ListClusters`、`GetCluster`、`ListK8sObjects`、`ListChangePlans`、`GetChangePlan` 直接返回 Go 类型。计划详情移除审批令牌。
- `IterClusters`、`IterK8sObjects`、`IterChangePlans` 按需翻页。若遇到重复记录、总数变化或页面截断，丢弃本次不完整结果。
- 用 `rpc.WithAccessKeyProvider` 按请求加载完整的 `AK.SK`。只向业务界面返回需要的字段，避免记录原始响应和密钥。

### 按 UID 读取集群资源

`ListNodes` 和 `ListNamespaces` 接受集群 UID。`ListDeploymentSummaries` 返回 Deployment 的副本数和各容器镜像，缩容到零时保留 `0`。按容器精确取镜像可用下面的方法。读到的是缓存视图，发布前仍需核对实时目标。

```go
package integration

import (
    "context"

    "github.com/yi-nology/kubuddy-sdk/go/rpc"
)

func TargetImage(ctx context.Context, reader *rpc.Reader, uid, ns, name, container string) (string, error) {
    target, err := reader.GetDeployment(ctx, rpc.DeploymentQuery{
        ClusterID: uid, Namespace: ns, Name: name, Container: container,
    })
    if err != nil {
        return "", err
    }
    return target.Image, nil
}
```

## 为发布中心签发观察凭据

建议将所有 KuBuddy 服务端副本升级至 [v0.5.5](https://github.com/yi-nology/kubuddy-service/releases/tag/v0.5.5)。每项授权只允许一个集群、一个命名空间及最多 32 个 Deployment。把实际集群信息写入 `scope.json`，其中 `targets` 的键是 Deployment 名，值是要核对的容器名。

```json
{
  "clusterId": "cluster-1",
  "clusterName": "example",
  "apiServer": "https://cluster.example:6443",
  "namespace": "web",
  "targets": {"api": "app", "gateway": "nginx"}
}
```

服务端 v0.5.3 起，可在 `scope.json` 中增加 `resources` 按需放行资源树：`replicasets`、`pods`、`events` 与 `services`。ReplicaSet、Pod、Event 按 ownerReference / involvedObject 归属到目标 Deployment；Service 必须用非空选择器命中目标 Pod 且不命中同命名空间的非目标 Pod。省略该字段时仍只允许 Deployment 核对。

```bash
go install github.com/yi-nology/kubuddy-sdk/go/cmd/kubuddy-observer@v0.9.0

# 仅适用于首次初始化。已有策略时按下文的追加方式操作。
kubuddy-observer issue -init -scope scope.json -ttl 720h -out first
kubuddy-observer verify -policy first/policy.json -scope scope.json -client first/client.json
```

仅向 KuBuddy 分发 `policy.json`。调用方只接收自己的 `client.json`，以只读 Secret 目录挂载到 `/var/run/secrets/kubuddy-observer/`。避免用 `subPath` 挂载单文件，以便轮换生效。不要分发整个输出目录或提交凭据到 Git。

## 读取资源树与事件

使用服务端 v0.5.5 时，观察凭据可以按授权分别调用以下方法。它们从 Go SDK v0.8.0 起提供。用 `rpc.ObserverResourceQuery` 指定目标并翻页，列表不完整时丢弃本轮结果。

| 方法 | `resources` 授权 | 返回内容 |
| --- | --- | --- |
| `ListReplicaSets` | `replicasets` | 目标 Deployment 拥有的副本集 |
| `ListPods` | `pods` | 目标副本集拥有的 Pod |
| `ListServices` | `services` | 只选中目标 Pod 的 Service |
| `ListEvents` | `events` | 目标及下属资源的事件 |

只读部署核对无须开通额外的资源权限。资源视图如需四项，可在签发前向 `scope.json` 加入 `"resources": ["replicasets", "pods", "services", "events"]`。业务界面按需展示原因、类型和时间，避免转发事件原文。

### 聚合读取需要服务端扩展

**服务端 v0.5.5 尚未提供聚合读取。** 所有副本都支持 `apps/workloadtrees` 后，同时授予前三项权限，才可使用 `GetWorkloadTree(ctx, name)` 或 `GetWorkloadHealth(ctx, name)`。保留的副本集可直接从 `tree.ReplicaSets` 读取，完整的发布记录仍由业务系统保存。展示 `tree.Health` 的状态和时间，采样过期或 UID 不一致时停止使用旧结果。

事件在用户展开时再查。所有副本都支持 `apps/workloadevents` 且授予 `events` 后才能调用 `GetWorkloadEvents`。即使列表为空，也要比对本次记录的 Deployment UID。目标重建时重新加载资源树。遇到拒绝访问或协议错误时，保留错误状态，禁止切换到权限更大的机器账号重试。

```go
package integration

import (
    "context"
    "errors"

    "github.com/yi-nology/kubuddy-sdk/go/rpc"
)

func LoadEvents(ctx context.Context, observer *rpc.DeploymentObserver, name, uid string) (*rpc.WorkloadEvents, error) {
    events, err := observer.GetWorkloadEvents(ctx, name)
    if err != nil {
        return nil, err
    }
    if uid == "" || events.DeploymentUID != uid {
        return nil, errors.New("deployment changed, reload the workload tree")
    }
    return events, nil
}
```

## 提交需审批的变更

在独立执行进程中使用 `mcp.Client.CreatePlan`，保存计划 ID，再依次 `AppendStep`、`Finalize`。先由独立审批人核准，执行进程用有限时长的上下文 `WaitForApproval`，重新校验目标和镜像后调用 `ApplyAfterApproval`。遇到 `mcp.ErrPlanUnconfirmed` 时按计划 ID 核实结果，避免自动重放。只读观察凭据不能提交变更。

使用 v0.5.5 时，PostgreSQL 保存计划步骤和 MySQL 连续追加同风险步骤存在兼容问题。这两种场景请等[服务端修复](https://github.com/yi-nology/kubuddy-service/pull/144)部署完成后再启用。参见[审批执行示例](https://github.com/yi-nology/kubuddy-sdk/blob/go/v0.9.0/go/examples/integration/plan.go)。

## 核对运行状态

下面的范围与 `scope.json` 对应。固定集群 ID 和名称可以在凭据换错时提前拒绝请求。

```go
package integration

import (
    nnsclient "github.com/oekit/nns/client"
    "github.com/yi-nology/kubuddy-sdk/go/rpc"
)

func NewObserver(nns *nnsclient.ServiceClient) (*rpc.DeploymentObserver, error) {
    return rpc.NewDeploymentObserver(nns, rpc.ObserverConfig{
        Scope: rpc.DeploymentScope{
            ClusterID: "cluster-1", ClusterName: "example", Namespace: "web",
            Targets: map[string]string{"api": "app", "gateway": "nginx"},
        },
    })
}
```

每次调用 `Check`，SDK 先读取挂载凭据，取得并校验 KuBuddy 的采样，再调用业务方提供的 `readLocalList`。这个函数用业务服务自己的只读权限，返回限定范围内的、完整的 `apps/v1 DeploymentList` JSON。`approved` 来自本次发布已批准的镜像清单，值为含 `@sha256:…` 的完整镜像引用。

```go
package integration

import (
    "context"
    "time"

    "github.com/yi-nology/kubuddy-sdk/go/rpc"
)

func CheckRelease(
    ctx context.Context, observer *rpc.DeploymentObserver,
    readLocalList func(context.Context, rpc.DeploymentScope) ([]byte, error),
    approved map[string]string,
) (*rpc.DeploymentReport, error) {
    ctx, cancel := context.WithTimeout(ctx, 8*time.Second)
    defer cancel()
    return observer.Check(ctx, func(ctx context.Context, scope rpc.DeploymentScope) ([]rpc.DeploymentState, error) {
        raw, err := readLocalList(ctx, scope)
        if err != nil {
            return nil, err
        }
        return rpc.DecodeDeploymentList(raw, scope)
    }, rpc.AssessmentPolicy{
        AllowImage: func(name, image string) bool {
            return image != "" && approved[name] == image
        },
    })
}
```

已有 client-go 的服务也可直接投影为 `[]rpc.DeploymentState`，无需传递 Pod 环境变量或 kubeconfig。只看 KuBuddy 采样时可用 `observer.Snapshot`。默认并发上限为 2，RPC 超时为 6 秒。超出并发上限会返回 `kubuddy.ErrRateLimited`，调用方可响应 HTTP 429。

| `State` | 含义与处理建议 |
| --- | --- |
| `matched` | 部署、缓存与运行镜像一致。展示诊断结果，保留原有审批流程 |
| `unknown` | 缺失目标、对象标识或唯一容器。核对采集范围和容器名 |
| `stale` | 同步或采样时间异常。检查同步任务和时钟 |
| `pending` | 资源刚变化或副本尚未就绪。等待滚动更新或下一次同步 |
| `drift` | 对象重建，或镜像与策略、模板、运行摘要不一致。查看 `Reason` 并核查发布清单 |

默认同步时限为 90 秒，Pod 采样时限为 15 秒，允许 3 秒时钟偏差。多架构镜像可在 `AssessmentPolicy.PlatformDigests` 中显式提供从索引摘要到平台摘要的可信映射。映射应来自已验证的发布清单，不能根据待核对的 Pod 反推。读取失败或响应越界时应直接返回错误。

## 新增服务与轮换

由单一流程按最新版本串行更新策略，最多 32 条授权。轮换时预留一个空位。已有单项策略可直接用 `-policy` 追加。先迁移会覆盖整份策略的旧脚本。

```bash
# 给同一服务签发新凭据。新增服务则改用该服务的 scope 文件，保留旧授权。
kubuddy-observer issue -policy first/policy.json -scope scope.json -ttl 720h -out next
kubuddy-observer verify -policy next/policy.json -scope scope.json -client next/client.json
```

先让所有服务端副本加载 `next/policy.json`，再替换调用方的 `client.json`。用新凭据成功核对后，才撤销同一服务的旧凭据。

```bash
kubuddy-observer revoke -policy next/policy.json -client first/client.json -out retired
kubuddy-observer verify -policy retired/policy.json -scope scope.json -client next/client.json
```

最后向所有服务端副本分发 `retired/policy.json`，确认旧凭据已失效。命令行工具只操作本地文件，`verify` 不访问集群。

## 参考

- [可编译的 Go 适配示例](https://github.com/yi-nology/kubuddy-sdk/blob/go/v0.9.0/go/examples/integration/service.go)
- [SDK 接入、错误处理与迁移](https://github.com/yi-nology/kubuddy-sdk/blob/go/v0.9.0/go/SERVICE_INTEGRATION.md)
- [服务端策略、挂载和权限说明](https://github.com/yi-nology/kubuddy-service/blob/v0.5.5/docs/deployment-observer.md)
- [版本与升级](/kubuddy/guide/versions.html)
