<script setup lang="ts">
const { stage } = useAppConfig()
const { applicationBoard, siteName } = useRuntimeConfig().public
const nav = [
  { to: '/', label: '首页' },
  { to: '/posts', label: '文章' },
  { to: applicationBoard ? '/stage' : { path: '/posts', query: { category: stage.category } }, label: applicationBoard ? stage.title : stage.category },
  { to: '/tags', label: '标签' },
]
const route = useRoute()
// Router-link-active would light up "文章" on the category page too; decide explicitly.
function active(i: number) {
  if (i === 0) return route.path === '/'
  if (i === 3) return route.path === '/tags'
  if (applicationBoard) return i === 2 ? route.path === '/stage' : route.path.startsWith('/posts')
  if (!route.path.startsWith('/posts')) return false
  const onStage = route.query.category === stage.category
  return i === 2 ? onStage : !onStage
}
</script>

<template>
  <header class="wrap nav">
    <NuxtLink class="logo disp wob" to="/">{{ siteName }}</NuxtLink>
    <nav class="links" aria-label="主导航">
      <NuxtLink
        v-for="(n, i) in nav"
        :key="i"
        :to="n.to"
        class="pill nav-link"
        :class="[i % 2 ? 'wob2' : 'wob', { on: active(i) }]"
        :aria-current="active(i) ? 'page' : undefined"
        active-class=""
        exact-active-class=""
      >
        {{ n.label }}
      </NuxtLink>
      <NuxtLink class="pill search-link wob" to="/posts#post-search" aria-label="搜索文章" active-class="" exact-active-class="">
        <svg width="16" height="16" viewBox="0 0 24 24" class="ic" aria-hidden="true"><circle cx="10.5" cy="10.5" r="6.5" /><path d="m16 16 4 4" /></svg><span class="search-label">搜索</span>
      </NuxtLink>
      <a class="pill wob2" href="/rss.xml" aria-label="RSS 订阅">
        <svg width="16" height="16" viewBox="0 0 24 24" class="ic" aria-hidden="true"><path d="M5 5a14 14 0 0 1 14 14M5 11a8 8 0 0 1 8 8" /><circle class="icf" cx="6" cy="18" r="1.8" /></svg>
      </a>
      <ThemeToggle />
    </nav>
  </header>
</template>

<style scoped>
.nav { display: flex; align-items: center; justify-content: space-between; gap: 16px; padding: 29px 0 25px; flex-wrap: wrap; border-bottom: 1px solid var(--hairline); }
.logo { display: inline-block; padding: 8px 14px; background: var(--inv); color: var(--invTx); font-size: 24px; transform: rotate(-3deg); transition: transform .2s; }
@media (hover: hover) and (pointer: fine) {
  .logo:hover { transform: rotate(0deg) scale(1.02); }
}
.links { display: flex; gap: 10px; flex-wrap: wrap; align-items: center; }
.nav-link { position: relative; border-color: transparent; background: transparent; box-shadow: none; font-size: 14px; padding-inline: 14px; }
.nav-link::after { content: ''; position: absolute; left: 14px; right: 14px; bottom: 5px; height: 2px; background: var(--ap); scale: 0 1; transform-origin: left; transition: scale .22s var(--ease-ui); }
.nav-link:focus-visible::after { scale: 1 1; }
@media (hover: hover) and (pointer: fine) {
  .nav-link.pill:hover { background: transparent; color: var(--ink); box-shadow: none; transform: translateY(-2px); }
  .nav-link:hover::after { scale: 1 1; }
}
.nav-link.on { background: var(--ay); color: var(--onA); border-color: var(--line); box-shadow: 3px 3px 0 var(--shd); rotate: -2deg; }
.nav-link.on::after { display: none; }
.search-link { gap: 7px; }
@media (max-width: 640px) { .nav { padding: 22px 0 20px; }.links { gap: 7px; }.pill { min-height: 44px; } }
@media (max-width: 520px) {
  .nav { gap: 12px; padding: 16px 0; }
  .links { gap: 6px; }
  .pill { padding: 0 9px; min-height: 44px; min-width: 44px; justify-content: center; }
  .nav-link { font-size: 13px; padding-inline: 7px; }
  .search-label { display: none; }
  .links { width: 100%; }
  .links :deep(.tt) { position: absolute; top: 21px; right: 0; }
}
</style>
