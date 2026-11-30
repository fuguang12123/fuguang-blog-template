<script setup lang="ts">
const { ticker } = useAppConfig()
const { data: latest } = await useFetch('/api/posts', { query: { limit: 2 }, key: 'ticker-latest' })
const items = computed(() => [...ticker, ...(latest.value?.items ?? []).map((p) => `新文章：${p.title}`)])
</script>

<template>
  <div id="top" class="site">
    <a class="skip" href="#main">跳到正文</a>
    <SiteTicker :items="items" />
    <SiteHeader />
    <main id="main">
      <SiteMarginNotes />
      <slot />
    </main>
    <SiteFooter />
    <ClickSpark />
  </div>
</template>

<style scoped>
.site { position: relative; min-height: 100vh; overflow-x: clip; }
#main { position: relative; }
.skip { position: absolute; left: 12px; top: -60px; z-index: 50; padding: 10px 14px; background: var(--ay); color: var(--onA); border: 3px solid var(--line); font-weight: 800; }
.skip:focus { top: 12px; }
</style>
