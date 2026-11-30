<script setup lang="ts">
const { clear } = useUserSession()
const { applicationBoard } = useRuntimeConfig().public
async function logout() {
  await $fetch('/api/auth/logout', { method: 'POST' })
  await clear()
  await navigateTo('/admin/login')
}
</script>

<template>
  <div class="admin">
    <header class="wrap bar">
      <NuxtLink to="/admin" class="logo disp wob">{{ useRuntimeConfig().public.siteName }} <small class="kl">后台</small></NuxtLink>
      <nav class="links">
        <NuxtLink to="/admin" class="pill wob" exact-active-class="on">文章</NuxtLink>
        <NuxtLink to="/admin/edit/new" class="pill wob2" active-class="on">写新文章</NuxtLink>
        <NuxtLink v-if="applicationBoard" to="/admin/applications" class="pill wob" active-class="on">投递</NuxtLink>
        <a href="/" target="_blank" class="pill wob">看看站点 ↗</a>
        <button type="button" class="pill wob2" @click="logout">退出</button>
        <ThemeToggle />
      </nav>
    </header>
    <main class="wrap">
      <slot />
    </main>
  </div>
</template>

<style scoped>
.admin { min-height: 100vh; padding-bottom: 60px; }
.bar { display: flex; align-items: center; justify-content: space-between; gap: 16px; padding: 20px 0; flex-wrap: wrap; }
.logo { display: inline-block; padding: 6px 12px; background: var(--inv); color: var(--invTx); font-size: 20px; transform: rotate(-2deg); }
.logo small { font-size: 15px; }
.links { display: flex; gap: 10px; flex-wrap: wrap; align-items: center; }
.pill.on { background: var(--ay); color: var(--onA); }
</style>
