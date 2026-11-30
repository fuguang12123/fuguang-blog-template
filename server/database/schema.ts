import { integer, jsonb, pgTable, serial, text, timestamp, index, date, uniqueIndex, check } from 'drizzle-orm/pg-core'
import { sql } from 'drizzle-orm'

export type TocItem = { level: 2 | 3; id: string; title: string }
export type MediaVariant = { width: number; url: string }

export const posts = pgTable(
  'posts',
  {
    id: serial('id').primaryKey(),
    slug: text('slug').notNull().unique(),
    title: text('title').notNull(),
    summary: text('summary').notNull().default(''),
    category: text('category').notNull().default('随笔'),
    tags: text('tags').array().notNull().default([]),
    coverUrl: text('cover_url'),
    mdSource: text('md_source').notNull().default(''),
    html: text('html').notNull().default(''),
    toc: jsonb('toc').$type<TocItem[]>().notNull().default([]),
    readingMinutes: integer('reading_minutes').notNull().default(1),
    status: text('status', { enum: ['draft', 'published'] }).notNull().default('draft'),
    publishedAt: timestamp('published_at', { withTimezone: true }),
    likeCount: integer('like_count').notNull().default(0),
    viewCount: integer('view_count').notNull().default(0),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index('posts_status_published_idx').on(t.status, t.publishedAt)],
)

export const media = pgTable('media', {
  id: serial('id').primaryKey(),
  kind: text('kind', { enum: ['image', 'video', 'audio'] }).notNull().default('image'),
  originalName: text('original_name').notNull().default(''),
  path: text('path').notNull(),
  variants: jsonb('variants').$type<MediaVariant[]>().notNull().default([]),
  width: integer('width'),
  height: integer('height'),
  bytes: integer('bytes').notNull().default(0),
  storage: text('storage', { enum: ['local', 'oss'] }).notNull().default('local'),
  objectKeys: jsonb('object_keys').$type<string[]>().notNull().default([]),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
})

export type Post = typeof posts.$inferSelect
export type NewPost = typeof posts.$inferInsert

// Only visitor hashes are stored; the unique constraint makes concurrent likes safe.
export const postLikes = pgTable('post_likes', {
  id: serial('id').primaryKey(),
  postId: integer('post_id').notNull().references(() => posts.id, { onDelete: 'cascade' }),
  visitor: text('visitor').notNull(),
  day: date('day').notNull(),
}, (t) => [uniqueIndex('post_likes_visitor_idx').on(t.postId, t.visitor)])

export const applications = pgTable('applications', {
  id: serial('id').primaryKey(),
  company: text('company').notNull(),
  anonymousName: text('anonymous_name').notNull().default('某公司'),
  role: text('role').notNull(),
  channel: text('channel').notNull().default(''),
  stage: integer('stage').notNull().default(0),
  boardColumn: text('board_column', { enum: ['applied', 'interview', 'waiting', 'offer'] }).notNull().default('applied'),
  result: text('result', { enum: ['active', 'ended', 'withdrawn'] }).notNull().default('active'),
  visibility: text('visibility', { enum: ['anonymous', 'public', 'hidden'] }).notNull().default('anonymous'),
  appliedAt: date('applied_at').notNull(),
  stageHistory: jsonb('stage_history').$type<{ stage: number; at: string }[]>().notNull().default([]),
  notes: text('notes').notNull().default(''),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
}, (t) => [check('applications_stage_range', sql`${t.stage} between 0 and 5`), index('applications_visibility_result_idx').on(t.visibility, t.result)])

export const applicationEvents = pgTable('application_events', {
  id: serial('id').primaryKey(),
  applicationId: integer('application_id').notNull().references(() => applications.id, { onDelete: 'cascade' }),
  kind: text('kind', { enum: ['assessment', 'interview', 'other'] }).notNull().default('interview'),
  title: text('title').notNull().default(''),
  startsAt: timestamp('starts_at', { withTimezone: true }).notNull(),
  status: text('status', { enum: ['scheduled', 'done', 'cancelled'] }).notNull().default('scheduled'),
  notes: text('notes').notNull().default(''),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
}, (t) => [index('application_events_time_idx').on(t.status, t.startsAt)])

// Public application fields remain aliases. This table is never joined by public queries.
export const applicationPrivateDetails = pgTable('application_private_details', {
  applicationId: integer('application_id').primaryKey().references(() => applications.id, { onDelete: 'cascade' }),
  encrypted: text('encrypted').notNull(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
})
