import { asc, eq } from 'drizzle-orm'
import { z } from 'zod'
export default defineEventHandler(async (event) => {
  const { applicationId } = await getValidatedQuery(event, z.object({ applicationId: z.coerce.number().int().positive() }).parse)
  return useDb().query.applicationEvents.findMany({ where: eq(schema.applicationEvents.applicationId, applicationId), orderBy: asc(schema.applicationEvents.startsAt), limit: 100 })
})
