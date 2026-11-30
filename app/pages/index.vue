<script setup lang="ts">
const { author } = useAppConfig()
const { siteName } = useRuntimeConfig().public
const [{ data: list, error, refresh }, { data: stats, error: statsError, refresh: refreshStats }] = await Promise.all([
  useFetch('/api/posts', { query: { limit: 6 }, key: 'home-posts' }),
  useFetch('/api/stats', { key: 'stats' }),
])
const posts = computed(() => list.value?.items ?? [])
useSeoMeta({ title: '', ogTitle: siteName, description: author.bio })
</script>

<template>
  <div>
    <HomeHero />
    <HomeNowWall :posts="posts" :stats="stats ?? null" :failed="!!error" :stats-failed="!!statsError" />
    <section class="wrap sec">
      <div class="sec-h reveal">
        <div><span class="tagl">02 / 文字记录</span><br /><h2 class="h2 disp">最近写的<DoodleUnderline variant="b" class="bc draw" /></h2></div>
        <NuxtLink class="btn sm y wob" to="/posts">全部文章 →</NuxtLink>
      </div>
      <PostCollage v-if="posts.length" :posts="posts" />
      <div v-if="error" class="empty" role="status"><p class="hand">文章暂时没加载出来</p><button class="btn sm wob" type="button" @click="() => refresh()">再试一次</button></div>
      <p v-else-if="!posts.length" class="hand empty">这里还空着，第一篇故事正在路上 ✎</p>
    </section>
    <HomeCategories :items="stats?.categories ?? []" :failed="!!statsError" @retry="() => refreshStats()" />
  </div>
</template>

<style scoped>
.empty { color: var(--mute); font-size: 26px; }.empty p { margin: 0 0 16px; }
</style>
