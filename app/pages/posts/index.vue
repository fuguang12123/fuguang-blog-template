<script setup lang="ts">
const route = useRoute()
const PAGE = 12
const category = computed(() => (typeof route.query.category === 'string' ? route.query.category : undefined))
const tag = computed(() => (typeof route.query.tag === 'string' ? route.query.tag : undefined))
const keyword = computed(() => (typeof route.query.q === 'string' ? route.query.q.trim() : ''))
const searchText = ref(keyword.value)
watch(keyword, (value) => { searchText.value = value })
const page = computed(() => Math.min(1000, Math.max(1, Math.floor(Number(route.query.page) || 1))))

const { data: stats } = await useFetch('/api/stats', { key: 'stats' })
const { data: topics, error: topicsError, status: topicsStatus, refresh: refreshTopics } = await useFetch('/api/tags', { query: { category, limit: 12 }, key: 'post-tags' })
const { data, error, status, refresh } = await useFetch('/api/posts', {
  query: { q: keyword, category, tag, page, limit: PAGE },
  key: 'post-list',
})
// Query navigation may scroll before async results replace the previous page.
watch([page, status], async () => {
  if (!import.meta.client || status.value !== 'success' || route.hash !== '#post-results') return
  await nextTick()
  if (status.value === 'success' && route.hash === '#post-results') {
    document.getElementById('post-results')?.scrollIntoView({ block: 'start', behavior: 'instant' })
  }
}, { flush: 'post' })

const items = computed(() => data.value?.items ?? [])
const pages = computed(() => Math.max(1, Math.ceil((data.value?.total ?? 0) / PAGE)))
// Group by year so long lists get a hand-written year marker.
const groups = computed(() => {
  const out: { year: string; posts: typeof items.value }[] = []
  for (const p of items.value) {
    const y = yearOf(p.publishedAt)
    if (out.at(-1)?.year !== y) out.push({ year: y, posts: [] })
    out.at(-1)!.posts.push(p)
  }
  return out
})
const chips = computed(() => {
  const counts = new Map(stats.value?.categories.map((c) => [c.category, c.n]) ?? [])
  const available = [...new Set<string>([...CATEGORIES, ...counts.keys(), ...(category.value ? [category.value] : [])])]
    .map((value) => ({ category: value as string | undefined, n: counts.get(value) ?? 0 }))
    .filter((item) => item.n > 0 || item.category === category.value)
  return [{ category: undefined as string | undefined, n: stats.value?.posts ?? 0 }, ...available]
})
const topicPreview = computed(() => {
  if (tag.value) return `当前 #${tag.value}`
  if (topicsError.value) return '标签暂时没加载出来'
  if (topicsStatus.value === 'pending') return '正在整理…'
  return topics.value?.items.slice(0, 3).map((item) => `#${item.tag}`).join(' · ') || '暂无标签'
})

const heading = computed(() => (keyword.value ? '翻找文章' : tag.value ? `#${tag.value}` : category.value ?? '文章'))
const categoryLink = (value?: string) => ({ path: '/posts', query: { ...route.query, category: value, page: undefined } })
const clearTagLink = computed(() => ({ path: '/posts', query: { ...route.query, tag: undefined, page: undefined } }))
const clearSearchLink = computed(() => ({ path: '/posts', query: { ...route.query, q: undefined, page: undefined } }))
function search() {
  return navigateTo({ path: '/posts', query: { ...route.query, q: searchText.value.trim() || undefined, page: undefined } })
}
useSeoMeta({ title: () => keyword.value ? `搜索：${keyword.value}` : heading.value, description: () => `${heading.value} · 文章列表` })
</script>

