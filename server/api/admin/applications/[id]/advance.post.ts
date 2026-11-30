import { and, eq } from 'drizzle-orm'
import { z } from 'zod'
const Body = z.object({ expectedStage: z.number().int().min(0).max(4) })
export default defineEventHandler(async (event) => {
  const id = applicationIdParam(event), { expectedStage } = await readValidatedBody(event, Body.parse)
  const db = useDb(), { applications } = schema
  return db.transaction(async (tx) => {
    const [record] = await tx.select().from(applications).where(eq(applications.id, id)).for('update')
    if (!record) throw createError({ statusCode: 404 })
    if (record.stage !== expectedStage || record.result !== 'active') throw createError({ statusCode: 409, statusMessage: '记录已变化，刷新一下再推进吧' })
    const stage = expectedStage + 1
    const [row] = await tx.update(applications).set({ stage, boardColumn: stage === 5 ? 'offer' : 'interview', stageHistory: [...record.stageHistory, { stage, at: new Date().toISOString() }], updatedAt: new Date() })
      .where(and(eq(applications.id, id), eq(applications.stage, expectedStage))).returning()
    return row!
  })
})
