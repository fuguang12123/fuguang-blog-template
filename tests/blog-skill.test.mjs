import assert from 'node:assert/strict'
import { test } from 'node:test'
import { createServer } from 'node:http'
import { mkdtemp, readFile, rm, writeFile, truncate } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { execFile } from 'node:child_process'
import { promisify } from 'node:util'
import { fileURLToPath } from 'node:url'
import { postPayload, run } from '../.agents/skills/blog-content/scripts/blog.mjs'

const exec = promisify(execFile)
const script = new URL('../.agents/skills/blog-content/scripts/blog.mjs', import.meta.url)

async function fixture(t) {
  const root = await mkdtemp(join(tmpdir(), 'blog-content-test-'))
  const posts = new Map(), requests = []
  let sequence = 0, tick = 0, dropCreate = false, badLogin = false, redirectLogin = false
  const server = createServer(async (req, res) => {
    const chunks = []; for await (const chunk of req) chunks.push(chunk)
    const body = chunks.length ? JSON.parse(Buffer.concat(chunks)) : null
    requests.push({ path: req.url, method: req.method })
    const reply = (data, status = 200) => { res.writeHead(status, { 'content-type': 'application/json' }); res.end(JSON.stringify(data)) }
    if (req.url === '/api/health') return reply({ ok: true, db: 'ok' })
    if (req.url === '/api/auth/login') {
      if (redirectLogin) { res.writeHead(302, { location: '/trap' }); return res.end() }
      if (badLogin) return reply({ message: 'never-print-password-or-cookie' }, 401)
      assert.deepEqual(body, { username: 'test-admin', password: 'never-print-password-or-cookie' })
      res.setHeader('set-cookie', 'nuxt-session=never-print-session-token; HttpOnly; Path=/')
      return reply({ ok: true })
    }
    if (req.url.startsWith('/api/admin/') && !req.headers.cookie?.includes('nuxt-session=')) return reply({}, 401)
    if (req.url === '/api/admin/posts' && req.method === 'GET') return reply([...posts.values()])
    if (req.url === '/api/admin/posts' && req.method === 'POST') {
      const post = { ...body, id: ++sequence, updatedAt: `version-${++tick}`, publishedAt: null }
      posts.set(post.id, post)
      if (dropCreate) { req.socket.destroy(); return }
      return reply({ id: post.id, slug: post.slug }, 201)
    }
    const admin = req.url.match(/^\/api\/admin\/posts\/(\d+)$/)
    if (admin) {
      const post = posts.get(Number(admin[1]))
      if (!post) return reply({}, 404)
      if (req.method === 'PUT') {
        Object.assign(post, body, { updatedAt: `version-${++tick}`, publishedAt: post.publishedAt ?? (body.status === 'published' ? 'first-published' : null) })
        return reply({ id: post.id, slug: post.slug, updatedAt: post.updatedAt })
      }
      return reply(post)
    }
    if (req.url.startsWith('/api/posts/')) {
      const post = [...posts.values()].find((post) => post.slug === req.url.slice(11) && post.status === 'published')
      return reply(post ?? {}, post ? 200 : 404)
    }
    return reply({}, 404)
  })
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve))
  t.after(async () => {
    server.closeAllConnections(); await new Promise((resolve) => server.close(resolve))
    assert.ok(resolve(root).startsWith(resolve(tmpdir()) + '\\') || resolve(root).startsWith(resolve(tmpdir()) + '/'))
    assert.ok(root.includes('blog-content-test-'))
    await rm(root, { recursive: true, force: true })
  })
  const base = `http://127.0.0.1:${server.address().port}`
  const env = { BLOG_ADMIN_USERNAME: 'test-admin', BLOG_ADMIN_PASSWORD: 'never-print-password-or-cookie' }
  const call = (command, ...args) => run([command, '--base-url', base, ...args], env)
  const json = async (name, data) => { const path = join(root, name); await writeFile(path, JSON.stringify(data)); return path }
  const create = async () => call('create', '--input', await json(`post-${sequence}.json`, { title: '缓存实践', slug: `cache-${sequence}`, category: '八股', tags: ['Redis'], coverUrl: '/media/cover.webp', mdSource: '## 旧内容\n\n保留原文。' }))
  return { root, base, env, requests, call, json, create, posts, drop: () => { dropCreate = true }, bad: () => { badLogin = true }, redirect: () => { redirectLogin = true } }
}

test('默认草稿、显式状态命令与修改字段保留', async (t) => {
  const f = await fixture(t)
  const draft = (await f.create()).data
  assert.equal(draft.post.status, 'draft'); assert.equal(draft.publicVisible, false)
  const updated = (await f.call('update', '--id', String(draft.post.id), '--expect-updated-at', draft.post.updatedAt, '--input', await f.json('patch.json', { title: '新标题' }))).data
  for (const field of ['slug', 'category', 'tags', 'coverUrl', 'mdSource', 'status']) assert.deepEqual(updated.post[field], draft.post[field])
  assert.equal(updated.post.title, '新标题')
  await assert.rejects(f.call('update', '--id', '1', '--expect-updated-at', draft.post.updatedAt, '--input', await f.json('stale.json', { title: '覆盖' })), { code: 'STALE_VERSION' })
  const published = (await f.call('publish', '--id', '1', '--expect-updated-at', updated.post.updatedAt)).data
  assert.equal(published.publicVisible, true)
  await assert.rejects(f.call('update', '--id', '1', '--expect-updated-at', published.post.updatedAt, '--input', await f.json('live.json', { title: '线上修改' })), { code: 'LIVE_EDIT' })
  const live = (await f.call('update', '--id', '1', '--expect-updated-at', published.post.updatedAt, '--live', '--input', await f.json('live.json', { title: '线上修改' }))).data
  assert.equal(live.post.status, 'published'); assert.equal(live.post.publishedAt, published.post.publishedAt)
  const again = (await f.call('publish', '--id', '1', '--expect-updated-at', live.post.updatedAt)).data
  assert.equal(again.changed, false); assert.equal(again.post.updatedAt, live.post.updatedAt)
  const withdrawn = (await f.call('unpublish', '--id', '1', '--expect-updated-at', live.post.updatedAt)).data
  assert.equal(withdrawn.publicVisible, false); assert.equal(withdrawn.post.publishedAt, published.post.publishedAt)
})

