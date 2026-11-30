import { eq } from 'drizzle-orm'

export default defineEventHandler(async (event) => {
  const id = Number(getRouterParam(event, 'id'))
  if (!Number.isInteger(id)) throw createError({ statusCode: 400 })
  const input = await readValidatedBody(event, PostInput.parse)
  const db = useDb()
  const existing = await db.query.posts.findFirst({ columns: { slug: true, publishedAt: true }, where: eq(schema.posts.id, id) })
  if (!existing) throw createError({ statusCode: 404, statusMessage: '没有这篇文章' })
  const values = await buildPostValues(input, existing)
  try {
    const [row] = await db.update(schema.posts).set(values).where(eq(schema.posts.id, id)).returning({ id: schema.posts.id, slug: schema.posts.slug, updatedAt: schema.posts.updatedAt })
    return row
  } catch (err) {
    rethrowSlugConflict(err)
  }
})
