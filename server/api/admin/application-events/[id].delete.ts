import { eq } from 'drizzle-orm'
export default defineEventHandler(async (event) => {
  const rows = await useDb().delete(schema.applicationEvents).where(eq(schema.applicationEvents.id, applicationIdParam(event))).returning({ id: schema.applicationEvents.id })
  if (!rows.length) throw createError({ statusCode: 404 })
  return { ok: true }
})
