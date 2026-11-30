import { and, eq, sql } from 'drizzle-orm'
import { z } from 'zod'

const Query = z.object({
  category: z.string().trim().max(20).optional(),
  page: z.coerce.number().int().min(1).max(1000).default(1),
  limit: z.coerce.number().int().min(1).max(50).default(50),
})

export default defineEventHandler(async (event) => {
  const q = await getValidatedQuery(event, Query.parse)
  const { posts } = schema
  const db = useDb()
  const from = sql`${posts} cross join lateral unnest(${posts.tags}) as topic(tag)`
  const where = and(eq(posts.status, 'published'), q.category ? eq(posts.category, q.category) : undefined, sql`topic.tag <> ''`)
  const [items, [total]] = await Promise.all([
    // DISTINCT also protects counts from duplicate tags in older imported articles.
    db.execute<{ tag: string; n: number }>(sql`
      select topic.tag as tag, count(distinct ${posts.id})::int as n
      from ${from} where ${where}
      group by topic.tag order by n desc, topic.tag asc
      limit ${q.limit} offset ${(q.page - 1) * q.limit}
    `),
    db.execute<{ total: number }>(sql`select count(distinct topic.tag)::int as total from ${from} where ${where}`),
  ])
  return { items: items.map(({ tag, n }) => ({ tag, n })), total: total?.total ?? 0, page: q.page, limit: q.limit }
})