test('精确定位、重复 slug 与原文导出不覆盖', async (t) => {
  const f = await fixture(t), draft = (await f.create()).data.post
  assert.equal((await f.call('get', '--slug', draft.slug)).data.post.id, draft.id)
  assert.equal((await f.call('list', '--q', '缓存', '--status', 'draft')).data.total, 1)
  await assert.rejects(f.call('get', '--slug', 'cache'), { code: 'NOT_FOUND' })
  await assert.rejects(f.call('create', '--input', await f.json('duplicate.json', { title: '重复', slug: draft.slug })), { code: 'SLUG_EXISTS' })
  assert.equal(f.requests.filter((r) => r.method === 'POST' && r.path === '/api/admin/posts').length, 1)
  const out = join(f.root, '原文.md')
  await f.call('get', '--id', '1', '--out', out)
  assert.equal(await readFile(out, 'utf8'), draft.mdSource)
  await assert.rejects(f.call('get', '--id', '1', '--out', out), { code: 'FILE_EXISTS' })
})

test('连接断开后的写入结果未知，不自动重复创建', async (t) => {
  const f = await fixture(t); f.drop()
  await assert.rejects(f.create(), (error) => error.details.writeMayHaveSucceeded === true && error.details.recovery.slug === 'cache-0')
  assert.equal(f.posts.size, 1)
  assert.equal(f.requests.filter((r) => r.method === 'POST' && r.path === '/api/admin/posts').length, 1)
  assert.equal((await f.call('get', '--slug', 'cache-0')).data.post.status, 'draft')
})

test('危险输入、远程 HTTP 和超限文件在联网前拒绝', async (t) => {
  const f = await fixture(t)
  await assert.rejects(f.call('create', '--input', await f.json('publish.json', { title: '标题', slug: 'valid', status: 'published' })), { code: 'INPUT' })
  await assert.rejects(run(['health', '--base-url', 'http://example.com'], {}), { code: 'CONFIG' })
  await assert.rejects(run(['health', '--base-url', 'https://user:password@example.com'], {}), { code: 'CONFIG' })
  await assert.rejects(f.call('get', '--id', '../admin'), { code: 'ARGUMENT' })
  const large = join(f.root, 'large.png'); await writeFile(large, ''); await truncate(large, 21 * 1024 * 1024)
  await assert.rejects(f.call('upload', '--file', large), { code: 'INPUT' })
  assert.equal(f.requests.length, 0)
  assert.throws(() => postPayload(null, { title: 'x', slug: 'x', tags: ['a'.repeat(21)] }), { code: 'INPUT' })
})

test('CLI 单份 JSON、非零失败码、错误不泄露密码或 cookie', async (t) => {
  const f = await fixture(t); f.bad()
  let result
  try { await exec(process.execPath, [fileURLToPath(script), 'list', '--base-url', f.base], { env: { ...process.env, ...f.env } }) }
  catch (error) { result = error }
  assert.equal(result.code, 1); assert.equal(result.stderr, '')
  const value = JSON.parse(result.stdout)
  assert.equal(value.ok, false); assert.equal(value.error.code, 'HTTP_401')
  assert.ok(!result.stdout.includes(f.env.BLOG_ADMIN_PASSWORD)); assert.ok(!result.stdout.includes('never-print-session-token'))
  assert.equal(f.requests.filter((r) => r.path === '/api/auth/login').length, 1)
})

test('登录不跟随重定向，不向新地址转发凭据', async (t) => {
  const f = await fixture(t); f.redirect()
  await assert.rejects(f.call('list'))
  assert.equal(f.requests.filter((r) => r.path === '/trap').length, 0)
})

test('OSS 上传回读使用公开 HTTPS 地址，不发送管理员凭据', async t => {
  const f = await fixture(t), image = join(f.root, 'tiny.png')
  await writeFile(image, 'fixture')
  let publicUrl = 'https://media.example.com/media/blog/tiny.webp', reads = 0
  t.mock.method(globalThis, 'fetch', async (url, options) => {
    const address = String(url)
    if (address.endsWith('/api/auth/login')) return new Response('{}', { headers: { 'set-cookie': 'nuxt-session=never-print-session-token; HttpOnly' } })
    if (address.endsWith('/api/admin/upload')) {
      assert.match(options.headers.cookie, /nuxt-session=/)
      return Response.json({ id: 1, url: '/media/blog/tiny.webp', publicUrl, storage: 'oss' })
    }
    assert.equal(address, publicUrl)
    assert.equal(options.headers.cookie, undefined); assert.equal(options.headers.authorization, undefined)
    assert.equal(options.redirect, 'error'); assert.equal(options.headers.range, 'bytes=0-0')
    reads++
    return new Response('x', { status: 206 })
  })
  assert.equal((await f.call('upload', '--file', image)).data.verified, true)
  assert.equal(reads, 1)
  publicUrl = 'http://media.example.com/media/blog/tiny.webp'
  await assert.rejects(f.call('upload', '--file', image), { code: 'VERIFY_FAILED' })
  assert.equal(reads, 1)
})
