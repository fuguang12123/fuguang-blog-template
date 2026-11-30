import { mkdir, open, unlink } from 'node:fs/promises'
import { dirname, resolve, sep } from 'node:path'
import { randomUUID } from 'node:crypto'
import { createRequire } from 'node:module'
import type OSS from 'ali-oss'

export type MediaStorageConfig = {
  driver: string
  mediaDir: string
  publicBaseUrl: string
  oss: { region: string; endpoint: string; bucket: string; accessKeyId: string; accessKeySecret: string; prefix: string }
}
export class MediaStorageError extends Error {
  code: 'CONFIG' | 'PATH' | 'WRITE'
  constructor(code: 'CONFIG' | 'PATH' | 'WRITE') { super('媒体存储操作失败'); this.code = code }
}
type Client = Pick<OSS, 'put' | 'head' | 'delete'>

export function storagePath(path: string) {
  if (!/^[a-zA-Z0-9_/-]+\.[a-zA-Z0-9]+$/.test(path) || path.split('/').some(part => !part || part === '.' || part === '..')) throw new MediaStorageError('PATH')
  return path
}
export function ossSettings(config: MediaStorageConfig) {
  const oss = config.oss
  const region = oss.region.trim().replace(/^oss-/, '')
  const endpoint = oss.endpoint.trim().replace(/^https:\/\//, '').replace(/\/$/, '') || `oss-${region}.aliyuncs.com`
  const prefix = oss.prefix.trim().replace(/\/$/, '')
  let publicUrl: URL
  try { publicUrl = new URL(config.publicBaseUrl) } catch { throw new MediaStorageError('CONFIG') }
  if (!/^[a-z0-9-]+$/.test(region) || !/^oss-[a-z0-9-]+\.aliyuncs\.com$/.test(endpoint) || !/^[a-z0-9][a-z0-9-]{1,61}[a-z0-9]$/.test(oss.bucket)
    || !oss.accessKeyId || !oss.accessKeySecret || !/^media\/blog(?:\/[a-zA-Z0-9_-]+)*$/.test(prefix)
    || publicUrl.protocol !== 'https:' || publicUrl.username || publicUrl.password || publicUrl.search || publicUrl.hash || publicUrl.pathname !== '/') throw new MediaStorageError('CONFIG')
  return { region: `oss-${region}`, endpoint: `https://${endpoint}`, prefix }
}

/** One writer per upload; rollback never scans a bucket or removes pre-existing objects. */
export function createMediaWriter(config: MediaStorageConfig, dependencies: { client?: Client } = {}) {
  if (!['local', 'oss'].includes(config.driver)) throw new MediaStorageError('CONFIG')
  const kind = config.driver as 'local' | 'oss', localRoot = resolve(config.mediaDir)
  const settings = kind === 'oss' ? ossSettings(config) : null
  const uploadId = randomUUID(), owned = new Set<string>(), uncertain = new Set<string>()
  // These supported transport options are missing from the community type declarations.
  const options: OSS.Options & { retryMax: number; maxSockets: number } = {
    accessKeyId: config.oss.accessKeyId, accessKeySecret: config.oss.accessKeySecret,
    bucket: config.oss.bucket, region: settings?.region, endpoint: settings?.endpoint,
    secure: true, authorizationV4: true, timeout: 30_000, retryMax: 0, maxSockets: 4,
  }
  let client = settings ? dependencies.client ?? null : null
  if (settings && !client) {
    const OSSClient: typeof OSS = createRequire(import.meta.url)('ali-oss')
    client = new OSSClient(options)
  }
  const localPath = (path: string) => {
    const file = resolve(localRoot, storagePath(path))
    if (!file.startsWith(localRoot + sep)) throw new MediaStorageError('PATH')
    return file
  }
  const objectKey = (path: string) => {
    const key = `media/${storagePath(path)}`
    if (!settings || !key.startsWith(settings.prefix + '/')) throw new MediaStorageError('PATH')
    return key
  }
  return {
    kind,
    directoryPrefix: settings ? settings.prefix.slice('media/'.length) : '',
    objectKeys: owned,
    async write(path: string, data: Buffer, mime: string) {
      if (!client) {
        const file = localPath(path)
        try {
          await mkdir(dirname(file), { recursive: true })
          const handle = await open(file, 'wx')
          owned.add(path)
          try { await handle.writeFile(data) } finally { await handle.close() }
        } catch { throw new MediaStorageError('WRITE') }
        return
      }
      const key = objectKey(path)
      uncertain.add(key)
      try {
        await client.put(key, data, { headers: {
          'Content-Type': mime, 'Cache-Control': 'public, max-age=31536000, immutable',
          'x-oss-forbid-overwrite': 'true', 'x-oss-meta-blog-upload': uploadId,
        } })
        owned.add(key); uncertain.delete(key)
      } catch { throw new MediaStorageError('WRITE') }
    },
    async rollback() {
      const failed: string[] = []
      if (client) for (const key of uncertain) {
        try {
          const result = await client.head(key)
          const headers = result.res.headers as Record<string, string>
          if (headers['x-oss-meta-blog-upload'] === uploadId) owned.add(key)
          uncertain.delete(key)
        } catch (error) {
          if ((error as { status?: number }).status === 404) uncertain.delete(key)
          else failed.push(key)
        }
      }
      for (const key of owned) {
        try { if (client) await client.delete(key); else await unlink(localPath(key)); owned.delete(key) }
        catch { failed.push(key) }
      }
      return [...new Set(failed)]
    },
  }
}
