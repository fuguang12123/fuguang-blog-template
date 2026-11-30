export default defineEventHandler(async () => {
  let db = dbState() === 'ok'
  if (db) {
    try {
      await useSql()`select 1`
    } catch {
      db = false
    }
  }
  return { ok: db, db: db ? 'ok' : dbState() === 'ok' ? 'down' : dbState(), time: new Date().toISOString() }
})
