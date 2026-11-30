<script setup lang="ts">
const route = useRoute()
const slug = computed(() => String(route.params.slug))
const { data: post, error } = await useFetch(() => `/api/posts/${encodeURIComponent(slug.value)}`, { key: `post-${slug.value}` })
if (error.value || !post.value) {
  throw createError({ statusCode: error.value?.statusCode ?? 404, statusMessage: '没有找到这篇文章', fatal: true })
}

const { siteUrl } = useRuntimeConfig().public
useSeoMeta({
  title: () => post.value?.title ?? '',
  description: () => post.value?.summary ?? '',
  ogType: 'article',
  ogTitle: () => post.value?.title ?? '',
  ogDescription: () => post.value?.summary ?? '',
  ogImage: () => (post.value?.coverUrl ? new URL(post.value.coverUrl, siteUrl).href : undefined),
  articlePublishedTime: () => (post.value?.publishedAt ? new Date(post.value.publishedAt).toISOString() : undefined),
})

// Highlight the TOC entry for the section being read.
const activeId = ref('')
let observer: IntersectionObserver | undefined
onMounted(() => {
  const heads = document.querySelectorAll<HTMLElement>('.md h2[id], .md h3[id]')
  observer = new IntersectionObserver(
    (entries) => {
      for (const e of entries) if (e.isIntersecting) activeId.value = e.target.id
    },
    { rootMargin: '0px 0px -70% 0px' },
  )
  heads.forEach((h) => observer!.observe(h))
})
onBeforeUnmount(() => observer?.disconnect())
</script>

<template>
  <section v-if="post" class="wrap sec reading-page">
    <ReadingProgress />
    <nav class="reading-trail" aria-label="文章导航"><NuxtLink to="/posts">← 回到文章</NuxtLink><span aria-hidden="true">/</span><NuxtLink :to="{ path: '/posts', query: { category: post.category } }">{{ post.category }}</NuxtLink></nav>
    <div class="read" :class="{ 'no-toc': !post.toc.length }">
      <article class="paper bx w">
        <header class="reading-header" data-enter="0">
        <div class="tags top-tags">
          <NuxtLink class="tag wob" :to="{ path: '/posts', query: { category: post.category } }">#{{ post.category }}</NuxtLink>
          <NuxtLink v-for="(t, i) in post.tags" :key="t" class="tag" :class="i % 2 ? 'wob' : 'wob2'" :to="{ path: '/posts', query: { tag: t } }">#{{ t }}</NuxtLink>
        </div>
        <h1 class="atitle disp">{{ post.title }}</h1>
        <div class="meta">
          <time :datetime="post.publishedAt ? new Date(post.publishedAt).toISOString() : undefined">{{ fmtDate(post.publishedAt) }}</time>
          · {{ post.readingMinutes }} 分钟 · {{ post.viewCount }} 次阅读
        </div>
        </header>
        <PostCover class="reading-cover" :src="post.coverUrl" :word="post.tags[0] ?? post.category" :alt="post.title" />

        <details v-if="post.toc.length" class="mobile-toc">
          <summary><span class="kl">这篇怎么读</span><span class="meta">{{ post.toc.length }} 个章节</span><span class="toc-toggle" aria-hidden="true">+</span></summary>
          <nav aria-label="文章章节"><a v-for="t in post.toc" :key="t.id" :href="`#${t.id}`" :class="[`l${t.level}`, { on: activeId === t.id }]" :aria-current="activeId === t.id ? 'location' : undefined">{{ t.title }}</a></nav>
        </details>

        <ProseContent class="body" data-reading-body :html="post.html" />

        <LikeButton :key="post.slug" :slug="post.slug" :initial="post.likeCount" />

        <nav class="pn" aria-label="上一篇 / 下一篇">
          <NuxtLink v-if="post.prev" class="pn-a wob" :to="`/posts/${post.prev.slug}`"><small>← 上一篇</small>{{ post.prev.title }}</NuxtLink>
          <span v-else />
          <NuxtLink v-if="post.next" class="pn-a r wob2" :to="`/posts/${post.next.slug}`"><small>下一篇 →</small>{{ post.next.title }}</NuxtLink>
        </nav>
      </article>

      <aside v-if="post.toc.length" class="toc bx sy" aria-label="目录">
        <span class="toc-label mono">阅读导航</span><h2 class="kl toc-h">这篇怎么读 ✎</h2>
        <a v-for="t in post.toc" :key="t.id" :href="`#${t.id}`" :class="[`l${t.level}`, { on: activeId === t.id }]" :aria-current="activeId === t.id ? 'location' : undefined">{{ t.title }}</a>
      </aside>
    </div>
  </section>
