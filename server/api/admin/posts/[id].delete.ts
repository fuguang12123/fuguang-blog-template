import { eq } from 'drizzle-orm'

export default defineEventHandler(async (event) => {
  const id = Number(getRouterParam(event, 'id'))
  if (!Number.isInteger(id)) throw createError({ statusCode: 400 })
  const [row] = await useDb().delete(schema.posts).where(eq(schema.posts.id, id)).returning({ id: schema.posts.id })
  if (!row) throw createError({ statusCode: 404, statusMessage: '没有这篇文章' })
  return { ok: true }
})
