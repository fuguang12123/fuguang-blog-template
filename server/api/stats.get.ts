import { count, desc, eq, sum } from 'drizzle-orm'

/** Small numbers for the home page wall and the category filter. */
export default defineEventHandler(async () => {
  const { posts } = schema
  const db = useDb()
  const published = eq(posts.status, 'published')
  const [[totals], categories] = await Promise.all([
    db
      .select({ posts: count(), likes: sum(posts.likeCount).mapWith(Number), views: sum(posts.viewCount).mapWith(Number) })
      .from(posts)
      .where(published),
    db.select({ category: posts.category, n: count() }).from(posts).where(published).groupBy(posts.category).orderBy(desc(count())),
  ])
  return { posts: totals?.posts ?? 0, likes: totals?.likes ?? 0, views: totals?.views ?? 0, categories }
})
