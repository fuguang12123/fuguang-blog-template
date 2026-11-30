import { resolve } from 'node:path'
import { migrate } from 'drizzle-orm/postgres-js/migrator'
import { count } from 'drizzle-orm'

const WELCOME = `欢迎来到新博客。这是系统自动生成的第一篇文章，登录后台后可以编辑或删除它。

## 这里能写什么

正文用 **Markdown**，保存时在服务器上渲染好，读者打开就是成品。

### 代码块

\`\`\`ts
const hello = (name: string) => \`你好，\${name}！\`
console.log(hello('世界'))
\`\`\`

### 提示框

::: tip
用 \`::: tip\`、\`::: warning\`、\`::: danger\` 包住一段文字，就会变成这种手写标题的提示框。
:::

### 表格

| 能力 | 状态 |
| --- | --- |
| Markdown / 代码高亮 | ✅ |
| 图片上传（自动生成 480/960/1600 webp） | ✅ |
| 文章点赞与 RSS 订阅 | ✅ |

## 图片和视频

在后台编辑器里直接粘贴图片，或者点「上传」按钮，图片会自动压缩并插入到光标处。
`

/**
 * Runs SQL migrations on boot (retrying while Postgres starts) and seeds a welcome post.
 * Requests wait on `dbReady` (see server/middleware/0.db-ready.ts) until this finishes.
 */
export default defineNitroPlugin(() => {
  setDbReady(
    (async () => {
      const folder = resolve(process.cwd(), 'server/database/migrations')
      for (let attempt = 1; ; attempt++) {
        try {
          await migrate(useDb(), { migrationsFolder: folder })
          break
        } catch (err) {
          const code = (err as { code?: string }).code ?? (err as { cause?: { code?: string } }).cause?.code
          const retryable = ['ECONNREFUSED', 'ENOTFOUND', 'EAI_AGAIN', '57P03', 'ETIMEDOUT'].includes(code ?? '')
          if (!retryable || attempt >= 30) {
            console.error('[db] migration failed', err)
            throw err
          }
          console.warn(`[db] waiting for database (${code}), attempt ${attempt}/30`)
          await new Promise((r) => setTimeout(r, 2000))
        }
      }
      console.info('[db] migrations applied')

      const db = useDb()
      const [{ n }] = (await db.select({ n: count() }).from(schema.posts)) as [{ n: number }]
      if (n === 0) {
        const values = await buildPostValues({
          title: '你好，新博客',
          slug: 'hello-world',
          summary: '',
          category: '随笔',
          tags: ['公告'],
          coverUrl: null,
          mdSource: WELCOME,
          status: 'published',
        })
        await db.insert(schema.posts).values(values)
        console.info('[db] seeded welcome post')
      }
    })(),
  )
})
