import { randomUUID, createHash } from 'node:crypto'
import type { H3Event } from 'h3'

const COOKIE = 'blog-visitor'
export function visitorHash(event: H3Event) {
  let id = getCookie(event, COOKIE)
  if (!id || !/^[\da-f]{8}-[\da-f]{4}-4[\da-f]{3}-[89ab][\da-f]{3}-[\da-f]{12}$/i.test(id)) {
    id = randomUUID()
    const cookie = useRuntimeConfig().session.cookie
    setCookie(event, COOKIE, id, {
      httpOnly: true, sameSite: 'lax', path: '/', maxAge: 365 * 24 * 3600,
      secure: cookie && typeof cookie === 'object' ? cookie.secure !== false : true,
    })
  }
  return createHash('sha256').update(id).digest('hex')
}

export function isBotRequest(event: H3Event) {
  return /bot|spider|crawl|slurp|facebookexternalhit|preview|lighthouse/i.test(getHeader(event, 'user-agent') ?? '')
}

const attempts = new Map<string, { count: number; until: number }>()
export function assertLikeRate(event: H3Event) {
  const now = Date.now(), ip = clientIp(event)
  const previous = attempts.get(ip)
  const entry = previous && previous.until > now ? previous : { count: 0, until: now + 60_000 }
  if (++entry.count > 120) throw createError({ statusCode: 429, statusMessage: '点得有点快，稍后再来吧' })
  if (attempts.size >= 50_000 && !attempts.has(ip)) {
    for (const [key, value] of attempts) if (value.until <= now) attempts.delete(key)
    if (attempts.size >= 50_000) attempts.delete(attempts.keys().next().value!)
  }
  attempts.set(ip, entry)
}