</template>

<style scoped>
.reading-page { padding-top: 28px; }
.reading-trail { display: flex; align-items: center; gap: 16px; margin-bottom: 22px; color: var(--mute); font-size: 12px; }
.reading-trail a { display: inline-flex; align-items: center; min-height: 44px; }.reading-trail a:hover { color: var(--ink); text-decoration: underline; text-underline-offset: 5px; }
.read { display: grid; grid-template-columns: minmax(0, 1fr) 205px; gap: 35px; align-items: start; }
.read.no-toc { grid-template-columns: minmax(0, 1fr); max-width: 900px; margin: 0 auto; }
.paper { padding: 39px; min-width: 0; }
.top-tags { margin-top: 0; gap: 8px; }
.top-tags .tag { font-size: 12px; min-height: 32px; height: auto; padding: 5px 10px; }
.top-tags .tag:hover { background: var(--ay); color: var(--onA); }
.atitle { max-width: 21em; margin: 24px 0 18px; font-size: clamp(32px, 3.6vw, 46px); line-height: 1.3; letter-spacing: -.025em; text-wrap: balance; overflow-wrap: anywhere; }
.reading-header .meta { line-height: 1.8; }.reading-cover { margin-top: 30px; }.reading-cover:not(.img) { height: 180px; }
.body { margin-top: 36px; }
.toc { position: sticky; top: 32px; padding: 20px; background: var(--card); transform: rotate(1deg); max-height: calc(100vh - 64px); overflow: auto; }
.toc-label { color: var(--mute); font-size: 10px; letter-spacing: .1em; }.toc-h { font-size: 22px; line-height: 1.4; margin: 12px 0 14px; }
.toc a { display: block; padding: 12px 6px; min-height: 44px; font-weight: 500; font-size: 13px; line-height: 1.6; border-bottom: 1px dashed var(--hairline); border-left: 2px solid transparent; transition: transform .2s var(--ease-ui), border-color .2s, color .2s; overflow-wrap: anywhere; }
.toc a.l3 { padding-left: 16px; font-size: 12px; color: var(--mute); }
.toc a:hover, .toc a.on { transform: translateX(4px); }
.toc a.on { color: var(--ink); border-left-color: var(--ap); background: var(--soft); }
.mobile-toc { display: none; }
.pn { display: grid; grid-template-columns: 1fr 1fr; gap: 16px; margin-top: 36px; }
.pn-a { display: block; padding: 14px 16px; border: 3px solid var(--line); background: var(--soft); font-weight: 800; transition: transform .15s, background .2s; }
.pn-a small { display: block; font-family: var(--f-hand); font-size: 20px; }
.pn-a:hover { transform: rotate(-1deg) translateY(-2px); background: var(--sy); color: var(--onS); }
.pn-a.r { text-align: right; }
@media (max-width: 900px) {
  .read { grid-template-columns: minmax(0, 1fr); }
  .toc { display: none; }
  .mobile-toc { display: block; margin-top: 28px; border-block: 1px solid var(--hairline); }
  .mobile-toc summary { display: flex; align-items: center; gap: 12px; min-height: 56px; cursor: pointer; list-style: none; }.mobile-toc summary::-webkit-details-marker { display: none; }.mobile-toc summary .kl { font-size: 19px; }.toc-toggle { margin-left: auto; font-size: 23px; transition: rotate .2s var(--ease-ui); }.mobile-toc[open] .toc-toggle { rotate: 45deg; }
  .mobile-toc nav { padding: 0 0 14px; }.mobile-toc a { display: flex; align-items: center; min-height: 44px; padding: 8px 10px; border-left: 2px solid transparent; font-size: 14px; overflow-wrap: anywhere; }.mobile-toc a.l3 { padding-left: 22px; color: var(--mute); }.mobile-toc a.on { border-left-color: var(--ap); background: var(--soft); }
}
@media (max-width: 640px) {
  .reading-page { padding-top: 16px; }.reading-trail { margin-bottom: 14px; }.paper { padding: 26px 19px; }.atitle { font-size: 30px; line-height: 1.4; }.reading-cover { margin-top: 24px; }.reading-cover:not(.img) { height: 150px; }.top-tags .tag { min-height: 36px; }.body { margin-top: 28px; }
  .pn { grid-template-columns: 1fr; }
}
</style>
