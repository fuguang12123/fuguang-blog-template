# 博客模板维护说明

先读 [README.md](README.md)。项目使用 Nuxt / Vue、PostgreSQL / Drizzle、Docker Compose 和 Caddy。界面使用中文，保留现有粗描边、硬阴影、手绘点缀和亮暗主题。

- 作者简介、网站阶段和滚动文案在 `app/app.config.ts`。运行环境的站名和域名由 `.env` 覆盖。所有环境模板字段位于 `.env.example`。
- 前台公用布局与组件在 `app/layouts/default.vue` 和 `app/components/`。颜色和字体变量位于 `app/assets/css/tokens.css`。动效应遵守站内开关与 `prefers-reduced-motion`，避免覆盖卡片本身的旋转。
- `server/database/schema.ts` 是数据库结构，运行 `npm run db:generate` 生成增量迁移。容器启动时自动迁移，发布涉及数据库前先备份。
- 文章保留 Markdown 原稿并在保存时渲染。Markdown 渲染规则变更后可手动重渲染已有文章。
- 后台 API 统一鉴权。媒体的本地与 OSS 存储统一用相对路径写入文章。检查 `/api/admin/**`、上传、RSS 和公开文章接口的既有契约。
- 代码改动运行类型检查、单测和构建，使用隔离环境运行冒烟。测试密钥用虚构数据，保存登录配置和数据在 Git 忽略目录内。

使用 [blog-dev](.agents/skills/blog-dev/SKILL.md) 修改代码。使用 [blog-content](.agents/skills/blog-content/SKILL.md) 读写文章和上传媒体。
