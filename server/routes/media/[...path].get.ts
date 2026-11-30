import { createReadStream } from 'node:fs'
import { stat } from 'node:fs/promises'
import { extname, resolve, sep } from 'node:path'

const TYPES: Record<string, string> = {
  '.webp': 'image/webp', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.png': 'image/png', '.gif': 'image/gif',
  '.avif': 'image/avif', '.svg': 'image/svg+xml', '.mp4': 'video/mp4', '.webm': 'video/webm', '.mov': 'video/quicktime',
  '.mp3': 'audio/mpeg', '.m4a': 'audio/mp4', '.ogg': 'audio/ogg', '.flac': 'audio/flac', '.wav': 'audio/wav',
}

/**
 * Serves uploaded media when running without Caddy (local dev / `npm run preview`).
 * Caddy serves local media from disk and forwards /media/blog/* here.
 */
export default defineEventHandler(async (event) => {
  const root = mediaRoot()
  let rel = ''
  try {
    rel = decodeURIComponent(getRouterParam(event, 'path') ?? '')
  } catch {
    throw createError({ statusCode: 400 })
  }
  const file = resolve(root, rel)
  if (!file.startsWith(root + sep)) throw createError({ statusCode: 404 })

  const info = await stat(file).catch(() => null)
  if (!info?.isFile()) {
    const base = useRuntimeConfig().public.ossMediaBaseUrl
    const path = `/media/${rel}`
    if (base && isOssMediaPath(path) && /^[a-zA-Z0-9_/-]+\.[a-zA-Z0-9]+$/.test(rel) && !rel.split('/').some(part => !part || part === '.' || part === '..')) {
      setResponseHeader(event, 'cache-control', 'public, max-age=60')
      return sendRedirect(event, resolveMediaUrl(path, '', base), 302)
    }
    throw createError({ statusCode: 404 })
  }

  const type = TYPES[extname(file).toLowerCase()] ?? 'application/octet-stream'
  setResponseHeaders(event, {
    'content-type': type,
    'cache-control': 'public, max-age=31536000, immutable',
    'accept-ranges': 'bytes',
    'x-content-type-options': 'nosniff',
  })
  if (type === 'image/svg+xml') setResponseHeader(event, 'content-security-policy', "default-src 'none'; style-src 'unsafe-inline'")

  // Minimal single-range support so <video> can seek.
  const range = getRequestHeader(event, 'range')?.match(/^bytes=(\d*)-(\d*)$/)
  if (range && (range[1] || range[2])) {
    const size = info.size
    let start = range[1] ? Number(range[1]) : size - Number(range[2])
    let end = range[1] && range[2] ? Number(range[2]) : size - 1
    start = Math.max(0, start)
    end = Math.min(end, size - 1)
    if (start > end) {
      setResponseHeader(event, 'content-range', `bytes */${size}`)
      throw createError({ statusCode: 416 })
    }
    setResponseStatus(event, 206)
    setResponseHeaders(event, { 'content-range': `bytes ${start}-${end}/${size}`, 'content-length': end - start + 1 })
    return sendStream(event, createReadStream(file, { start, end }))
  }
  setResponseHeader(event, 'content-length', info.size)
  return sendStream(event, createReadStream(file))
})
