import { and, asc, desc, eq, gt, lt, ne, sql } from 'drizzle-orm'

export default defineEventHandler(async (event) => {
  const slug = getRouterParam(event, 'slug')!
  const { posts } = schema
  const db = useDb()
  const post = await db.query.posts.findFirst({
    columns: { mdSource: false },
    where: and(eq(posts.slug, slug), eq(posts.status, 'published')),
  })
  if (!post) throw createError({ statusCode: 404, statusMessage: '没有找到这篇文章' })

  // Compare against the stored timestamp (microsecond precision) rather than the JS Date (milliseconds),
  // otherwise a post can show up as its own neighbour.
  const at = sql`(select ${posts.publishedAt} from ${posts} where ${posts.id} = ${post.id})`
  const nav = { columns: { slug: true, title: true } } as const
  const others = and(eq(posts.status, 'published'), ne(posts.id, post.id))
  const [prev, next] = await Promise.all([
    db.query.posts.findFirst({ ...nav, where: and(others, lt(posts.publishedAt, at)), orderBy: desc(posts.publishedAt) }),
    db.query.posts.findFirst({ ...nav, where: and(others, gt(posts.publishedAt, at)), orderBy: asc(posts.publishedAt) }),
  ])

  // Count the view without making the reader wait for it.
  const counted = !isBotRequest(event)
  if (counted) event.waitUntil(
    db.update(posts).set({ viewCount: sql`${posts.viewCount} + 1` }).where(eq(posts.id, post.id)).then(() => {}, () => {}),
  )

  return { ...post, coverUrl: publicMediaUrl(post.coverUrl), viewCount: post.viewCount + Number(counted), prev: prev ?? null, next: next ?? null }
})
