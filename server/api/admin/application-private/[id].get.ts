import { eq } from 'drizzle-orm'
import { decryptStageDetail } from '../../../utils/stage-private-crypto'
export default defineEventHandler(async (event) => {
  const id = applicationIdParam(event), p = schema.applicationPrivateDetails
  const [row] = await useDb().select().from(p).where(eq(p.applicationId, id))
  if (!row) throw createError({ statusCode: 404 })
  try { return { id, detail: StagePrivateInput.parse(decryptStageDetail(id, row.encrypted, useRuntimeConfig().stagePrivate.encryptionKey)) } }
  catch { throw createError({ statusCode: 503, statusMessage: '私密资料暂时无法读取' }) }
})
