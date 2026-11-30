import { and, asc, eq, gt } from 'drizzle-orm'

let running = false
export default defineEventHandler(async () => {
  if (running) throw createError({ statusCode: 409, statusMessage: '正在重新渲染，稍等一下吧' })
  running = true
  let after = 0, rendered = 0, skipped = 0
  const failed: number[] = []
  const db = useDb(), { posts } = schema
  try {
    while (true) {
      // At most 5 sources (each <=500 KB) in memory; render one at a time.
      const batch = await db.query.posts.findMany({ columns: { id: true, mdSource: true }, where: gt(posts.id, after), orderBy: asc(posts.id), limit: 5 })
      if (!batch.length) break
      for (const post of batch) {
        after = post.id
        try {
          const result = await renderMarkdown(post.mdSource)
          const changed = await db.update(posts).set({ html: result.html, toc: result.toc, readingMinutes: result.readingMinutes })
            .where(and(eq(posts.id, post.id), eq(posts.mdSource, post.mdSource))).returning({ id: posts.id })
          if (changed.length) rendered++
          else skipped++ // The editor saved newer source while this job was rendering.
        } catch { failed.push(post.id) }
      }
    }
    return { rendered, skipped, failed }
  } finally { running = false }
})
