<script setup lang="ts">
import type { NuxtError } from '#app'

const props = defineProps<{ error: NuxtError }>()
const is404 = computed(() => props.error.statusCode === 404)
useSeoMeta({ title: () => (is404.value ? '走丢了' : '出错了') })
</script>

<template>
  <NuxtLayout>
    <section class="wrap err">
      <div class="code disp">{{ error.statusCode }}<DoodleCircle class="ac draw" /></div>
      <h1 class="kl">{{ is404 ? '这一页走丢了' : '服务器打了个喷嚏' }}</h1>
      <p class="hand">{{ is404 ? '可能是链接写错了，也可能文章被我藏起来了。' : error.statusMessage || '稍后再试试？' }}</p>
      <button class="btn y wob" type="button" @click="clearError({ redirect: '/' })">回首页</button>
    </section>
  </NuxtLayout>
</template>

<style scoped>
.err { padding: 80px 0 40px; text-align: center; }
.code { position: relative; display: inline-block; font-size: clamp(90px, 18vw, 180px); line-height: 1; }
.code .dd { left: -10%; top: -8%; width: 120%; height: 116%; }
h1 { font-size: 36px; margin: 30px 0 8px; }
.hand { font-size: 26px; margin: 0 0 28px; }
</style>
