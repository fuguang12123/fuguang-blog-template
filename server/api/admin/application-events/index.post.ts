import { eq } from 'drizzle-orm'
export default defineEventHandler(async (event) => {
  const input = await readValidatedBody(event, ApplicationEventInput.parse)
  if (!await useDb().query.applications.findFirst({ columns: { id: true }, where: eq(schema.applications.id, input.applicationId) })) throw createError({ statusCode: 404, statusMessage: '没有这条投递' })
  const [row] = await useDb().insert(schema.applicationEvents).values({ ...input, startsAt: new Date(input.startsAt) }).returning()
  setResponseStatus(event, 201)
  return row!
})
