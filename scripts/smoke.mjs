import assert from 'node:assert/strict'
import { readFile, mkdir, writeFile } from 'node:fs/promises'
import { parseEnv } from 'node:util'
import { deflateSync } from 'node:zlib'
import { randomUUID } from 'node:crypto'

const envArg = process.argv.find((arg) => arg.startsWith('--env-file='))?.slice(11)
const fileEnv = envArg ? parseEnv(await readFile(envArg, 'utf8')) : {}
const env = { ...fileEnv, ...process.env }
const base = new URL(process.argv.find((arg) => arg.startsWith('--base-url='))?.slice(11) || env.BASE_URL || 'http://localhost:8080')
assert.ok(['http:', 'https:'].includes(base.protocol) && !base.username && !base.password, 'BASE_URL 必须是 HTTP(S) 地址')
const username = env.ADMIN_USERNAME || env.NUXT_ADMIN_USERNAME || (env.QA_ADMIN_PASSWORD ? 'qa-admin' : 'admin')
const password = env.ADMIN_PASSWORD || env.NUXT_ADMIN_PASSWORD || env.QA_ADMIN_PASSWORD
assert.ok(password, '请通过 ADMIN_PASSWORD、NUXT_ADMIN_PASSWORD 或 --env-file 提供管理员密码')
const jar = new Map(), checks = []
let postId
const runId = `smoke-${randomUUID()}`

async function request(path, { method = 'GET', body, headers = {}, cookies = jar } = {}) {
  const response = await fetch(new URL(path, base), {
    method, headers: { 'user-agent': 'BlogSmoke/1.0', ...(cookies.size ? { cookie: [...cookies].map(([k, v]) => `${k}=${v}`).join('; ') } : {}), ...headers }, body,
    redirect: 'manual', signal: AbortSignal.timeout(30_000),
  })
  for (const value of response.headers.getSetCookie()) {
    const pair = value.split(';')[0], at = pair.indexOf('=')
    cookies.set(pair.slice(0, at), pair.slice(at + 1))
  }
  return response
}
async function json(path, method = 'GET', value, options = {}) {
  const response = await request(path, { method, ...(value === undefined ? {} : { body: JSON.stringify(value), headers: { 'content-type': 'application/json' } }), ...options })
  assert.ok(response.ok, `${method} ${path} 返回 ${response.status}`)
  return response.json()
}
const pass = (label) => { checks.push(label); console.log(`✓ ${label}`) }

function png() {
  const crc = (bytes) => {
    let value = 0xffffffff
    for (const byte of bytes) { value ^= byte; for (let bit = 0; bit < 8; bit++) value = (value >>> 1) ^ (value & 1 ? 0xedb88320 : 0) }
    return (value ^ 0xffffffff) >>> 0
  }
  const chunk = (type, data) => {
    const name = Buffer.from(type), size = Buffer.alloc(4), checksum = Buffer.alloc(4)
    size.writeUInt32BE(data.length); checksum.writeUInt32BE(crc(Buffer.concat([name, data])))
    return Buffer.concat([size, name, data, checksum])
  }
  const ihdr = Buffer.alloc(13); ihdr.writeUInt32BE(1); ihdr.writeUInt32BE(1, 4); ihdr[8] = 8; ihdr[9] = 2
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', ihdr), chunk('IDAT', deflateSync(Buffer.from([0, 255, 210, 63]))), chunk('IEND', Buffer.alloc(0))])
}

