export interface PostSummary {
  slug: string
  title: string
  summary?: string
  category: string
  tags: string[]
  coverUrl: string | null
  publishedAt: string | Date | null
  readingMinutes: number
  likeCount: number
}

export type PostTileShape = 'feature' | 'fold' | 'arch' | 'ticket' | 'note' | 'cut' | 'round'

export interface BlogStats {
  posts: number
  likes: number
  views: number
  categories: { category: string; n: number }[]
}
