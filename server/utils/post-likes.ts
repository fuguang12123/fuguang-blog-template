import { and, eq } from 'drizzle-orm'
import type { H3Event } from 'h3'

/** Explicit target state makes retries idempotent. Lock the post before its like row. */
export async function updatePostLike(event: H3Event, liked: boolean) {
  assertLikeRate(event)
  setHeader(event, 'Cache-Control', 'private, no-store')
  const slug = getRouterParam(event, 'slug')!
  const visitor = visitorHash(event)
  const { posts, postLikes } = schema
  return useDb().transaction(async (tx) => {
    const [post] = await tx.select({ id: posts.id, likes: posts.likeCount }).from(posts)
      .where(and(eq(posts.slug, slug), eq(posts.status, 'published'))).for('update')
    if (!post) throw createError({ statusCode: 404 })
    const changed = liked
      ? await tx.insert(postLikes).values({ postId: post.id, visitor, day: shanghaiToday() }).onConflictDoNothing().returning({ id: postLikes.id })
      : await tx.delete(postLikes).where(and(eq(postLikes.postId, post.id), eq(postLikes.visitor, visitor))).returning({ id: postLikes.id })
    const likes = Math.max(0, post.likes + (liked ? changed.length : -changed.length))
    if (changed.length) await tx.update(posts).set({ likeCount: likes }).where(eq(posts.id, post.id))
    return { likes, liked, counted: changed.length > 0 }
  })
}
