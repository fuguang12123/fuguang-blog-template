import { asc, eq } from 'drizzle-orm'
import { z } from 'zod'
import { decryptStageDetail } from '../utils/stage-private-crypto'
import type { StagePrivateRow } from '../../shared/types/stage-private'
export default defineEventHandler(async (event) => {
  requireStagePrivateSession(event)
  const { page } = z.object({ page: z.coerce.number().int().min(1).max(10000).default(1) }).parse(getQuery(event))
  const a = schema.applications, p = schema.applicationPrivateDetails
  const rows = await useDb().select({ id: a.id, alias: a.anonymousName, result: a.result, encrypted: p.encrypted }).from(a)
    .leftJoin(p, eq(p.applicationId, a.id)).orderBy(asc(a.id)).limit(51).offset((page - 1) * 50)
  let items: StagePrivateRow[]
  try {
    items = rows.slice(0, 50).map((row) => ({ id: row.id, alias: row.alias, result: row.result,
      detail: row.encrypted ? StagePrivateInput.parse(decryptStageDetail(row.id, row.encrypted, useRuntimeConfig().stagePrivate.encryptionKey)) : null }))
  } catch { throw createError({ statusCode: 503, statusMessage: '私密资料暂时无法读取' }) }
  return { items, hasMore: rows.length > 50, page }
})
