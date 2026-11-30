import { createHash } from 'node:crypto'
import type { H3Event } from 'h3'
import { z } from 'zod'
import { secretEquals, StagePrivateSessions } from './stage-private-crypto'

export const StagePrivateInput = z.object({
  company: z.string().trim().min(1).max(100), role: z.string().max(200), status: z.string().max(80),
  nextStep: z.string().max(1200), timeKind: z.string().max(300),
  deadline: z.iso.datetime({ offset: true }).nullable(), startsAt: z.iso.datetime({ offset: true }).nullable(),
  recordDate: z.iso.date(), sourceUpdatedAt: z.iso.datetime({ offset: true }),
}).strict()

const COOKIE = 'stage-private-session'
const TTL = 2 * 60 * 60 * 1000
const sessions = new StagePrivateSessions()
const failures = new Map<string, { count: number; until: number }>()
function configVersion() { return createHash('sha256').update(useRuntimeConfig().stagePrivate.passwordHash).digest('hex') }

/** Only a secret injected by our protected gateway or an explicitly enabled direct loopback socket. */
export function assertStagePrivateEntry(event: H3Event) {
  const config = useRuntimeConfig().stagePrivate
  const ip = getRequestIP(event, { xForwardedFor: false }) ?? ''
  const host = getHeader(event, 'host') ?? ''
  const loopback = ['127.0.0.1', '::1', '::ffff:127.0.0.1'].includes(ip) && /^(localhost|127\.0\.0\.1|\[::1\])(:\d+)?$/.test(host)
  const direct = String(config.allowLoopback) === 'true' && loopback
  const gateway = config.gatewayToken.length >= 32 && secretEquals(getHeader(event, 'x-stage-private-gateway') ?? '', config.gatewayToken)
  if (!direct && !gateway) throw createError({ statusCode: 403, statusMessage: '请通过安全入口查看真实信息' })
  if (!config.passwordHash || !config.encryptionKey) throw createError({ statusCode: 503, statusMessage: '私密查看尚未配置' })
}
export function assertStagePrivateOrigin(event: H3Event) {
  const origin = getHeader(event, 'origin')
  // No Origin is accepted for authenticated local API clients, never via a public entry.
  if (origin && origin !== getRequestURL(event, { xForwardedHost: false, xForwardedProto: true }).origin) {
    throw createError({ statusCode: 403, statusMessage: '请求来源不匹配' })
  }
  if (!getHeader(event, 'content-type')?.startsWith('application/json')) throw createError({ statusCode: 415 })
}
export function stagePrivateSession(event: H3Event) {
  const token = getCookie(event, COOKIE)
  return token ? sessions.get(token, configVersion()) : null
}
export function requireStagePrivateSession(event: H3Event) {
  if (!stagePrivateSession(event)) throw createError({ statusCode: 401, statusMessage: '请先输入查看口令' })
}
export function startStagePrivateSession(event: H3Event) {
  endStagePrivateSession(event)
  let issued: { token: string; expiresAt: number }
  try { issued = sessions.issue(configVersion()) } catch { throw createError({ statusCode: 429 }) }
  const { token, expiresAt } = issued
  setCookie(event, COOKIE, token, { httpOnly: true, sameSite: 'strict', path: '/api', maxAge: TTL / 1000,
    secure: getRequestURL(event, { xForwardedProto: true }).protocol === 'https:' })
  return expiresAt
}
export function endStagePrivateSession(event: H3Event) {
  const token = getCookie(event, COOKIE)
  if (token) sessions.revoke(token)
  deleteCookie(event, COOKIE, { path: '/api' })
}
export function stagePrivateAttempt(event: H3Event, failed?: boolean) {
  const now = Date.now(), ip = getRequestIP(event, { xForwardedFor: false }) ?? 'unknown'
  for (const [key, value] of failures) if (value.until <= now) failures.delete(key)
  const value = failures.get(ip) ?? { count: 0, until: now + 15 * 60 * 1000 }
  if (value.count >= 5 || failures.size >= 2000) throw createError({ statusCode: 429, statusMessage: '尝试次数太多，请稍后再试' })
  if (failed === true) { value.count++; failures.set(ip, value) }
  if (failed === false) failures.delete(ip)
}