try {
  assert.equal((await json('/api/health')).db, 'ok')
  assert.equal((await request('/api/admin/posts')).status, 401)
  pass('健康检查与后台登录保护')
  const home = await request('/', { headers: { accept: 'text/html' } })
  assert.equal(home.status, 200); assert.match(await home.text(), /<a\b[^>]*class="[^"]*\blogo\b[^"]*"[^>]*>/, '首页应包含站点标识链接')
  const visitorCookie = home.headers.getSetCookie().find((value) => value.startsWith('blog-visitor=')) ?? ''
  assert.match(visitorCookie, /HttpOnly/i); assert.match(visitorCookie, /Max-Age=31536000/i)
  assert.ok(jar.has('blog-visitor'), '首页应设置访客 cookie')
  const publicList = await json('/api/posts')
  if (publicList.items.length) assert.equal((await request(`/posts/${publicList.items[0].slug}`, { headers: { accept: 'text/html', 'user-agent': 'SmokeBot' } })).status, 200)
  assert.match(await (await request('/rss.xml')).text(), /<rss/)
  pass('首页、文章页与 RSS')
  await json('/api/auth/login', 'POST', { username, password })
  const draft = { title: `冒烟测试 ${runId}`, slug: runId, category: '随笔', tags: ['smoke'], mdSource: '## 冒烟验证\n\n这是一篇测试草稿。', status: 'draft' }
  const created = await json('/api/admin/posts', 'POST', draft); postId = created.id
  assert.equal((await request(`/api/posts/${runId}`)).status, 404)
  assert.equal((await request(`/api/posts/${runId}/like`)).status, 404)
  assert.equal((await request(`/api/posts/${runId}/like`, { method: 'DELETE' })).status, 404)
  pass('登录、创建草稿与草稿不可公开')
  const form = new FormData(); form.append('file', new Blob([png()], { type: 'image/png' }), `${runId}.png`)
  const upload = await (await request('/api/admin/upload', { method: 'POST', body: form })).json()
  assert.equal(upload.kind, 'image'); assert.equal(upload.variants.length, 3)
  const mediaUrl = new URL(upload.publicUrl || upload.url, base)
  assert.ok(['http:', 'https:'].includes(mediaUrl.protocol) && !mediaUrl.username && !mediaUrl.password && (mediaUrl.origin === base.origin || mediaUrl.protocol === 'https:'))
  // Public object storage must never receive the administrator's session cookie.
  const mediaResponse = await fetch(mediaUrl, { redirect: 'error', signal: AbortSignal.timeout(30_000), headers: { 'user-agent': 'BlogSmokeBot/1.0' } })
  assert.equal(mediaResponse.status, 200); await mediaResponse.body?.cancel()
  const source = `${draft.mdSource}\n\n${upload.markdown}\n\n\`\`\`java\nSystem.out.println("验证");\n\`\`\``
  const preview = await json('/api/admin/preview', 'POST', { mdSource: source })
  assert.equal(preview.toc.length, 1); assert.match(preview.html, /srcset=/); assert.match(preview.html, /data-copy/)
  pass('图片上传、响应式变体与 Markdown 预览')
  await json(`/api/admin/posts/${postId}`, 'PUT', { ...draft, mdSource: source, status: 'published' })
  const article = await json(`/api/posts/${runId}`)
  assert.ok(!('mdSource' in article)); assert.match(article.html, /冒烟验证/)
  const filtered = await json('/api/posts?tag=smoke')
  assert.ok(filtered.items.some((post) => post.id === postId))
  pass('发布、公开正文与标签筛选')
  const likes = await Promise.all(Array.from({ length: 3 }, () => json(`/api/posts/${runId}/like`, 'POST')))
  assert.equal(likes.filter((item) => item.counted).length, 1)
  const visitorB = new Map(); await request('/', { cookies: visitorB })
  assert.notEqual(visitorB.get('blog-visitor'), jar.get('blog-visitor'))
  assert.equal((await json(`/api/posts/${runId}/like`, 'POST', undefined, { cookies: visitorB })).counted, true)
  assert.equal((await json(`/api/posts/${runId}/like`, 'POST')).likes, 2)
  pass('同一访客并发去重，不同访客同 IP 可以分别点赞')
  assert.equal((await json(`/api/posts/${runId}/like`)).liked, true)
  const unlikes = await Promise.all(Array.from({ length: 3 }, () => json(`/api/posts/${runId}/like`, 'DELETE')))
  assert.equal(unlikes.filter((item) => item.counted).length, 1)
  assert.ok(unlikes.every((item) => item.likes === 1 && !item.liked))
  assert.equal((await json(`/api/posts/${runId}/like`, 'DELETE')).counted, false)
  assert.equal((await json(`/api/posts/${runId}/like`)).liked, false)
  assert.equal((await json(`/api/posts/${runId}/like`, 'GET', undefined, { cookies: visitorB })).liked, true)
  const restored = await json(`/api/posts/${runId}/like`, 'POST')
  assert.equal(restored.likes, 2); assert.equal(restored.liked, true)
  pass('取消点赞并发去重、独立访客状态、取消后可重新点赞')
  let baseline = await json(`/api/admin/posts/${postId}`)
  // Wait only for previously scheduled human view increments, then verify bot requests.
  for (let i = 0; i < 10; i++) {
    await new Promise((resolve) => setTimeout(resolve, 40))
    const current = await json(`/api/admin/posts/${postId}`)
    if (current.viewCount === baseline.viewCount) break
    baseline = current
  }
  await json(`/api/posts/${runId}`, 'GET', undefined, { headers: { 'user-agent': 'Googlebot/2.1' } })
  await json(`/api/posts/${runId}`, 'GET', undefined, { headers: { 'user-agent': 'ExampleSpider' } })
  assert.equal((await json(`/api/admin/posts/${postId}`)).viewCount, baseline.viewCount)
  pass('爬虫请求不增加阅读数')
} finally {
  if (postId) {
    const removed = await request(`/api/admin/posts/${postId}`, { method: 'DELETE' })
    assert.ok(removed.ok, '测试草稿清理失败')
    assert.equal((await request(`/api/posts/${runId}`)).status, 404)
    pass('临时文章删除并从前台消失')
  }
}
const report = env.SMOKE_REPORT || 'output/core-features/smoke-report.json'
await mkdir(new URL('.', new URL(report, `file:///${process.cwd().replaceAll('\\', '/')}/`)), { recursive: true })
await writeFile(report, JSON.stringify({ status: 'passed', base: base.origin, at: new Date().toISOString(), checks, cleanup: 'Temporary article deleted; the small test upload remains in the media directory' }, null, 2))
console.log('冒烟通过。临时文章已清理；测试小图保留在媒体目录。')
