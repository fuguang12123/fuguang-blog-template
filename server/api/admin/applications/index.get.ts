import { and, count, desc, ilike, or } from 'drizzle-orm'
import { z } from 'zod'
const Query = z.object({ q: z.string().max(100).default(''), page: z.coerce.number().int().min(1).max(1000).default(1) })
export default defineEventHandler(async (event) => {
  const q = await getValidatedQuery(event, Query.parse)
  const { applications } = schema
  const where = q.q ? or(ilike(applications.company, `%${q.q}%`), ilike(applications.role, `%${q.q}%`)) : undefined
  const db = useDb()
  const [items, total] = await Promise.all([
    db.query.applications.findMany({ where, orderBy: [desc(applications.updatedAt), desc(applications.id)], limit: 20, offset: (q.page - 1) * 20 }),
    db.select({ n: count() }).from(applications).where(and(where)).then((rows) => rows[0]!.n),
  ])
  return { items, total, page: q.page, limit: 20 }
})
