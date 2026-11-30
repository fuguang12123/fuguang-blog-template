import test from 'node:test'
import assert from 'node:assert/strict'
import { randomBytes } from 'node:crypto'
import { hashStagePassword, verifyStagePassword, encryptStageDetail, decryptStageDetail, StagePrivateSessions } from '../server/utils/stage-private-crypto.ts'

test('private access verifies a salted hash and rejects malformed and wrong credentials', async () => {
  const hash = hashStagePassword('correct-private-passphrase')
  assert.ok(!hash.includes('correct-private-passphrase'))
  assert.equal(await verifyStagePassword('correct-private-passphrase', hash), true)
  assert.equal(await verifyStagePassword('wrong', hash), false)
  assert.equal(await verifyStagePassword('anything', 'malformed'), false)
  assert.notEqual(hash, hashStagePassword('correct-private-passphrase'))
})
test('private sessions isolate browsers, revoke on logout, expire, and reject a rotated password', () => {
  const sessions = new StagePrivateSessions(), a = sessions.issue('v1', 100), b = sessions.issue('v1', 100)
  assert.notEqual(a.token, b.token)
  assert.ok(sessions.get(a.token, 'v1', 101))
  sessions.revoke(a.token)
  assert.equal(sessions.get(a.token, 'v1', 101), null)
  assert.ok(sessions.get(b.token, 'v1', 101))
  assert.equal(sessions.get(b.token, 'v1', b.expiresAt), null)
  const c = sessions.issue('v1', 100)
  assert.equal(sessions.get(c.token, 'v2', 101), null)
  assert.equal(sessions.get('forged-token', 'v1', 101), null)
})
test('authenticated encryption protects values, detects tampering, and binds to application identity', () => {
  const key = randomBytes(32).toString('base64'), detail = { company: 'PRIVATE_SENTINEL', role: 'private role' }
  const ciphertext = encryptStageDetail(8, detail, key)
  assert.ok(!ciphertext.includes(detail.company))
  assert.deepEqual(decryptStageDetail(8, ciphertext, key), detail)
  assert.notEqual(ciphertext, encryptStageDetail(8, detail, key))
  assert.throws(() => decryptStageDetail(9, ciphertext, key))
  assert.throws(() => decryptStageDetail(8, ciphertext, randomBytes(32).toString('base64')))
  const parts = ciphertext.split('.'); parts[3] = 'AAAA' + parts[3].slice(4)
  assert.throws(() => decryptStageDetail(8, parts.join('.'), key))
  assert.throws(() => encryptStageDetail(8, detail, 'short-key'))
})
