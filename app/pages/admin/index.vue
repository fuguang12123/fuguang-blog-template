<script setup lang="ts">
definePageMeta({ layout: 'admin', middleware: 'admin' })
useSeoMeta({ title: '文章管理' })

const { data: posts, refresh } = await useFetch('/api/admin/posts', { key: 'admin-posts' })
const filter = ref<'all' | 'published' | 'draft'>('all')
const rerendering = ref(false)
const maintenance = ref('')
async function rerenderAll() {
  if (rerendering.value) return
  rerendering.value = true
  maintenance.value = '正在逐篇重新渲染，文章仍可正常阅读…'
  try {
    const result = await $fetch('/api/admin/rerender', { method: 'POST' })
    maintenance.value = `已更新 ${result.rendered} 篇${result.skipped ? `，${result.skipped} 篇有新编辑，已跳过` : ''}${result.failed.length ? `；${result.failed.length} 篇失败，请重新保存这些文章：${result.failed.join('、')}` : '，好了！'}`
  } catch { maintenance.value = '这次没完成，稍后再试一次吧' }
  finally { rerendering.value = false }
}
const shown = computed(() => (posts.value ?? []).filter((p) => filter.value === 'all' || p.status === filter.value))
const counts = computed(() => ({
  all: posts.value?.length ?? 0,
  published: posts.value?.filter((p) => p.status === 'published').length ?? 0,
  draft: posts.value?.filter((p) => p.status === 'draft').length ?? 0,
}))

async function remove(id: number, title: string) {
  if (!window.confirm(`删除「${title}」？删除后不能恢复。`)) return
  await $fetch(`/api/admin/posts/${id}`, { method: 'DELETE' })
  await refresh()
}
</script>

<template>
  <section class="sec">
    <div class="head">
      <h1 class="h2 disp">文章<DoodleUnderline class="ac draw" /></h1>
      <div class="filters">
        <button v-for="f in (['all', 'published', 'draft'] as const)" :key="f" type="button" class="pill wob" :class="{ on: filter === f }" @click="filter = f">
          {{ { all: '全部', published: '已发布', draft: '草稿' }[f] }} · {{ counts[f] }}
        </button>
      </div>
      <div class="acts"><button class="btn sm wob" type="button" :disabled="rerendering" :aria-busy="rerendering" @click="rerenderAll">{{ rerendering ? '渲染中…' : '全部重新渲染' }}</button><NuxtLink to="/admin/edit/new" class="btn y wob2">✎ 写新文章</NuxtLink></div>
    </div>
    <p v-if="maintenance" class="maintenance" role="status">{{ maintenance }}</p>

    <div class="list">
      <div v-for="p in shown" :key="p.id" class="row bx w">
        <span class="st" :class="p.status">{{ p.status === 'published' ? '已发布' : '草稿' }}</span>
        <div class="main">
          <NuxtLink :to="`/admin/edit/${p.id}`" class="t kl">{{ p.title }}</NuxtLink>
          <div class="meta">
            #{{ p.category }} · 更新于 {{ fmtDate(p.updatedAt) }}
            <template v-if="p.status === 'published'"> · {{ p.viewCount }} 阅读 · {{ p.likeCount }} 赞</template>
          </div>
        </div>
        <div class="acts">
          <NuxtLink :to="`/admin/edit/${p.id}`" class="btn sm wob">编辑</NuxtLink>
          <a v-if="p.status === 'published'" :href="`/posts/${p.slug}`" target="_blank" class="btn sm wob2">查看 ↗</a>
          <button type="button" class="btn sm p wob" @click="remove(p.id, p.title)">删除</button>
        </div>
      </div>
      <p v-if="!shown.length" class="hand empty">这里还什么都没有 ✎</p>
    </div>
  </section>
</template>

<style scoped>
.head { display: flex; align-items: flex-end; justify-content: space-between; gap: 16px; flex-wrap: wrap; margin-bottom: 30px; }
.filters { display: flex; gap: 8px; flex-wrap: wrap; }
.pill.on { background: var(--ay); color: var(--onA); }
.list { display: grid; gap: 14px; }
.row { display: grid; grid-template-columns: 76px minmax(0, 1fr) auto; gap: 16px; align-items: center; padding: 14px 16px; box-shadow: 4px 4px 0 var(--shd); }
.st { display: inline-flex; justify-content: center; padding: 4px 8px; border: 2px solid var(--line); font-weight: 800; font-size: 13px; }
.st.published { background: var(--ag); color: var(--onA); }
.st.draft { background: var(--soft); }
.t { font-size: 21px; }
.t:hover { text-decoration: underline wavy; text-underline-offset: 4px; }
.acts { display: flex; gap: 8px; flex-wrap: wrap; justify-content: flex-end; }
.empty { font-size: 26px; }
.maintenance { margin: -10px 0 24px; color: var(--mute); }
@media (max-width: 720px) { .row { grid-template-columns: minmax(0, 1fr); } .acts { justify-content: flex-start; } .st { justify-self: start; } }
</style>
