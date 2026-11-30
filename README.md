# 我的博客 · Nuxt 自托管模板

新野兽派与手绘风格的中文个人博客。包含亮暗主题、Markdown 后台、媒体上传、文章搜索、分类、标签、点赞、RSS，以及两个可选的 Codex 技能。部署使用 Docker Compose 和 PostgreSQL。

## 界面预览

**首页**

![博客模板首页，展示手绘标题和个人档案卡](docs/screenshots/homepage.png)

**文章阅读页**

![文章阅读页，展示自动封面、正文排版和右侧目录](docs/screenshots/article.png)

## 快速开始

拿到模板后，在 GitHub 点击 **Use this template** 创建自己的仓库，克隆到本机。安装 Docker 与 Compose v2，然后在 Linux、macOS 或 Windows 的 WSL 终端中进入项目目录。

```bash
bash deploy/install.sh
```

留空域名可在本机打开 <http://127.0.0.1:8080>。后台是 <http://127.0.0.1:8080/admin>，用户名和随机密码见项目根目录的 `.env`。空数据库会自动生成一篇欢迎文章。Windows 使用 Docker Desktop 时，在 WSL 中运行需先启用该发行版的 Docker 集成。

有自己的域名时，先将 DNS 指向目标服务器并开放 TCP 80、443，再运行下面的命令。Caddy 会申请证书。

```bash
SITE_NAME='我的手记' DOMAIN=blog.example.com bash deploy/install.sh
```

本机预览可用 `LOCAL_HTTP_PORT=8088 LOCAL_HTTPS_PORT=8448` 避开端口占用。首次安装生成 `.env`，再次运行以已有配置为准。使用已有安装切换到域名时，在 `.env` 中更新 `SITE_ADDRESS`、`NUXT_PUBLIC_SITE_URL`、`BIND_HOST`、`HTTP_PORT`、`HTTPS_PORT` 和 `NUXT_SESSION_COOKIE_SECURE`，再运行 `docker compose up -d --wait`。

## 定制

- 站名用 `.env` 的 `NUXT_PUBLIC_SITE_NAME`，作者、头像首字母、首页简介和滚动条用 [app/app.config.ts](app/app.config.ts)。CSS 颜色和字体变量位于 [tokens.css](app/assets/css/tokens.css)。修改静态配置后用 `docker compose up -d --build --wait` 更新。
- 投递看板默认为关闭。将 `NUXT_PUBLIC_APPLICATION_BOARD=true` 写入 `.env` 并重新创建服务，可在后台录入投递，也可在 `/stage` 展示匿名进度。录入前核对每条记录的公开程度。
- 图片、视频和音频默认存本地，图片会生成三档 WebP。可按 [.env.example](.env.example) 配置阿里云 OSS 或媒体 CDN。媒体地址用 `/media/…`，更改媒体前缀后可在后台对旧文章重新渲染。
- 数据库保存在 Compose 的 `pgdata` 卷中，自动备份存入 `data/backups`，本地媒体存入 `data/media`。备份在同一台机器，迁移时要分别保存数据库、媒体和私有环境配置。

## 维护技能

- [blog-dev](.agents/skills/blog-dev/SKILL.md) 定位源码、修改功能、验证和部署博客。
- [blog-content](.agents/skills/blog-content/SKILL.md) 读取文章、整理 Markdown、上传媒体、保存草稿、按授权发布或撤回。

用 Codex 打开此仓库，使用 `$blog-dev` 或 `$blog-content` 调用。技能随仓库保存在 `.agents/skills/`。直接运行内容 CLI 只需要 Node.js 22 或以上版本。 [Codex 技能文档](https://learn.chatgpt.com/docs/build-skills#where-codex-loads-local-skills)

```bash
node .agents/skills/blog-content/scripts/blog.mjs health --base-url http://127.0.0.1:8080
node .agents/skills/blog-content/scripts/blog.mjs list --base-url http://127.0.0.1:8080 --env-file .env
```

远程站点使用 HTTPS。每次显式提供站点地址，凭据通过私有环境文件或环境变量传入。

## 开发和验证

完整应用的本地 Node 版本使用 22.19+（或符合 `package.json` 的版本）。独立开发库默认只接受本机连接。

```bash
docker compose -p blog-dev -f docker-compose.dev.yml up -d
npm ci
NUXT_DATABASE_URL=postgres://blog:blog@127.0.0.1:5432/blog \
NUXT_ADMIN_PASSWORD=dev \
NUXT_SESSION_PASSWORD=local-development-session-32-chars-minimum \
NUXT_SESSION_COOKIE_SECURE=false npm run dev
```

站点启动后访问 <http://127.0.0.1:3000>，开发后台用 `admin` 和 `dev` 登录。以上开发密码仅用于独立本机开发。

```bash
npm run typecheck
npm run test:unit
npm run build
npm run smoke -- --base-url=http://127.0.0.1:8080 --env-file=.env
```

冒烟会创建、发布和删除测试文章，也会上传一张小图，请用于独立测试站点。目录索引见 [AGENTS.md](AGENTS.md)。

## 许可证

项目源码与维护技能使用 [MIT 许可证](LICENSE)。随应用分发的字体依各自的 [字体许可证](public/licenses/fonts/) 使用。
