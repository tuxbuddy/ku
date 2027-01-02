# 接口约定

## 登录与权限

路由中的 `*.kubuddy.cn` 是 API 组。浏览器仍向当前服务端域名发出请求。

| 用途 | 方法与路径 |
| --- | --- |
| 登录配置 | `GET /api/anonymous.kubuddy.cn/v4/login-config` |
| 登录 | `POST /api/login.kubuddy.cn/v4/login` |
| 退出当前会话 | `POST /api/login.kubuddy.cn/v4/logout` |
| 获取用户 | `GET /api/auth.kubuddy.cn/v4/users` |
| 诊断 | `GET /api/health.kubuddy.cn/v4/diagnostics` |

OIDC 身份提供方的回调地址以部署的 HTTPS 源为前缀，加上 `/api/anonymous.kubuddy.cn/v4/oidc/callback`。已登录用户可请求 `POST /api/auth.kubuddy.cn/v4/oidc/logout` 获取身份提供方登出地址，随后调用普通登出端点撤销当前令牌。背通道登出按登录时记录的身份匹配，提供会话 ID 时还必须匹配该 ID。

平台授权使用 `kubuddy` 作用域。配置快照使用 `apiVersion: kubuddy.cn/v1`、`kind: KubuddyConfigSnapshot` 和 `metadata.kubuddyVersion`。请按新实例的角色与组建立授权，使用新密钥签发观察凭据。

## 接口清单

[实际路由](https://github.com/tuxbuddy/kubuddy-service/blob/v0.10.1/router/routes.golden.txt)和[SDK 规范](https://github.com/tuxbuddy/kubuddy-sdk/tree/go/v0.11.0/spec)一起描述当前接口。部署与 SDK 的推荐组合见[版本与安装](/kubuddy/guide/versions.html)。
