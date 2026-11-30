import { and, asc, count, desc, eq, gte, ne, sql } from 'drizzle-orm'

export default defineEventHandler(async () => {
  const db = useDb(), { applications: a, applicationEvents: e } = schema
  const visible = ne(a.visibility, 'hidden')
  const [summary, grouped, cards, events] = await Promise.all([
    db.select({ total: count(), stages: sql<number[]>`array[${sql.join(APPLICATION_STAGES.map((_label, stage) => sql`count(*) filter (where ${a.stage} >= ${stage})::int`), sql`, `)}]` }).from(a).where(visible),
    db.select({ key: a.boardColumn, total: count() }).from(a).where(and(visible, eq(a.result, 'active'))).groupBy(a.boardColumn),
    db.select({ id: a.id, company: a.company, alias: a.anonymousName, visibility: a.visibility, role: a.role, stage: a.stage, column: a.boardColumn, appliedAt: a.appliedAt }).from(a).where(and(visible, eq(a.result, 'active'))).orderBy(desc(a.updatedAt), desc(a.id)).limit(80),
    db.select({ id: e.id, startsAt: e.startsAt, kind: e.kind, company: a.company, alias: a.anonymousName, visibility: a.visibility }).from(e).innerJoin(a, eq(e.applicationId, a.id))
      .where(and(visible, eq(a.result, 'active'), eq(e.status, 'scheduled'), gte(e.startsAt, new Date()))).orderBy(asc(e.startsAt)).limit(6),
  ])
  // Private values never leave this projection, including event titles and notes.
  const name = (row: { visibility: string; company: string; alias: string }) => row.visibility === 'public' ? row.company : row.alias
  return {
    total: summary[0]!.total, funnel: summary[0]!.stages,
    columns: APPLICATION_COLUMNS.map((column) => ({ ...column, total: grouped.find((row) => row.key === column.key)?.total ?? 0,
      items: cards.filter((row) => row.column === column.key).map((row) => ({ id: row.id, company: name(row), role: row.role, stage: row.stage, appliedAt: row.appliedAt })),
    })),
    events: events.map((row) => ({ id: row.id, startsAt: row.startsAt, kind: row.kind, company: name(row) })),
  }
})
