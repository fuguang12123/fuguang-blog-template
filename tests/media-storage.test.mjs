import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdtemp, readFile, writeFile, rm, stat } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join, resolve, sep } from 'node:path'
import { createMediaWriter, MediaStorageError, ossSettings } from '../server/utils/media-storage.ts'

const config = (extra = {}) => ({ driver: 'oss', mediaDir: './data/media', publicBaseUrl: 'https://bucket.example.com',
  oss: { region: 'oss-cn-beijing', endpoint: '', bucket: 'test-bucket', accessKeyId: 'test-id', accessKeySecret: 'test-secret', prefix: 'media/blog' }, ...extra })
const path = 'blog/2026/10/test.webp', key = `media/${path}`

test('local writes cannot overwrite files or escape the media root; rollback owns only new files', async t => {
  const root = await mkdtemp(join(tmpdir(), 'blog-storage-test-'))
  t.after(async () => {
    assert.ok(resolve(root).startsWith(resolve(tmpdir()) + sep) && root.includes('blog-storage-test-'))
    await rm(root, { recursive: true, force: true })
  })
  await writeFile(join(root, 'old.webp'), 'keep')
  const writer = createMediaWriter(config({ driver: 'local', mediaDir: root }))
  await assert.rejects(writer.write('../outside.webp', Buffer.from('x'), 'image/webp'), MediaStorageError)
  await assert.rejects(writer.write('old.webp', Buffer.from('x'), 'image/webp'), MediaStorageError)
  await writer.write('2026/new.webp', Buffer.from('new'), 'image/webp')
  assert.equal(await readFile(join(root, '2026/new.webp'), 'utf8'), 'new')
  assert.deepEqual(await writer.rollback(), [])
  assert.equal(await readFile(join(root, 'old.webp'), 'utf8'), 'keep')
  await assert.rejects(stat(join(root, '2026/new.webp')))
})

test('OSS writes stay in the blog prefix with immutable MIME headers and no overwrite', async () => {
  const calls = []
  const writer = createMediaWriter(config(), { client: { put: async (...args) => { calls.push(args) }, head: async () => {}, delete: async () => {} } })
  await writer.write(path, Buffer.from('image'), 'image/webp')
  assert.equal(calls[0][0], key)
  assert.equal(calls[0][2].headers['Content-Type'], 'image/webp')
  assert.equal(calls[0][2].headers['x-oss-forbid-overwrite'], 'true')
  assert.match(calls[0][2].headers['Cache-Control'], /immutable/)
  assert.ok(calls[0][2].headers['x-oss-meta-blog-upload'])
  assert.deepEqual([...writer.objectKeys], [key])
  await assert.rejects(writer.write('another-project/a.webp', Buffer.from('x'), 'image/webp'), MediaStorageError)
  assert.equal(calls.length, 1)
})

test('partial failure removes successful uploads but never a pre-existing object', async () => {
  const deleted = []
  const writer = createMediaWriter(config(), { client: {
    put: async object => { if (object.endsWith('collision.webp')) throw new Error('conflict') },
    head: async () => ({ res: { headers: { 'x-oss-meta-blog-upload': 'another-upload' } } }),
    delete: async object => { deleted.push(object) },
  } })
  await writer.write(path, Buffer.from('image'), 'image/webp')
  await assert.rejects(writer.write('blog/collision.webp', Buffer.from('x'), 'image/webp'), MediaStorageError)
  assert.deepEqual(await writer.rollback(), [])
  assert.deepEqual(deleted, [key])
})

test('an ambiguous upload is recovered only when HEAD proves ownership; failed cleanup is reported', async () => {
  let metadata, deleted = [], failDelete = true
  const writer = createMediaWriter(config(), { client: {
    put: async (_object, _data, options) => { metadata = options.headers; throw new Error('connection lost after write') },
    head: async () => ({ res: { headers: metadata } }),
    delete: async object => { if (failDelete) throw new Error('denied'); deleted.push(object) },
  } })
  await assert.rejects(writer.write(path, Buffer.from('image'), 'image/webp'), MediaStorageError)
  assert.deepEqual(await writer.rollback(), [key])
  failDelete = false
  assert.deepEqual(await writer.rollback(), [])
  assert.deepEqual(deleted, [key])
})

test('bad OSS configuration fails before touching storage', () => {
  const valid = config()
  assert.equal(ossSettings(valid).endpoint, 'https://oss-cn-beijing.aliyuncs.com')
  for (const bad of [
    { driver: 'unknown' }, { publicBaseUrl: 'http://bucket.example.com' }, { publicBaseUrl: 'https://bucket.example.com/path' },
    { oss: { ...valid.oss, prefix: 'media/another-project' } }, { oss: { ...valid.oss, prefix: 'media/blog/../other' } },
    { oss: { ...valid.oss, accessKeySecret: '' } }, { oss: { ...valid.oss, endpoint: 'https://attacker.example.com' } },
  ]) assert.throws(() => createMediaWriter(config(bad)), MediaStorageError)
})
