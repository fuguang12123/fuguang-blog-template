import { extname, resolve } from 'node:path'
import { randomBytes } from 'node:crypto'
import sharp from 'sharp'
import type { Metadata } from 'sharp'
import type { MediaVariant } from '../database/schema'
import { createMediaWriter, MediaStorageError } from './media-storage'

// Keep sharp lean on a 4c4g box: two worker threads, no in-memory cache.
sharp.concurrency(2)
sharp.cache(false)

export const IMAGE_WIDTHS = [480, 960, 1600] as const
export const LIMITS = { image: 20 * 1024 * 1024, video: 100 * 1024 * 1024, audio: 30 * 1024 * 1024 }

const VIDEO_EXT: Record<string, string> = { 'video/mp4': '.mp4', 'video/webm': '.webm', 'video/quicktime': '.mov' }
const AUDIO_EXT: Record<string, string> = {
  'audio/mpeg': '.mp3',
  'audio/mp4': '.m4a',
  'audio/x-m4a': '.m4a',
  'audio/ogg': '.ogg',
  'audio/flac': '.flac',
  'audio/wav': '.wav',
}

export function mediaRoot() {
  return resolve(useRuntimeConfig().mediaDir)
}

function datedDir() {
  const d = new Date()
  return `${d.getFullYear()}/${String(d.getMonth() + 1).padStart(2, '0')}`
}

export type SavedMedia = {
  kind: 'image' | 'video' | 'audio'
  path: string
  url: string
  variants: MediaVariant[]
  width: number | null
  height: number | null
  bytes: number
  storage: 'local' | 'oss'
  objectKeys: string[]
  rollback: () => Promise<string[]>
}

/**
 * Store an uploaded file under mediaDir/yyyy/mm/.
 * Images: original kept, plus 480/960/1600 webp variants (never upscaled).
 * GIFs are kept as-is so animation survives. Video and audio are stored untouched.
 */
export async function saveUpload(data: Buffer, mime: string, originalName: string): Promise<SavedMedia> {
  const config = useRuntimeConfig()
  let writer: ReturnType<typeof createMediaWriter>
  try { writer = createMediaWriter({ driver: config.mediaStorage, mediaDir: config.mediaDir, oss: config.oss, publicBaseUrl: config.public.ossMediaBaseUrl }) }
  catch { throw createError({ statusCode: 503, statusMessage: '媒体存储配置不完整，请检查后台环境配置' }) }
  const rel = [writer.directoryPrefix, datedDir()].filter(Boolean).join('/')
  const stem = randomBytes(16).toString('hex')
  const saved = (value: Omit<SavedMedia, 'storage' | 'objectKeys' | 'rollback'>): SavedMedia => ({
    ...value, storage: writer.kind, objectKeys: writer.kind === 'oss' ? [...writer.objectKeys] : [], rollback: writer.rollback,
  })

  try {
    if (mime.startsWith('image/')) {
      if (data.length > LIMITS.image) throw createError({ statusCode: 413, statusMessage: '图片不能超过 20 MB' })
      let meta: Metadata
      try {
        meta = await sharp(data).metadata()
      } catch {
        throw createError({ statusCode: 415, statusMessage: '无法识别这张图片' })
      }

      if (meta.format === 'gif') {
        const file = `${stem}.gif`
        await writer.write(`${rel}/${file}`, data, 'image/gif')
        return saved({ kind: 'image', path: `${rel}/${file}`, url: `/media/${rel}/${file}`, variants: [], width: meta.width ?? null, height: meta.pageHeight ?? meta.height ?? null, bytes: data.length })
      }

      // Keep the original for raster formats only: an uploaded SVG could carry scripts,
      // so for SVGs only the rasterised webp variants are stored.
      const keepOriginal = meta.format !== 'svg'
      const ext = meta.format === 'jpeg' ? '.jpg' : `.${meta.format ?? 'img'}`
      if (keepOriginal) await writer.write(`${rel}/${stem}${ext}`, data, meta.format === 'jpeg' ? 'image/jpeg' : `image/${meta.format}`)

      const variants: MediaVariant[] = []
      let width: number | null = null
      let height: number | null = null
      for (const w of IMAGE_WIDTHS) {
        const out = await sharp(data)
          .rotate() // honour EXIF orientation
          .resize({ width: w, withoutEnlargement: true })
          .webp({ quality: 80, effort: 4 })
          .toBuffer({ resolveWithObject: true })
        const file = `${stem}-${w}.webp`
        await writer.write(`${rel}/${file}`, out.data, 'image/webp')
        variants.push({ width: out.info.width, url: `/media/${rel}/${file}` })
        width = out.info.width
        height = out.info.height
      }
      // Markdown links to the 960 variant; the renderer adds srcset for the rest.
      const path = keepOriginal ? `${rel}/${stem}${ext}` : `${rel}/${stem}-1600.webp`
      return saved({ kind: 'image', path, url: variants[1]!.url, variants, width, height, bytes: data.length })
    }

    const videoExt = VIDEO_EXT[mime]
    const audioExt = AUDIO_EXT[mime]
    const kind = videoExt ? 'video' : audioExt ? 'audio' : null
    if (!kind) throw createError({ statusCode: 415, statusMessage: `不支持的文件类型：${mime || extname(originalName) || '未知'}` })
    if (data.length > LIMITS[kind]) {
      throw createError({ statusCode: 413, statusMessage: kind === 'video' ? '视频不能超过 100 MB' : '音频不能超过 30 MB' })
    }
    const file = `${stem}${videoExt ?? audioExt}`
    await writer.write(`${rel}/${file}`, data, mime)
    return saved({ kind, path: `${rel}/${file}`, url: `/media/${rel}/${file}`, variants: [], width: null, height: null, bytes: data.length })
  } catch (error) {
    const failed = await writer.rollback()
    if (failed.length) console.warn('媒体回收待重试', { paths: failed })
    if (error instanceof MediaStorageError) throw createError({ statusCode: 502, statusMessage: '媒体上传失败，请检查网络、配置和写入权限' })
    throw error
  }
}
