<script setup lang="ts">
const route = useRoute()
const page = computed(() => Math.min(1000, Math.max(1, Math.floor(Number(route.query.page) || 1))))
const { data, error, status, refresh } = await useFetch('/api/tags', { query: { page, limit: 50 }, key: 'tag-directory' })
const pages = computed(() => Math.max(1, Math.ceil((data.value?.total ?? 0) / 50)))
const { author } = useAppConfig()
useSeoMeta({ title: '标签簿', description: `顺着关键词，翻翻 ${author.name} 的文章。` })
</script>

<template>
  <section class="wrap sec tags-page">
    <PageMasthead eyebrow="字里行间 / 关键词索引" title="标签簿" note="顺着一个词，翻到下一篇。" />
    <p class="intro">把零散的记录，串成一点线索。<span v-if="data">这里有 <b>{{ data.total }}</b> 个标签。</span></p>
    <div class="tag-paper bx w reveal" :aria-busy="status === 'pending'">
      <span class="tape" aria-hidden="true" />
      <div class="paper-head"><h2 class="kl">从一个词开始</h2><span class="meta">数字是已发布文章的篇数</span></div>
      <div v-if="error" class="empty" role="status"><p class="hand">标签暂时没加载出来</p><button class="btn sm wob" type="button" @click="() => refresh()">再试一次</button></div>
      <p v-else-if="status === 'pending'" class="muted" role="status">正在翻标签簿…</p>
      <TagCloud v-else-if="data?.items.length" :items="data.items" />
      <div v-else-if="data?.total" class="empty"><p class="hand">这一页已经翻到底啦 ✎</p><NuxtLink class="btn sm wob" to="/tags">回到第一页 →</NuxtLink></div>
      <div v-else class="empty"><p class="hand">第一个关键词，等你写下 ✎</p><NuxtLink class="btn sm wob" to="/posts">先看看文章 →</NuxtLink></div>
      <nav v-if="!error && status !== 'pending' && pages > 1" class="pager" aria-label="标签翻页">
        <NuxtLink v-if="page > 1" class="btn sm wob" :to="{ path: '/tags', query: { page: page - 1 } }">← 上一页</NuxtLink>
        <span class="mono">{{ page }} / {{ pages }}</span>
        <NuxtLink v-if="page < pages" class="btn sm y wob2" :to="{ path: '/tags', query: { page: page + 1 } }">下一页 →</NuxtLink>
      </nav>
    </div>
    <NuxtLink class="back-link" to="/posts">全部文章 ↗</NuxtLink>
  </section>
</template>

<style scoped>
.tags-page { max-width: 1100px; }
.intro { margin: 0 0 37px; color: var(--mute); font-size: 14px; }.intro b { color: var(--ink); }
.tag-paper { position: relative; padding: 34px 36px 40px; min-height: 240px; }.tape { top: -13px; left: 40px; rotate: -7deg; }
.paper-head { display: flex; align-items: baseline; justify-content: space-between; gap: 12px; flex-wrap: wrap; padding-bottom: 20px; margin-bottom: 24px; border-bottom: 1px dashed var(--hairline); }.paper-head h2 { margin: 0; font-size: 22px; }
.empty .hand { font-size: 27px; }.pager { display: flex; align-items: center; justify-content: center; gap: 16px; margin-top: 34px; font-size: 12px; }.back-link { display: inline-block; margin-top: 28px; font-size: 13px; border-bottom: 1px solid var(--hairline); }.back-link:hover { border-color: var(--ink); }
@media (max-width: 640px) { .tag-paper { padding: 25px 19px 28px; }.intro { line-height: 1.9; } }
</style>
