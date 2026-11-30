import postgres from 'postgres'
import { drizzle } from 'drizzle-orm/postgres-js'
import * as schema from '../database/schema'

let client: ReturnType<typeof postgres> | undefined
let db: ReturnType<typeof drizzle<typeof schema>> | undefined

export function useSql() {
  if (!client) {
    const { databaseUrl } = useRuntimeConfig()
    client = postgres(databaseUrl, { max: 10, idle_timeout: 30, onnotice: () => {} })
  }
  return client
}

export function useDb() {
  if (!db) db = drizzle(useSql(), { schema })
  return db
}

export { schema }

// Set by server/plugins/migrate.ts; requests wait for it so they never hit an unmigrated DB.
let ready: Promise<void> = Promise.resolve()
let readyState: 'pending' | 'ok' | 'failed' = 'pending'

export function setDbReady(p: Promise<void>) {
  ready = p.then(
    () => {
      readyState = 'ok'
    },
    (err) => {
      readyState = 'failed'
      throw err
    },
  )
  ready.catch(() => {}) // surfaced per request instead of as an unhandled rejection
}

export function dbReady() {
  return ready
}

export function dbState() {
  return readyState
}
