import { and, count, desc, eq, or, sql } from 'drizzle-orm'
import { z } from 'zod'

const Query = z.object({
  q: z.string().trim().max(80).optional(),
  category: z.string().max(20).optional(),
  tag: z.string().max(20).optional(),
  page: z.coerce.number().int().min(1).max(1000).default(1),
  limit: z.coerce.number().int().min(1).max(50).default(20),
})

export default defineEventHandler(async (event) => {
  const q = await getValidatedQuery(event, Query.parse)
  const { posts } = schema
  // Use an explicit escape character so %, _ and ! are literal user input.
  // Backslashes are ordinary characters with ESCAPE '!'. Values stay parameterized.
  const pattern = `%${(q.q ?? '').replace(/[!%_]/g, '!$&')}%`
  const where = and(
    eq(posts.status, 'published'),
    q.category ? eq(posts.category, q.category) : undefined,
    q.tag ? sql`${q.tag} = any(${posts.tags})` : undefined,
    q.q ? or(
      ...[posts.title, posts.summary, posts.mdSource, posts.category].map((column) => sql`${column} ilike ${pattern} escape '!'`),
      sql`exists (select 1 from unnest(${posts.tags}) as search_tag(tag) where search_tag.tag ilike ${pattern} escape '!')`,
    ) : undefined,
  )
  const db = useDb()
  const [items, total] = await Promise.all([
    db.query.posts.findMany({
      columns: publicPostColumns,
      where,
      orderBy: [desc(posts.publishedAt), desc(posts.id)],
      limit: q.limit,
      offset: (q.page - 1) * q.limit,
    }),
    db.select({ total: count() }).from(posts).where(where).then((r) => r[0]?.total ?? 0),
  ])
  return { items: items.map((p) => ({ ...p, coverUrl: publicMediaUrl(p.coverUrl) })), total, page: q.page, limit: q.limit }
})
