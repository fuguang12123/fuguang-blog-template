import { desc } from 'drizzle-orm'

export default defineEventHandler(async () => {
  const { posts } = schema
  return useDb().query.posts.findMany({
    columns: { id: true, slug: true, title: true, category: true, status: true, publishedAt: true, updatedAt: true, likeCount: true, viewCount: true },
    orderBy: [desc(posts.updatedAt)],
  })
})
