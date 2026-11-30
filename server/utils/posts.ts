import { randomBytes } from 'node:crypto'
import { z } from 'zod'
import type { Post } from '../database/schema'

export const PostInput = z.object({
  title: z.string().trim().min(1, '标题不能为空').max(200),
  slug: z
    .string()
    .trim()
    .max(120)
    .regex(/^$|^[a-z0-9]+(?:-[a-z0-9]+)*$/, '链接名只能用小写字母、数字和连字符')
    .default(''),
  summary: z.string().trim().max(500).default(''),
  category: z.string().trim().min(1).max(20).default('随笔'),
  tags: z.array(z.string().trim().min(1).max(20)).max(10).default([]),
  coverUrl: z.string().trim().max(500).nullable().default(null),
  mdSource: z.string().max(500_000).default(''),
  status: z.enum(['draft', 'published']).default('draft'),
})
export type PostInputT = z.infer<typeof PostInput>

function makeSlug() {
  const d = new Date()
  const ymd = `${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, '0')}${String(d.getDate()).padStart(2, '0')}`
  return `${ymd}-${randomBytes(3).toString('hex')}`
}

/** Render Markdown and derive everything stored alongside the source. */
export async function buildPostValues(input: PostInputT, existing?: Pick<Post, 'slug' | 'publishedAt'>) {
  const { mediaBaseUrl: base, ossMediaBaseUrl: ossBase } = useRuntimeConfig().public
  const mdSource = normalizeMediaMarkdown(input.mdSource, base, ossBase)
  const rendered = await renderMarkdown(mdSource)
  const publishedAt =
    input.status === 'published' ? (existing?.publishedAt ?? new Date()) : (existing?.publishedAt ?? null)
  return {
    title: input.title,
    slug: input.slug || existing?.slug || makeSlug(),
    summary: input.summary || rendered.autoSummary,
    category: input.category,
    tags: [...new Set(input.tags)],
    coverUrl: input.coverUrl ? relativeMediaUrl(input.coverUrl, base, ossBase) : null,
    mdSource,
    html: rendered.html,
    toc: rendered.toc,
    readingMinutes: rendered.readingMinutes,
    status: input.status,
    publishedAt,
    updatedAt: new Date(),
  }
}

/** Turn a unique-violation on slug into a readable 409. */
export function rethrowSlugConflict(err: unknown): never {
  const code = (err as { code?: string; cause?: { code?: string } })?.code ?? (err as { cause?: { code?: string } })?.cause?.code
  if (code === '23505') throw createError({ statusCode: 409, statusMessage: '这个链接名已经被别的文章用了' })
  throw err
}

export const publicPostColumns = {
  id: true,
  slug: true,
  title: true,
  summary: true,
  category: true,
  tags: true,
  coverUrl: true,
  readingMinutes: true,
  publishedAt: true,
  likeCount: true,
} as const
