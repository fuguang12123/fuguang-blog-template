# 命令与数据契约

`node <本技能目录>/scripts/blog.mjs <命令> [参数]`。Node.js ≥22；内置 fetch、dotenv 解析、文件流上传，无额外依赖。参数支持 `--key value` / `--key=value`。所有输出为单个 JSON，失败退出码为 1。

## 连接配置

通用参数：`--base-url`、`--env-file`（私有 dotenv 文件）。不自动读取当前目录 `.env`。

| 配置 | 来源优先级 |
| --- | --- |
| 博客源站 | `--base-url` → `BLOG_BASE_URL` |
| 管理员账号 | `BLOG_ADMIN_USERNAME` → `NUXT_ADMIN_USERNAME` |
| 管理员密码 | `BLOG_ADMIN_PASSWORD` → `NUXT_ADMIN_PASSWORD` |

同名环境变量覆盖 dotenv；不支持命令行密码参数。地址必须为源站，如 `https://blog.example.com`，不能带子路径、查询或嵌入密码。远程使用 HTTPS，本机回环地址允许 HTTP。默认没有目标，避免写错环境。登录 session 仅在单次命令内存中使用，不导出。

在本项目目录可运行 `npm run --silent blog -- <命令> ...`（`--silent` 去掉 npm 的额外日志，便于解析单个 JSON）；独立安装的技能直接运行其脚本。使用项目已有 `.env` 时仍应显式指定站点地址，因为 `NUXT_PUBLIC_SITE_URL` 是站点公开配置，不能据此猜测本次写入目标。

## 命令

下表省略通用连接参数。

| 命令 | 参数与行为 |
| --- | --- |
| `help` | 显示机器可读命令表，不联网 |
| `health` | 检查 API 与数据库，不需要密码 |
| `list` | `--q 关键词 --status draft或published` 均可选。查后台所有文章，在客户端按标题 / slug 子串过滤，包含草稿；不是公开全文搜索 |
| `get` | `--id ID` 或 `--slug 完整slug` 二选一；可加 `--out 原文.md` 导出 UTF-8 Markdown |
| `preview` | `--markdown 正文.md` 或 `--id ID` 二选一；可加 `--out 预览.html`。服务端渲染，不保存文章 |
| `create` | `--input 元数据.json [--markdown 正文.md]`；必须指定标题与 slug，固定保存草稿；已有 slug 拒绝创建 |
| `update` | `--id ID --expect-updated-at 时间戳 [--input 修改.json] [--markdown 修改.md]`；至少一种输入，保留未指定字段与状态。已发布文章须加 `--live` |
| `publish` | `--id ID --expect-updated-at 时间戳`；读取全文、保留字段、发布并检查公开可见 |
| `unpublish` | 同上；撤回成草稿并验证公开 API 404，保留首次发布时间 |
| `upload` | `--file 本地文件`；上传用户指定图片 / 视频 / 音频并检查媒体地址可访问；返回相对 URL 和插入用 Markdown |

`--out` 使用独占创建，已有文件返回 `FILE_EXISTS`，不会覆盖。HTML 预览用于审阅正文，包含代码高亮，禁用脚本和 iframe；它不是完整前台主题预览。需要检查最终网站样式时使用文章链接或后台编辑器。

## 元数据 JSON

```json
{
  "title": "Redis 缓存实践记录",
  "slug": "redis-cache-notes",
  "summary": "记录缓存穿透、击穿与雪崩的区别及处理办法。",
  "category": "八股",
  "tags": ["Redis", "缓存"],
  "coverUrl": null
}
```

- `title`：1–200 字符；`slug`：1–120 字符，小写英文、数字、单个连字符连接。新建显式指定稳定 slug，便于检查重复和恢复中断请求。
- `summary`：最多 500 字符，空字符串让服务器从正文提取；更新未指定时保留原摘要。
- `category`：1–20 字符，新建默认「随笔」；建议分类：秋招、八股、算法、生活、折腾、随笔。
- `tags`：最多 10 个，每个 1–20 字符，去除首尾空格并去重；空数组清除标签。
- `coverUrl`：最多 500 字符，`null` 或空字符串清除封面；优先使用上传返回的 `/media/...`。
- `mdSource`：可直接放正文，最多 500000 字符；同时有 `--markdown` 时以文件为准。正文里的媒体也优先保留 `/media/...`，由服务器配置追加 CDN 前缀。
- 其他字段（包含 `status`、`publishedAt`、`id`）拒绝提交。不要把 `get` 的整个返回对象直接作为 `--input`。

## 一次典型操作

```powershell
$cli = '.agents/skills/blog-content/scripts/blog.mjs'
$connection = @('--base-url', 'https://blog.example.com', '--env-file', '.env')
node $cli preview @connection --markdown 'redis.md' --out 'redis-preview.html'
$created = node $cli create @connection --input 'redis.json' --markdown 'redis.md' | ConvertFrom-Json
if ($LASTEXITCODE -ne 0 -or -not $created.ok) { throw '保存失败，请检查 JSON 错误' }
# 只有用户已经要求公开发布时，才继续：
$latest = node $cli get @connection --id $created.data.post.id | ConvertFrom-Json
if ($LASTEXITCODE -ne 0 -or -not $latest.ok) { throw '读取失败' }
node $cli publish @connection --id $latest.data.post.id --expect-updated-at $latest.data.post.updatedAt
```

新建 / 编辑 / 发布 / 撤回成功数据：`data.post` 为后台回读全文；`verified: true`；`publicVisible` 表示无登录的公开 API 可见性；`changed: false` 表示内容或状态已相同，没有再次写入；`editorUrl`、`articleUrl` 用于交付。草稿的 `articleUrl` 是未来地址，此时不能称为公开链接。

## 上传与恢复限制

上传前检查本地文件大小，再以 Blob 文件流发送：图片 ≤20 MB（png / jpg / jpeg / webp / gif / svg / avif）；视频 ≤100 MB（mp4 / webm / mov）；音频 ≤30 MB（mp3 / m4a / ogg / flac / wav）。最终格式由服务端校验。服务端当前仍会把文件读入内存，上传逐个进行。普通 PDF / ZIP 附件、配置 OSS、自动媒体清理不在技能范围内。

上传返回 `storage`（local / oss）、相对 `url`、访问用的 `publicUrl`、`markdown`、`variants`。CLI 对 `publicUrl` 做匿名小范围读取验证，兼容旧 API 只有 `url` 的情况；跨站媒体必须 HTTPS，不携带管理员 cookie 或密码、不跟随重定向。写文章使用相对 `url` 或 `markdown`，不要把临时签名地址或云密钥写进文章。云端失败不自动重复上传。

超时、连接断开或写后校验失败时，错误可能带：

```json
{"ok":false,"error":{"code":"REQUEST_FAILED","writeMayHaveSucceeded":true,"recovery":{"id":123,"slug":"redis-cache-notes"}}}
```

这不是失败重试指令。先 `get --id 123` / `get --slug redis-cache-notes` 检查实际结果。上传恢复信息可能含 `mediaId`、`url`；缺少返回结果时不自动再次上传。CLI 没有自动重试，也没有全站事务或服务器幂等键。

`--expect-updated-at` 来自最近一次 `get`，严格比较并在 PUT 前再检查一次；它不是服务器原子锁，单管理员同时开编辑器与 AI 仍可能竞争。遇到 `STALE_VERSION` 必须重新合并。错误不返回服务器原始错误正文或 cookie；401 / 429 停止登录重试。
