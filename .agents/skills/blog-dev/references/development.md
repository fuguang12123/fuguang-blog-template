# 修改现有功能与扩展模块

所有路径相对于项目根。定位入口时配合 [源码地图](source-map.md)，环境和发布配合 [运行与部署](operations.md)。

## 常见修改怎么做

### 改站名、个人信息、默认主题

- 网站展示名：`nuxt.config.ts` 的 `runtimeConfig.public.siteName`；目标环境若有 `NUXT_PUBLIC_SITE_NAME`，以环境变量为准。同时检查 title、RSS、后台、SEO 默认文案和 favicon。
- 作者名、首字母、介绍：`app/app.config.ts` 的 author；阶段和顶栏分别是 stage / ticker。这是编译进应用的静态配置，不需要修改数据库。
- 默认亮色：`nuxt.config.ts` 的 `colorMode.preference: 'light'`，fallback 也用 light；保留手动切换和偏好 cookie。用没有 `blog-color-mode` cookie 的浏览器验证默认值，另验手动暗色刷新后仍保持。不要为改变默认值清空所有访客偏好。

### 改公共版式与动画

- 所有前台页都需要的装饰改 `app/layouts/default.vue` 或 SiteMarginNotes；单页布局改页面或其组件，避免再次只改首页。
- 拼贴整体分布改 PostCollage，卡片轮廓 / 封面 / 文字分区改 PostTile。保持标题完整、发布时间顺序和确定性布局，避免 SSR / 客户端随机不同。
- 色彩统一改 tokens；暗色沿用暖炭灰与低饱和色，不为了亮色默认而把暗色调亮。字体从现有 `@fontsource/*` 打包，不接 Google Fonts。
- Vue scoped 暗色写 `html.dark .foo`；不要写 `:global(html.dark) .foo`。
- 入场沿用 `.reveal` / motion 插件；独立 translate / rotate 避免覆盖卡片 transform。新增监听、观察器、计时器在卸载时清理，遵守动效开关和 `prefers-reduced-motion`。
- 内容 / CSS 修改不需要数据库迁移；渲染结构修改才检查是否需要重新保存 / 重渲染旧文章。

### 改搜索、分类或标签

先改公开 API 的查询与参数校验，再改页面 URL 状态和展示，最后核对 stats / tags / 首页分类是否需要联动。

- `q` 当前最长 80 字，提交后搜索；不要擅自改为每个按键请求正文。
- 保持分类 + 标签 + 搜索叠加；筛选改变重置分页，翻页保留筛选。不要先把全部文章下载到浏览器再搜索。
- 公开列表只返回摘要；草稿不能出现在搜索、标签计数或分类统计中。保持 ILIKE 参数化和现有字面字符转义。
- 默认分类在 `shared/utils/constants.ts`；自定义分类已支持。新增一个分类建议项通常不需要新表或迁移。

### 给文章增加字段

以“系列 series”这种需要持久化的字段为例：先明确公开 / 私有、可选性、已有文章默认值与筛选行为，再串通这些位置。

`server/database/schema.ts` → 生成迁移 → `server/utils/posts.ts` 的 PostInput / buildPostValues / 公开字段选择 → 后台编辑器 → 公开 API / 前端类型 → 列表或阅读展示。

- 新字段给旧行兼容默认值或允许 null；回填需求写进方案，避免新服务一启动就无法读取老记录。
- 只改 schema 不算完成；服务端校验、保存、回读和前端消费者必须一致。
- 若该字段可通过 AI 内容 CLI 编辑，同步检查 `.agents/skills/blog-content/scripts/blog.mjs`、内容技能命令参考及相关测试，不直接写数据库绕开 API。
- 若只是改变摘要展示行数，不新增字段；若只是修改某一篇正文，使用内容技能，不改代码。

### 改上传、OSS 或 Markdown

- 上传主链：upload API → media.ts（转换）→ media-storage.ts（存储）；URL 解析在 shared media / public-media / Caddy。
- 当前限制图片 20MB、视频 100MB、音频 30MB，multipart 全读内存；扩容要先评估 2c4GB 和 web 1GB 上限，不能只放大请求体限制。
- 本地旧媒体与 OSS 新媒体共存；保留 Markdown 相对路径、三档 WebP、srcset、视频 Range。删除文章不连带删除媒体。
- OSS SDK 的 CommonJS 入口及 Nitro trace 在 nuxt.config.ts；不要误打包 SDK TS 源码。密钥只在服务端 runtimeConfig。
- 改 markdown.ts 的渲染行为，用样例检查目录、代码、提示框和媒体；旧库中的 html / toc 需另行重渲染。生产重渲染须在本次授权范围内执行，保留源文变化跳过机制。

## 新增业务模块怎么扩展

按用户范围给出最小可用方案：入口与使用流程、需要保存的数据、哪些字段公开、API / 页面 / 迁移、兼容与验收。

通常实现一条完整链路，而不是只画界面：

1. 在 schema 添加所需表 / 字段，确定外键、唯一约束、默认值和旧数据兼容；执行 `npm run db:generate` 并审查 SQL 和 meta，不修改已执行的旧迁移。
2. 共享枚举和真正需要复用的类型放 shared；校验与业务逻辑沿用 `server/utils/`，不要为一个模块引入新的通用框架。
3. 管理 API 放 `server/api/admin/<module>/`，复用后台鉴权；公开 API 单独选择字段，校验参数并分页，不能直接返回管理员记录。
4. 管理页面放 `app/pages/admin/`，公开入口放 `app/pages/`；通用视觉放组件，按需加入 SiteHeader 和首页。
5. 如果扩展当前阶段，检查 runtimeConfig.public.applicationBoard、导航、首页 NowWall、stage 页与统计的一致性；不要把整个博客硬编码成永久秋招站。
6. 先在隔离数据库跑迁移和完整操作流程，再验证越权 / 草稿或隐藏泄露 / 空状态 / 老数据；准备发布说明。

投递模块继续默认匿名，隐藏记录不参与公开统计；公开 API 不发私有公司名、渠道、备注或日程标题。评论和音乐先检查 AGENTS 中现有前置条件：评论采用独立过滤及审核，不能复用开启 html 的博主 Markdown 渲染器；音乐需明确内容来源和带宽方案。

## 运行与验证

先检查现有服务和私有环境来源，不覆盖 `.env`。开发用 `docker-compose.dev.yml` 的独立库加 `npm run dev`；确需启新实例时指定不冲突端口，操作细节看 README 的本地开发部分。

代码完成后：

```powershell
npm run typecheck
npm run build
npm run test:unit
```

构建与类型检查会生成 `.nuxt` 文件，按顺序运行。TypeScript 保持 `^5.9.3`；Linux 生产镜像使用 Node 22，不因本机 Node 24 擅自升级运行时。

使用目标测试站点的地址与私有环境文件运行 `npm run smoke`，参数见 README。检查页面亮暗主题、窄屏、长标题、键盘焦点、减少动画与空状态。
