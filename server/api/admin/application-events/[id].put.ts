import { eq } from 'drizzle-orm'
export default defineEventHandler(async (event) => {
  const id = applicationIdParam(event), input = await readValidatedBody(event, ApplicationEventInput.parse)
  if (!await useDb().query.applications.findFirst({ columns: { id: true }, where: eq(schema.applications.id, input.applicationId) })) throw createError({ statusCode: 404 })
  const [row] = await useDb().update(schema.applicationEvents).set({ ...input, startsAt: new Date(input.startsAt) }).where(eq(schema.applicationEvents.id, id)).returning()
  if (!row) throw createError({ statusCode: 404 })
  return row
})
