import { createCipheriv, createDecipheriv, createHash, randomBytes, scrypt, scryptSync, timingSafeEqual } from 'node:crypto'

export function secretEquals(a: string, b: string) {
  return timingSafeEqual(createHash('sha256').update(a).digest(), createHash('sha256').update(b).digest())
}
export function hashStagePassword(password: string) {
  const salt = randomBytes(16).toString('hex')
  return `scrypt-v1:${salt}:${scryptSync(password, salt, 32).toString('hex')}`
}
export async function verifyStagePassword(password: string, encoded: string) {
  const parts = /^scrypt-v1:([a-f0-9]{32}):([a-f0-9]{64})$/.exec(encoded)
  if (!parts) return false
  const actual = await new Promise<Buffer>((resolve, reject) => scrypt(password, parts[1]!, 32, (err, key) => err ? reject(err) : resolve(key)))
  return timingSafeEqual(actual, Buffer.from(parts[2]!, 'hex'))
}
function encryptionKey(encoded: string) {
  const key = Buffer.from(encoded, 'base64')
  if (key.length !== 32) throw new Error('Private storage key is not configured')
  return key
}
export function encryptStageDetail(id: number, detail: unknown, key: string) {
  const iv = randomBytes(12)
  const cipher = createCipheriv('aes-256-gcm', encryptionKey(key), iv)
  cipher.setAAD(Buffer.from(`application:${id}:v1`))
  const encrypted = Buffer.concat([cipher.update(JSON.stringify(detail), 'utf8'), cipher.final()])
  return ['v1', iv.toString('base64url'), cipher.getAuthTag().toString('base64url'), encrypted.toString('base64url')].join('.')
}
export function decryptStageDetail(id: number, value: string, key: string): unknown {
  const [version, iv, tag, encrypted] = value.split('.')
  if (version !== 'v1' || !iv || !tag || !encrypted) throw new Error('Invalid private data')
  const decipher = createDecipheriv('aes-256-gcm', encryptionKey(key), Buffer.from(iv, 'base64url'))
  decipher.setAAD(Buffer.from(`application:${id}:v1`))
  decipher.setAuthTag(Buffer.from(tag, 'base64url'))
  return JSON.parse(Buffer.concat([decipher.update(Buffer.from(encrypted, 'base64url')), decipher.final()]).toString('utf8'))
}

/** Single-process, read-only sessions; restart and password changes invalidate access. */
export class StagePrivateSessions {
  private records = new Map<string, { expiresAt: number; version: string }>()
  private key(token: string) { return createHash('sha256').update(token).digest('hex') }
  issue(version: string, now = Date.now()) {
    for (const [key, value] of this.records) if (value.expiresAt <= now) this.records.delete(key)
    if (this.records.size >= 100) throw new Error('Too many private sessions')
    const token = randomBytes(32).toString('base64url'), expiresAt = now + 2 * 60 * 60 * 1000
    this.records.set(this.key(token), { expiresAt, version })
    return { token, expiresAt }
  }
  get(token: string, version: string, now = Date.now()) {
    if (!token || token.length > 100) return null
    const key = this.key(token), session = this.records.get(key)
    if (!session || session.expiresAt <= now || session.version !== version) { this.records.delete(key); return null }
    return session
  }
  revoke(token: string) { this.records.delete(this.key(token)) }
}
