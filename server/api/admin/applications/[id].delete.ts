import { eq } from 'drizzle-orm'
export default defineEventHandler(async (event) => {
  const rows = await useDb().delete(schema.applications).where(eq(schema.applications.id, applicationIdParam(event))).returning({ id: schema.applications.id })
  if (!rows.length) throw createError({ statusCode: 404 })
  return { ok: true }
})
