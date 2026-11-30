#!/usr/bin/env node
import { readFile, stat, writeFile } from 'node:fs/promises'
import { openAsBlob } from 'node:fs'
import { basename, extname } from 'node:path'
import { parseArgs, parseEnv } from 'node:util'
import { pathToFileURL } from 'node:url'

const fields = ['title', 'slug', 'summary', 'category', 'tags', 'coverUrl', 'mdSource']
const defaults = { title: '', slug: '', summary: '', category: '随笔', tags: [], coverUrl: null, mdSource: '' }
const commands = {
  health: [], list: ['q', 'status'], get: ['id', 'slug', 'out'],
  preview: ['id', 'markdown', 'out'], create: ['input', 'markdown'],
  update: ['id', 'input', 'markdown', 'expect-updated-at', 'live'],
  publish: ['id', 'expect-updated-at'], unpublish: ['id', 'expect-updated-at'], upload: ['file'], help: [],
}
const common = ['base-url', 'env-file']
const options = Object.fromEntries([...new Set([...common, ...Object.values(commands).flat()])].map((key) => [key, { type: key === 'live' ? 'boolean' : 'string' }]))

class BlogError extends Error {
  constructor(code, message, details = {}) { super(message); this.code = code; this.details = details }
}
const fail = (code, message, details) => { throw new BlogError(code, message, details) }
const requireValue = (value, name) => { if (!value) fail('ARGUMENT', `缺少 ${name}`); return value }
const postId = (value) => {
  if (!/^[1-9]\d*$/.test(value ?? '') || !Number.isSafeInteger(Number(value))) fail('ARGUMENT', '--id 必须是正整数')
  return Number(value)
}
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b)
const utf8 = async (path) => (await readFile(path, 'utf8')).replace(/^\uFEFF/, '')
async function outputFile(path, content) {
  try { await writeFile(path, content, { encoding: 'utf8', flag: 'wx' }) }
  catch (error) { if (error.code === 'EEXIST') fail('FILE_EXISTS', '输出文件已存在，请选新路径以保留原文'); throw error }
}

export function postPayload(existing, patch) {
  if (!patch || typeof patch !== 'object' || Array.isArray(patch)) fail('INPUT', '元数据必须是 JSON 对象')
  if (Object.keys(patch).some((key) => !fields.includes(key))) fail('INPUT', '元数据仅支持 title、slug、summary、category、tags、coverUrl、mdSource；状态请用 publish / unpublish')
  const value = { ...defaults, ...Object.fromEntries(fields.map((key) => [key, existing?.[key] ?? defaults[key]])), ...patch }
  for (const key of ['title', 'slug', 'summary', 'category']) {
    if (typeof value[key] !== 'string') fail('INPUT', `${key} 必须是字符串`)
    value[key] = value[key].trim()
  }
  if (!value.title || value.title.length > 200) fail('INPUT', '标题长度必须为 1–200 字符')
  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(value.slug) || value.slug.length > 120) fail('INPUT', '必须指定唯一 slug：小写英文、数字和连字符，最多 120 字符')
  if (value.summary.length > 500 || !value.category || value.category.length > 20) fail('INPUT', '摘要最多 500 字符，分类长度 1–20 字符')
  if (!Array.isArray(value.tags) || value.tags.length > 10 || value.tags.some((tag) => typeof tag !== 'string' || !tag.trim() || tag.trim().length > 20)) fail('INPUT', '最多 10 个标签，每个长度 1–20 字符')
  value.tags = [...new Set(value.tags.map((tag) => tag.trim()))]
  if (value.coverUrl !== null && (typeof value.coverUrl !== 'string' || value.coverUrl.length > 500)) fail('INPUT', 'coverUrl 必须为 null 或不超过 500 字符的字符串')
  value.coverUrl = value.coverUrl?.trim() || null
  if (typeof value.mdSource !== 'string' || value.mdSource.length > 500_000) fail('INPUT', 'mdSource 必须是最多 500000 字符的 Markdown')
  return { ...value, status: existing?.status ?? 'draft' }
}