<template>
  <section class="wrap sec archive-page">
    <PageMasthead :eyebrow="`文字记录 / ${data?.total ?? 0} 篇`" :title="heading" note="写过的，都留在这里。" description="技术里的追问，生活里的小事。随手翻翻，也许刚好遇见你想读的。" />
    <div class="discovery-desk">
      <div class="search-tools" data-enter="0.12">
        <form class="post-search" role="search" aria-label="搜索博客文章" @submit.prevent="search">
          <label class="sr-only" for="post-search">搜索文章</label>
          <div class="search-field"><svg width="20" height="20" viewBox="0 0 24 24" class="ic" aria-hidden="true"><circle cx="10.5" cy="10.5" r="6.5" /><path d="m16 16 4 4" /></svg><input id="post-search" v-model="searchText" type="search" name="q" maxlength="80" aria-describedby="search-hint" placeholder="搜搜标题、正文或标签…" /></div>
          <button class="btn y wob" type="submit">找一找 →</button>
        </form>
        <p id="search-hint" class="sr-only">回车搜索 · 分类和标签可以一起选</p>
        <nav class="filters" aria-label="按分类筛选">
          <NuxtLink
            v-for="(c, i) in chips"
            :key="c.category ?? 'all'"
            class="fbtn kl"
            :class="[i % 2 ? 'wob2' : 'wob', { on: c.category === category }]"
            :to="categoryLink(c.category)"
            :aria-current="c.category === category ? 'page' : undefined"
          >
            {{ c.category ?? '全部' }} <small>{{ c.n }}</small>
          </NuxtLink>
        </nav>
      </div>
      <details class="topics-panel" data-enter="0.2">
        <summary class="topics-summary"><span class="kl">按标签翻翻</span><span class="topics-preview">{{ topicPreview }}</span><span class="topics-toggle" aria-hidden="true">+</span></summary>
        <div class="topics-body">
          <div v-if="topicsError" class="meta" role="status">标签暂时没加载出来 <button class="retry-tags" type="button" @click="() => refreshTopics()">重试</button></div>
          <p v-else-if="topicsStatus === 'pending'" class="meta" role="status">正在整理标签…</p>
          <TagCloud v-else-if="topics?.items.length" :items="topics.items" :selected="tag" :category="category" :keyword="keyword" compact />
          <p v-else class="meta">{{ category ? '这个分类还没有标签' : '还没有标签，先随便翻翻文章吧' }}</p>
          <NuxtLink class="all-topics" to="/tags">去标签簿看看 ↗</NuxtLink>
        </div>
      </details>
    </div>
    <div v-if="keyword || tag || category" class="selected-topic" role="status">
      <span>正在看</span><b v-if="keyword">“{{ keyword }}”</b><b v-if="tag">#{{ tag }}</b><span v-if="category"> · {{ category }}</span>
      <div class="clear-actions"><NuxtLink v-if="keyword" class="clear-topic" :to="clearSearchLink">清除关键词 ×</NuxtLink><NuxtLink v-if="tag" class="clear-topic" :to="clearTagLink" aria-label="清除标签筛选">清除标签 ×</NuxtLink><NuxtLink class="clear-topic" to="/posts">重置全部 ↺</NuxtLink></div>
    </div>

    <div id="post-results" class="post-results" :aria-busy="status === 'pending'">
      <p v-if="status === 'pending'" class="meta" role="status">正在翻文章…</p>
      <div v-if="error" class="empty" role="status"><p class="hand">文章暂时没加载出来</p><button class="btn sm wob" type="button" @click="() => refresh()">再试一次</button></div>
      <template v-else-if="status !== 'pending'">
        <p v-if="keyword || tag || category" class="result-count meta">{{ data?.total ?? 0 }} 篇文章 · {{ category ? `${category}分类内` : '全部分类' }}</p>
        <div v-for="(g, i) in groups" :key="g.year" class="year-group"><div class="year-line"><h2 class="year hand">{{ g.year }}<DoodleSquiggle class="bc draw" /></h2><span class="year-rule" aria-hidden="true" /><span class="meta year-caption">把日子，拼成一页</span></div><PostCollage :posts="g.posts" :highlight-first="i === 0" /></div>
        <p v-if="!items.length" class="empty hand">{{ keyword ? '没找到相关文章，换个词或放宽筛选试试 ✎' : tag ? '还没有符合这个标签和分类的文章 ✎' : '这个分类还没有文章 ✎' }}</p>
      </template>
    </div>

    <nav v-if="!error && status !== 'pending' && pages > 1" class="pager" aria-label="翻页">
      <NuxtLink v-if="page > 1" class="btn sm wob" :to="{ query: { ...route.query, page: page - 1 }, hash: '#post-results' }">← 较新</NuxtLink>
      <span class="mono">{{ page }} / {{ pages }}</span>
      <NuxtLink v-if="page < pages" class="btn sm y wob2" :to="{ query: { ...route.query, page: page + 1 }, hash: '#post-results' }">更早 →</NuxtLink>
    </nav>
  </section>
</template>

