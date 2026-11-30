import { eq } from 'drizzle-orm'

export default defineEventHandler(async (event) => {
  const id = Number(getRouterParam(event, 'id'))
  if (!Number.isInteger(id)) throw createError({ statusCode: 400 })
  const post = await useDb().query.posts.findFirst({ columns: { html: false }, where: eq(schema.posts.id, id) })
  if (!post) throw createError({ statusCode: 404, statusMessage: '没有这篇文章' })
  return post
})