const mediaTypes = {
  '.png': ['image/png', 20], '.jpg': ['image/jpeg', 20], '.jpeg': ['image/jpeg', 20],
  '.webp': ['image/webp', 20], '.gif': ['image/gif', 20], '.svg': ['image/svg+xml', 20], '.avif': ['image/avif', 20],
  '.mp4': ['video/mp4', 100], '.webm': ['video/webm', 100], '.mov': ['video/quicktime', 100],
  '.mp3': ['audio/mpeg', 30], '.m4a': ['audio/mp4', 30], '.ogg': ['audio/ogg', 30],
  '.flac': ['audio/flac', 30], '.wav': ['audio/wav', 30],
}
function previewDocument(html, base) {
  // Render author HTML without allowing scripts or frames in the local review file.
  return `<!doctype html><html lang="zh-CN"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width"><meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'; img-src http: https: data:; media-src http: https:; base-uri http: https:"><base href="${base.origin}/"><title>文章内容预览</title><style>body{max-width:780px;margin:40px auto;padding:0 24px;font:17px/1.8 system-ui;color:#222;background:#faf8f1}img,video{max-width:100%}pre{padding:18px;overflow:auto;background:#242424;color:#eee}table{border-collapse:collapse}td,th{border:1px solid #aaa;padding:8px}blockquote{border-left:3px solid;padding-left:16px}</style></head><body>${html}</body></html>`
}

