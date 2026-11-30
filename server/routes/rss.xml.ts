import { desc, eq } from 'drizzle-orm'

const esc = (s: string) => s.replace(/[<>&'"]/g, (c) => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;', "'": '&apos;', '"': '&quot;' })[c]!)

export default defineEventHandler(async (event) => {
  const { siteName, siteUrl } = useRuntimeConfig().public
  const base = siteUrl.replace(/\/$/, '')
  const rows = await useDb().query.posts.findMany({
    columns: { slug: true, title: true, summary: true, category: true, publishedAt: true, html: true },
    where: eq(schema.posts.status, 'published'),
    orderBy: desc(schema.posts.publishedAt),
    limit: 30,
  })
  const items = rows
    .map(
      (p) => `    <item>
      <title>${esc(p.title)}</title>
      <link>${base}/posts/${encodeURIComponent(p.slug)}</link>
      <guid isPermaLink="true">${base}/posts/${encodeURIComponent(p.slug)}</guid>
      <category>${esc(p.category)}</category>
      <pubDate>${(p.publishedAt ?? new Date()).toUTCString()}</pubDate>
      <description>${esc(p.summary)}</description>
      <content:encoded><![CDATA[${p.html.replaceAll(']]>', ']]]]><![CDATA[>').replace(/(src|href)="\//g, `$1="${base}/`)}]]></content:encoded>
    </item>`,
    )
    .join('\n')

  setResponseHeader(event, 'content-type', 'application/rss+xml; charset=utf-8')
  setResponseHeader(event, 'cache-control', 'public, max-age=600')
  return `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:content="http://purl.org/rss/1.0/modules/content/" xmlns:atom="http://www.w3.org/2005/Atom">
  <channel>
    <title>${esc(siteName)}</title>
    <link>${base}/</link>
    <atom:link href="${base}/rss.xml" rel="self" type="application/rss+xml"/>
    <description>写代码，也写生活</description>
    <language>zh-CN</language>
${items}
  </channel>
</rss>
`
})
