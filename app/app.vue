<script setup lang="ts">
const { siteName } = useRuntimeConfig().public
useHead({
  titleTemplate: (t) => (t ? `${t} · ${siteName}` : `${siteName} · 写代码，也写生活`),
})
</script>

<template>
  <NuxtRouteAnnouncer />
  <NuxtLayout>
    <NuxtPage />
  </NuxtLayout>
</template>