export async function run(argv, env = process.env) {
  const { values: args, positionals } = parseArgs({ args: argv, options, allowPositionals: true, strict: true })
  const command = positionals[0] ?? 'help'
  if (!Object.hasOwn(commands, command) || positionals.length > 1) fail('ARGUMENT', '未知命令；运行 help 查看用法')
  for (const key of Object.keys(args)) if (![...common, ...commands[command]].includes(key)) fail('ARGUMENT', `${command} 不支持 --${key}`)
  if (command === 'help') return { ok: true, command, data: { commands, common, usage: 'node blog.mjs <command> --base-url <origin> --env-file <private.env> [options]', credentials: 'BLOG_ADMIN_USERNAME / BLOG_ADMIN_PASSWORD，或 NUXT_ADMIN_*；不支持密码参数', output: 'JSON only; nonzero exit + ok:false on failure; writes are read back' } }
  const fileEnv = args['env-file'] ? parseEnv(await utf8(args['env-file'])) : {}
  const config = { ...fileEnv, ...env }
  let base
  try { base = new URL(requireValue(args['base-url'] ?? config.BLOG_BASE_URL, '--base-url 或 BLOG_BASE_URL')) }
  catch (error) { if (error instanceof BlogError) throw error; fail('CONFIG', '博客地址必须是 HTTP(S) 源站地址') }
  if (!['http:', 'https:'].includes(base.protocol) || base.username || base.password || base.pathname !== '/' || base.search || base.hash) fail('CONFIG', '博客地址必须为 HTTP(S) 源站地址，不能带密码、子路径或查询参数')
  const local = ['localhost', '127.0.0.1', '[::1]'].includes(base.hostname)
  if (base.protocol !== 'https:' && !local) fail('CONFIG', '远程博客须使用 HTTPS；仅 localhost / 127.0.0.1 / ::1 允许 HTTP')

  // Validate local input before logging in or writing anything.
  let id = args.id ? postId(args.id) : undefined
  let patch = args.input ? JSON.parse(await utf8(args.input)) : {}
  if (args.markdown) patch = { ...patch, mdSource: await utf8(args.markdown) }
  if (command === 'get' && Boolean(id) === Boolean(args.slug)) fail('ARGUMENT', 'get 必须且只能指定 --id 或 --slug')
  if (command === 'preview' && Boolean(id) === Boolean(args.markdown)) fail('ARGUMENT', 'preview 必须且只能指定 --id 或 --markdown')
  if (['update', 'publish', 'unpublish'].includes(command)) {
    requireValue(id, '--id'); requireValue(args['expect-updated-at'], '--expect-updated-at')
  }
  if (command === 'update' && !args.input && !args.markdown) fail('ARGUMENT', 'update 需要 --input 或 --markdown')
  if (command === 'create') { requireValue(args.input, '--input'); postPayload(null, patch) }
  if (command === 'list' && args.status && !['draft', 'published'].includes(args.status)) fail('ARGUMENT', '--status 仅支持 draft / published')
  if (args.slug && !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(args.slug)) fail('ARGUMENT', '--slug 格式不正确')
  let uploadType
  if (command === 'upload') {
    requireValue(args.file, '--file'); uploadType = mediaTypes[extname(args.file).toLowerCase()]
    if (!uploadType) fail('INPUT', '不支持这种文件扩展名；支持图片、视频和音频，不支持 PDF / ZIP')
    const info = await stat(args.file)
    if (!info.isFile() || !info.size || info.size > uploadType[1] * 1024 * 1024) fail('INPUT', `文件必须非空且不超过 ${uploadType[1]} MB`)
  }
  const secrets = [], jar = new Map()
  let mutation
  async function request(path, { method = 'GET', value, body, publicRequest = false, allow404 = false } = {}) {
    const headers = { 'user-agent': 'BlogContentSkillBot/1.0', accept: 'application/json' }
    if (!publicRequest && jar.size) headers.cookie = [...jar].map(([k, v]) => `${k}=${v}`).join('; ')
    if (value !== undefined) { headers['content-type'] = 'application/json'; body = JSON.stringify(value) }
    const response = await fetch(new URL(path, base), { method, headers, body, redirect: 'error', signal: AbortSignal.timeout(command === 'upload' ? 120_000 : 30_000) })
    if (!publicRequest) for (const cookie of response.headers.getSetCookie()) {
      const pair = cookie.split(';')[0], at = pair.indexOf('=')
      jar.set(pair.slice(0, at), pair.slice(at + 1)); secrets.push(pair.slice(at + 1))
    }
    if (allow404 && response.status === 404) { await response.body?.cancel(); return null }
    if (!response.ok) {
      await response.body?.cancel()
      fail(`HTTP_${response.status}`, `博客 API 返回 ${response.status}，未自动重试`, { httpStatus: response.status })
    }
    return response.json()
  }
  const publicPath = (slug) => `/api/posts/${encodeURIComponent(slug)}`
  const articleLinks = (post) => ({ editorUrl: `${base.origin}/admin/edit/${post.id}`, articleUrl: `${base.origin}/posts/${post.slug}` })
  const get = (articleId) => request(`/api/admin/posts/${articleId}`)
  async function verified(post, expected, changed) {
    const mismatches = Object.keys(expected).filter((key) => !(key === 'summary' && expected[key] === '') && !same(post[key], expected[key]))
    if (mismatches.length) fail('VERIFY_FAILED', '后台回读与提交内容不一致，请读取当前文章后核对', { fields: mismatches })
    const published = await request(publicPath(post.slug), { publicRequest: true, allow404: true })
    if (post.status === 'published' ? published?.id !== post.id || published?.title !== post.title : published !== null) fail('VERIFY_FAILED', '文章状态与公开可见性不一致，请核对目标站点')
    return { post, ...articleLinks(post), changed, verified: true, publicVisible: published !== null }
  }
  try {
    if (command === 'health') {
      const data = await request('/api/health', { publicRequest: true })
      if (!data.ok || data.db !== 'ok') fail('UNHEALTHY', '博客或数据库尚未就绪')
      return { ok: true, command, baseUrl: base.origin, data }
    }
    const username = requireValue(config.BLOG_ADMIN_USERNAME ?? config.NUXT_ADMIN_USERNAME, 'BLOG_ADMIN_USERNAME 或 NUXT_ADMIN_USERNAME')
    const password = requireValue(config.BLOG_ADMIN_PASSWORD ?? config.NUXT_ADMIN_PASSWORD, 'BLOG_ADMIN_PASSWORD 或 NUXT_ADMIN_PASSWORD')
    secrets.push(password)
    await request('/api/auth/login', { method: 'POST', value: { username, password } })
    if (!jar.size) fail('LOGIN', '登录未返回 session cookie，请核对站点配置')
    let data
    if (command === 'list') {
      const all = await request('/api/admin/posts'), q = (args.q ?? '').trim().toLocaleLowerCase()
      const items = all.filter((post) => (!args.status || post.status === args.status) && (!q || `${post.title}\n${post.slug}`.toLocaleLowerCase().includes(q)))
      data = { items, total: items.length }
    } else if (command === 'get') {
      if (args.slug) {
        const matches = (await request('/api/admin/posts')).filter((post) => post.slug === args.slug)
        if (matches.length !== 1) fail('NOT_FOUND', '没有找到唯一匹配的完整 slug')
        id = matches[0].id
      }
      const post = await get(id)
      if (args.out) await outputFile(args.out, post.mdSource)
      data = { post, ...articleLinks(post), ...(args.out ? { markdownFile: args.out } : {}) }
    } else if (command === 'preview') {
      const mdSource = args.markdown ? patch.mdSource : (await get(id)).mdSource
      const preview = await request('/api/admin/preview', { method: 'POST', value: { mdSource } })
      if (args.out) await outputFile(args.out, previewDocument(preview.html, base))
      data = { ...preview, ...(args.out ? { previewFile: args.out } : {}) }
    } else if (command === 'create') {
      const payload = postPayload(null, patch)
      if ((await request('/api/admin/posts')).some((post) => post.slug === payload.slug)) fail('SLUG_EXISTS', 'slug 已存在，先精确读取，不能盲目重复创建')
      mutation = { slug: payload.slug }
      const created = await request('/api/admin/posts', { method: 'POST', value: payload })
      mutation.id = created.id
      data = await verified(await get(created.id), payload, true)
    } else if (['update', 'publish', 'unpublish'].includes(command)) {
      const existing = await get(id)
      if (existing.updatedAt !== args['expect-updated-at']) fail('STALE_VERSION', '文章已变化，请重新读取并合并内容', { id, updatedAt: existing.updatedAt })
      if (command === 'update' && existing.status === 'published' && !args.live) fail('LIVE_EDIT', '修改已发布文章会立即公开，明确授权后使用 --live；准备修改稿请保存在本地')
      const payload = postPayload(existing, command === 'update' ? patch : {})
      if (command !== 'update') payload.status = command === 'publish' ? 'published' : 'draft'
      const changed = Object.keys(payload).some((key) => !same(payload[key], existing[key]))
      if (changed) {
        // Preflight only: the current API has no atomic If-Match / revision support.
        if ((await get(id)).updatedAt !== existing.updatedAt) fail('STALE_VERSION', '提交前文章已变化，请重新读取并合并内容', { id })
        mutation = { id, slug: payload.slug }
        await request(`/api/admin/posts/${id}`, { method: 'PUT', value: payload })
      }
      data = await verified(await get(id), payload, changed)
    } else if (command === 'upload') {
      const form = new FormData()
      form.append('file', await openAsBlob(args.file, { type: uploadType[0] }), basename(args.file))
      mutation = { upload: true, fileName: basename(args.file) }
      data = await request('/api/admin/upload', { method: 'POST', body: form })
      mutation.mediaId = data.id; mutation.url = data.url
      if (!data.url?.startsWith('/media/') || data.url.startsWith('//') || new URL(data.url, base).origin !== base.origin) fail('VERIFY_FAILED', '上传返回的媒体地址不属于本博客')
      const publicUrl = new URL(data.publicUrl || data.url, base)
      if (!['http:', 'https:'].includes(publicUrl.protocol) || publicUrl.username || publicUrl.password || (publicUrl.origin !== base.origin && publicUrl.protocol !== 'https:')) fail('VERIFY_FAILED', '上传返回的公开地址无效')
      const response = await fetch(publicUrl, { headers: { range: 'bytes=0-0', 'user-agent': 'BlogContentSkillBot/1.0' }, redirect: 'error', signal: AbortSignal.timeout(30_000) })
      await response.body?.cancel()
      if (!response.ok) fail('VERIFY_FAILED', '文件上传后无法访问，请先核对，勿重复上传')
      data = { ...data, verified: true }
    }
    return { ok: true, command, baseUrl: base.origin, data }
  } catch (error) {
    // Never relay API response bodies or fetch internals, which can contain secrets.
    const message = error instanceof BlogError ? error.message : error.code?.startsWith('E') ? '本地文件操作失败，请检查路径和权限' : '网络、响应解析或本地操作失败，请检查目标与输入文件'
    error = new BlogError(error.code ?? 'REQUEST_FAILED', message, { ...(error.details ?? {}), ...(mutation ? { writeMayHaveSucceeded: true, recovery: mutation } : {}) })
    for (const secret of secrets.filter(Boolean)) error.message = error.message.replaceAll(secret, '[REDACTED]')
    throw error
  }
}

export async function main(argv = process.argv.slice(2)) {
  try { console.log(JSON.stringify(await run(argv))) }
  catch (error) {
    console.log(JSON.stringify({ ok: false, error: { code: error instanceof BlogError ? error.code : 'INPUT', message: error instanceof BlogError ? error.message : '参数或本地输入文件无效，运行 help 查看用法', ...(error.details ?? {}) } }))
    process.exitCode = 1
  }
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) await main()
