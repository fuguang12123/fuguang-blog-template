export default defineEventHandler(async (event) => {
  const parts = await readMultipartFormData(event)
  const file = parts?.find((p) => p.name === 'file' && p.filename)
  if (!file) throw createError({ statusCode: 400, statusMessage: '没有收到文件' })

  const saved = await saveUpload(file.data, file.type ?? '', file.filename ?? '')
  let mediaId: number
  try {
    const [row] = await useDb()
      .insert(schema.media)
      .values({
        kind: saved.kind,
        originalName: (file.filename ?? '').slice(0, 200),
        path: saved.path,
        variants: saved.variants,
        width: saved.width,
        height: saved.height,
        bytes: saved.bytes,
        storage: saved.storage,
        objectKeys: saved.objectKeys,
      })
      .returning({ id: schema.media.id })
    mediaId = row!.id
  } catch {
    const failed = await saved.rollback()
    if (failed.length) console.warn('媒体登记失败，回收待重试', { paths: failed })
    throw createError({ statusCode: 500, statusMessage: '媒体信息保存失败，本次上传已尝试回收' })
  }

  const alt = (file.filename ?? '').replace(/\.[^.]+$/, '').replace(/[[\]]/g, '') || 'image'
  const markdown =
    saved.kind === 'image'
      ? `![${alt}](${saved.url})`
      : saved.kind === 'video'
        ? `<video src="${saved.url}" controls preload="metadata" playsinline></video>`
        : `<audio src="${saved.url}" controls preload="none"></audio>`
  return { id: mediaId, kind: saved.kind, storage: saved.storage, url: saved.url, publicUrl: publicMediaUrl(saved.url), variants: saved.variants, markdown }
})
