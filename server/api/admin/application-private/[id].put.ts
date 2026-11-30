import { eq } from 'drizzle-orm'
import { encryptStageDetail, decryptStageDetail } from '../../../utils/stage-private-crypto'
export default defineEventHandler(async (event) => {
  assertStagePrivateOrigin(event)
  const id = applicationIdParam(event), value = await readValidatedBody(event, StagePrivateInput.parse)
  const db = useDb(), p = schema.applicationPrivateDetails
  const [app] = await db.select({ id: schema.applications.id }).from(schema.applications).where(eq(schema.applications.id, id))
  if (!app) throw createError({ statusCode: 404 })
  const [previous] = await db.select().from(p).where(eq(p.applicationId, id))
  const key = useRuntimeConfig().stagePrivate.encryptionKey
  if (previous) {
    try {
      const old = StagePrivateInput.parse(decryptStageDetail(id, previous.encrypted, key))
      if (Date.parse(value.sourceUpdatedAt) < Date.parse(old.sourceUpdatedAt)) throw createError({ statusCode: 409, statusMessage: '来源数据比现有记录旧' })
      if (JSON.stringify(old) === JSON.stringify(value)) return { id, changed: false, detail: old }
    } catch (err) {
      if ((err as { statusCode?: number }).statusCode === 409) throw err
      throw createError({ statusCode: 503, statusMessage: '请先检查私密存储密钥' })
    }
  }
  const encrypted = encryptStageDetail(id, value, key)
  await db.insert(p).values({ applicationId: id, encrypted })
    .onConflictDoUpdate({ target: p.applicationId, set: { encrypted, updatedAt: new Date() } })
  const [saved] = await db.select().from(p).where(eq(p.applicationId, id))
  return { id, changed: true, detail: StagePrivateInput.parse(decryptStageDetail(id, saved!.encrypted, key)) }
})
