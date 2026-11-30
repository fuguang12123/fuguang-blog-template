import { eq } from 'drizzle-orm'
export default defineEventHandler(async (event) => {
  const id = applicationIdParam(event), input = await readValidatedBody(event, ApplicationInput.parse)
  const db = useDb(), { applications } = schema
  return db.transaction(async (tx) => {
    const [existing] = await tx.select().from(applications).where(eq(applications.id, id)).for('update')
    if (!existing) throw createError({ statusCode: 404, statusMessage: '没有这条投递' })
    const [row] = await tx.update(applications).set(applicationValues(input, existing.stageHistory, existing.stage)).where(eq(applications.id, id)).returning()
    return row!
  })
})
