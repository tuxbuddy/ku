# KuBuddy 文档与部署清单

[在线文档](https://tuxbuddy.github.io/kubuddy/) · [服务端](https://github.com/tuxbuddy/kubuddy-service) · [控制台](https://github.com/tuxbuddy/kubuddy-frontend) · [SDK](https://github.com/tuxbuddy/kubuddy-sdk)

使用 Node.js 22 和 Go。`data/releases.json` 维护公开发布记录，`data/recommended.json` 指定推荐组合。

```sh
npm ci
npm run gen:changelog
npm run build
npm run check:published
```

最后一步检查三个组件的正式发布，并在独立 Go 模块编译 SDK 示例。设置 `KUBUDDY_SERVICE_DIR` 可跨仓核对服务版本和部署清单。部署模板位于 [deploy/k8s-home](deploy/k8s-home/README.md)。

合并到 main 后发布到 GitHub Pages。网站标签与根目录的版本、生成的版本页一致。
