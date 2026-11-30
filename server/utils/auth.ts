import { createHash, timingSafeEqual } from 'node:crypto'
import type { H3Event } from 'h3'

/** Single-admin blog: credentials come from NUXT_ADMIN_USERNAME / NUXT_ADMIN_PASSWORD. */
export function credentialsMatch(username: string, password: string) {
  const { adminUsername, adminPassword } = useRuntimeConfig()
  if (!adminPassword) return false
  const given = createHash('sha256').update(`${username}\u0000${password}`).digest()
  const expected = createHash('sha256').update(`${adminUsername}\u0000${adminPassword}`).digest()
  return timingSafeEqual(given, expected)
}

// Brute-force guard: 5 failures from one IP lock it out for 15 minutes.
const failures = new Map<string, { count: number; lockedUntil: number }>()
const MAX_FAILURES = 5
const LOCK_MS = 15 * 60 * 1000

export function clientIp(event: H3Event) {
  return getRequestIP(event, { xForwardedFor: true }) ?? 'unknown'
}

export function assertLoginAllowed(ip: string) {
  const entry = failures.get(ip)
  if (entry && entry.lockedUntil > Date.now()) {
    throw createError({ statusCode: 429, statusMessage: '尝试次数太多，请 15 分钟后再试' })
  }
}

export function recordLoginFailure(ip: string) {
  const entry = failures.get(ip) ?? { count: 0, lockedUntil: 0 }
  entry.count += 1
  if (entry.count >= MAX_FAILURES) {
    entry.lockedUntil = Date.now() + LOCK_MS
    entry.count = 0
  }
  failures.set(ip, entry)
}

export function clearLoginFailures(ip: string) {
  failures.delete(ip)
}
