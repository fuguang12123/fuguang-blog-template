---
name: blog-dev
description: 维护此 Nuxt 博客模板及其衍生站点的代码，定位页面、主题、API、数据库、媒体存储和投递看板，完成本地验证或已授权的部署。文章整理和发布由 blog-content 负责。
---

# 博客开发维护

以使用者指定的博客项目为目标。从当前目录定位带有 `nuxt.config.ts`、`package.json` 和 Compose 文件的项目根，读取项目说明和 Git 状态。运行环境以部署项目、实际服务地址和该环境的配置为准。

| 工作 | 参考 |
| --- | --- |
| 定位页面、数据库和请求链路 | [源码地图](references/source-map.md) |
| 修改界面、搜索、文章字段或模块 | [开发与验证](references/development.md) |
| 本地运行、部署、备份和回退 | [运行与部署](references/operations.md) |
| 投递看板和私密入口 | [投递看板](references/stage-private.md) |

保留已有的手绘风格、亮暗主题和减少动画偏好。公共布局问题优先定位公共组件。媒体路径、已有迁移和已发布内容涉及持久数据，改动前检查它们的兼容边界。

代码修改使用独立测试环境验证。部署时以用户本次授权的目标为准。文章内容修改用项目中的 `.agents/skills/blog-content`，避免直接改数据库。报告代码修改、实测结果和实际部署状态。
