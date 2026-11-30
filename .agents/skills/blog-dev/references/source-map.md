# 源码地图

以下路径相对于 博客项目根目录，以实际源码为准。先用 `rg --files` 定位，用 `rg -n` 搜索符号；Windows 动态路由含方括号，读文件时使用 `Get-Content -LiteralPath`。

## 配置、页面和组件

| 要修改什么 | 主要入口 | 联动 / 注意点 |
| --- | --- | --- |
| 网站名、默认主题、SEO 默认描述 | `nuxt.config.ts`、`.env.example` | `NUXT_PUBLIC_SITE_NAME` 会覆盖源码默认名；`colorMode.preference: 'light'` 只决定无已存偏好的默认值 |
| 作者名、头像字母、介绍、链接、阶段、滚动文字 | `app/app.config.ts` | 个人静态资料需重新构建；网站名与作者名是不同配置 |
| 标签页标题与 SEO | `app/pages/tags.vue` | 描述读取 author；全站 titleTemplate 在 `app/app.vue` |
| 图标 | `public/favicon.svg` | SVG 图标可按站点品牌调整 |
| 全站颜色、字体 | `app/assets/css/tokens.css` | 亮暗 token 分开；`--a*` 小强调块、`--s*` 大卡片底色 |
| 共用按钮、轮廓、阴影、入场类 | `app/assets/css/base.css` | 新组件优先沿用 `.bx`、`.wob`、`.pill`、`.btn` 等 |
| 正文标题、代码、表格、提示框 | `app/assets/css/prose.css` | 只改外观通常不需要重渲染数据库 HTML |
| 页头、页脚、两侧内容 | `app/layouts/default.vue`、`app/components/SiteHeader.vue`、`app/components/SiteFooter.vue`、`app/components/SiteMarginNotes.vue` | 默认布局覆盖所有前台子页面；后台用 `app/layouts/admin.vue` |
| 首页介绍 / 档案 / 此刻墙 / 分类 | `app/pages/index.vue`、`app/components/home/Hero.vue`、`app/components/home/ProfileCard.vue`、`app/components/home/NowWall.vue`、`app/components/home/HomeCategories.vue` | 首页统计和文章来自真实公开 API |
| 文章列表、组合筛选、分页 | `app/pages/posts/index.vue` | `q`、`category`、`tag`、`page` 保留在 URL；当前每页 12 篇 |
| 拼贴分布、卡片形状、封面、分割线 | `app/components/PostCollage.vue`、`app/components/PostTile.vue`、`app/components/PostCover.vue` | 内容决定宽度，slug 决定稳定色彩；保持阅读顺序，文字不能裁切 |
| 文章阅读、目录、相邻文章 | `app/pages/posts/[slug].vue`、`app/components/ProseContent.vue`、`app/components/ReadingProgress.vue` | 阅读宽度独立于外部宽屏容器 |
| 标签展示 | `app/pages/tags.vue`、`app/components/TagCloud.vue` | 标签直接来自文章 tags 数组，无独立标签表 |
| 分类默认选项 | `shared/utils/constants.ts` | 后台可写自定义分类，默认列表不是数据库枚举 |
| 前端文章类型、日期、srcset | `app/types/blog.ts`、`app/utils/format.ts` | 日期使用 UTC+8；封面兼容 OSS 与本地 |
| 主题切换、动效开关 | `app/components/ThemeToggle.vue`、`app/components/MotionToggle.vue`、`app/composables/useMotionPreference.ts` | 保留 cookie 偏好、减少动画与切换清理 |
| 滚动入场、点击动画、涂鸦 | `app/plugins/motion.client.ts`、`app/components/ClickSpark.client.vue`、`app/components/doodle/` | reveal 使用独立 translate / rotate，不能覆盖卡片 transform |
| Markdown 编辑器 | `app/pages/admin/edit/[id].vue` | `/admin/edit/new` 同样进入该动态页面 |
| 后台列表、登录 | `app/pages/admin/index.vue`、`app/pages/admin/login.vue`、`app/middleware/admin.ts` | 客户端守卫之外还有服务端鉴权 |

## 服务端与请求链路

