import { and, eq, sql } from 'drizzle-orm'

export default defineEventHandler(async (event) => {
  setHeader(event, 'Cache-Control', 'private, no-store')
  setHeader(event, 'Vary', 'Cookie')
  const visitor = visitorHash(event), slug = getRouterParam(event, 'slug')!
  const { posts, postLikes } = schema
  const [state] = await useDb().select({ likes: posts.likeCount, liked: sql<boolean>`${postLikes.id} is not null` })
    .from(posts).leftJoin(postLikes, and(eq(postLikes.postId, posts.id), eq(postLikes.visitor, visitor)))
    .where(and(eq(posts.slug, slug), eq(posts.status, 'published'))).limit(1)
  if (!state) throw createError({ statusCode: 404 })
  return state
})