<style scoped>
.archive-page { padding-top: 32px; }
.archive-page :deep(.page-masthead) { padding-bottom: 24px; margin-bottom: 24px; }
.discovery-desk { display: grid; grid-template-columns: minmax(0, 1.65fr) minmax(280px, 1fr); align-items: start; gap: 24px; margin-bottom: 24px; }.search-tools { min-width: 0; }
.post-search { display: flex; align-items: stretch; gap: 14px; }
.search-field { display: flex; align-items: center; gap: 14px; flex: 1; min-width: 0; padding: 0 18px; border: 3px solid var(--line); border-radius: var(--r-sm); background: var(--card); box-shadow: 4px 4px 0 var(--shd); transition: border-color .2s, box-shadow .2s var(--ease-ui), translate .2s var(--ease-ui); }
.search-field:focus-within { border-color: var(--focus); box-shadow: 5px 5px 0 var(--focus); translate: -1px -1px; }.search-field svg { flex: none; color: var(--mute); transition: color .2s, rotate .25s var(--ease-ui); }.search-field:focus-within svg { color: var(--focus); rotate: -12deg; }
.search-field input { width: 100%; min-width: 0; height: 52px; border: 0; outline: none; background: transparent; color: var(--ink); font: inherit; font-size: 15px; scroll-margin-top: 24px; }
.search-field input::placeholder { color: var(--mute); }
.filters { display: flex; gap: 9px; flex-wrap: wrap; margin-top: 14px; }
.fbtn { display: inline-flex; align-items: center; gap: 7px; min-height: 44px; padding: 0 14px; border: 1px solid var(--hairline); background: var(--card); color: var(--ink); font-size: 14px; box-shadow: 2px 2px 0 var(--shd); transition: transform .2s var(--ease-ui), box-shadow .2s var(--ease-ui), border-color .2s; }
.fbtn small { font-family: var(--f-mono); font-size: 12px; opacity: .7; }
@media (hover: hover) and (pointer: fine) {
  .fbtn:hover:not(.on) { transform: translate(-1px, -1px) rotate(-1deg); }
}
.fbtn.on { background: var(--ap); color: var(--onA); border-color: var(--line); transform: translate(2px, 2px); box-shadow: 0 0 0 var(--shd); }
.year-group { margin-bottom: 32px; }
.post-results { scroll-margin-top: 24px; }
.year-line { display: flex; align-items: center; gap: 22px; margin-bottom: 18px; }.year-rule { flex: 1; height: 1px; background: var(--hairline); margin-left: 64px; }.year-caption { font-size: 10px; letter-spacing: .08em; }
.year { position: relative; display: inline-block; flex: none; margin: 0 0 0 6px; font-size: 34px; transform: rotate(-3deg); }
.year .dd { left: 100%; top: 50%; width: 60px; height: 16px; margin-left: 10px; }
.pager { display: flex; align-items: center; justify-content: center; gap: 18px; margin-top: 30px; font-weight: 700; }
.empty { font-size: 28px; margin: 40px 0; }
.topics-panel { min-width: 0; background: var(--card); border: 1px solid var(--hairline); border-radius: var(--r-sm); }
.topics-summary { display: flex; align-items: center; gap: 12px; min-height: 52px; padding: 8px 14px; cursor: pointer; list-style: none; }.topics-summary::-webkit-details-marker { display: none; }.topics-summary .kl { flex: none; font-size: 16px; }.topics-preview { flex: 1; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; font-size: 12px; color: var(--mute); }.topics-toggle { flex: none; color: var(--mute); font-size: 22px; line-height: 1; transition: rotate .2s var(--ease-ui); }.topics-panel[open] .topics-toggle { rotate: 45deg; }
.topics-summary:hover .topics-toggle { color: var(--ink); }.topics-body { padding: 14px; border-top: 1px solid var(--hairline); }.all-topics { display: inline-flex; align-items: center; min-height: 44px; margin-top: 6px; font-size: 12px; text-decoration: underline; text-underline-offset: 4px; }
.selected-topic { display: flex; gap: 8px; flex-wrap: wrap; align-items: center; margin: 0 0 28px; padding: 13px 16px; border: 1px dashed var(--hairline); border-radius: var(--r-sm); background: var(--soft); font-size: 12px; color: var(--mute); overflow-wrap: anywhere; }.selected-topic b { color: var(--ink); }
.clear-actions { display: flex; gap: 8px; flex-wrap: wrap; margin-left: auto; }.clear-topic { padding: 4px 8px; border: 1px solid var(--hairline); border-radius: var(--r-sm); color: var(--ink); }.clear-topic:hover { background: var(--sy); }
.retry-tags { border: 0; background: transparent; color: var(--ink); text-decoration: underline; cursor: pointer; }.result-count { margin: 0 0 16px; }
@media (max-width: 1100px) { .discovery-desk { grid-template-columns: minmax(0, 1fr); gap: 12px; } }
@media (max-width: 640px) { .archive-page { padding-top: 26px; }.discovery-desk { gap: 10px; margin-bottom: 22px; }.topics-summary { min-height: 48px; padding-inline: 12px; }.topics-summary .kl { font-size: 15px; }.selected-topic { line-height: 1.8; }.post-search { gap: 10px; }.search-field { padding: 0 10px; gap: 8px; }.search-field input { font-size: 16px; height: 46px; }.filters { flex-wrap: nowrap; overflow-x: auto; padding: 3px 3px 7px; margin-top: 10px; overscroll-behavior-x: contain; scrollbar-width: thin; scrollbar-color: var(--hairline) transparent; }.fbtn { flex: none; padding: 0 12px; min-height: 44px; }.year-caption { display: none; }.clear-actions { width: 100%; margin-left: 0; } }
</style>