| 功能 | 入口与服务 | 关键约束 |
| --- | --- | --- |
| 公开文章列表 / 搜索 | `server/api/posts/index.get.ts` → `server/utils/posts.ts` / 数据库 | 只查 published，只返回摘要字段；ILIKE 参数化并转义 `!`、`%`、`_` |
| 阅读文章 | `server/api/posts/[slug]/index.get.ts` | HTML 已在保存时渲染；阅读不重新解析 Markdown；爬虫不计阅读 |
| 编辑 / 保存 / 发布 | `server/api/admin/posts/` → `server/utils/posts.ts` → `server/utils/markdown.ts` → `server/database/schema.ts` | Zod PostInput 校验；保存 mdSource + html + toc + 阅读时长，slug 冲突 409 |
| 预览 / 重渲染 | `server/api/admin/preview.post.ts`、`server/api/admin/rerender.post.ts` | 改 Markdown 渲染器后旧文章不会自动变化；重渲染是单独数据写入 |
| 点赞 / 取消 | `app/components/LikeButton.vue`、`server/api/posts/[slug]/like.get.ts`、`server/api/posts/[slug]/like.post.ts`、`server/api/posts/[slug]/like.delete.ts`、`server/utils/post-likes.ts` | 唯一约束 + 访客 cookie，POST / DELETE 幂等；IP 仅限速 |
| 上传与 OSS | `server/api/admin/upload.post.ts` → `server/utils/media.ts` → `server/utils/media-storage.ts` | sharp 图片三档 WebP；local / oss 双驱动，云端失败回收本次对象 |
| 媒体 URL | `shared/utils/media.ts`、`server/utils/public-media.ts`、`server/routes/media/[...path].get.ts`、`deploy/Caddyfile` | 库内相对路径；OSS 专属 `/media/blog/`，旧图本地路径继续有效 |
| 标签 / 分类汇总 | `server/api/tags.get.ts`、`server/api/stats.get.ts` | 只含已发布文章；标签按文章去重计数 |
| 投递与日程 | `app/pages/stage.vue`、`app/components/stage/Funnel.vue`、`app/pages/admin/applications.vue`、`server/api/stage.get.ts`、`server/api/admin/applications/`、`server/api/admin/application-events/` | 默认匿名；隐藏不进入前台汇总；公司、备注、渠道等私密字段不泄露 |
| 投递校验 / 阶段推进 | `shared/utils/applications.ts`、`server/utils/applications.ts` | 阶段、看板列、结果、日程及公开程度一起检查 |
| 口令私密查看 | `app/components/stage/PrivateView.vue`、`server/api/stage-access/`、`server/api/stage-private.get.ts`、`server/utils/stage-private*.ts` | 独立只读会话；公开投递字段保持代号；私密接口要求安全入口 |
| 私密资料导入 | `server/api/admin/application-private/`、`scripts/sync-stage-private.mjs`、`application_private_details` | 管理员 API、加密保存、按 applicationId 增量、旧来源拒绝；不导入邮件和私人链接 |
| 登录 / 会话 | `server/api/auth/`、`server/utils/auth.ts`、`server/middleware/1.admin-auth.ts` | `/api/admin/**` 统一鉴权；HTTP 本地 cookie Secure=false，HTTPS=true |
| 访客 / 就绪 | `server/middleware/2.visitor.ts`、`server/utils/visitors.ts`、`server/middleware/0.db-ready.ts` | 不用 IP 替代访客；数据库迁移完成前挂起请求 |
| RSS / 健康 | `server/routes/rss.xml.ts`、`server/api/health.get.ts` | RSS 站点名使用 runtimeConfig；健康检查不能代替功能验收 |
| 数据库 / 迁移 | `server/database/schema.ts`、`server/database/migrations/`、`server/utils/db.ts`、`server/plugins/migrate.ts`、`drizzle.config.ts` | 生成增量 SQL + meta；启动自动执行；空库才生成欢迎文章 |

## 数据放在哪里

- **程序与个人静态配置**：Git 源码。改 Vue / CSS / app.config 后重新构建和部署。
- **文章与业务数据**：PostgreSQL，主表 posts、media、post_likes、applications、application_events；不是仓库中的一堆 Markdown 文件。
- **运行环境与密钥**：目标环境的私有 `.env`。修改公共变量也要重建容器配置，且不能覆盖同文件内的密码。
- **上传内容**：本地 `data/media` 或 OSS；数据库保存媒体元数据，Markdown 保存相对地址。改站名不移动旧对象。
