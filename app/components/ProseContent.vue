<!-- Server-rendered Markdown HTML, plus the copy buttons on code blocks. -->
<script setup lang="ts">
defineProps<{ html: string }>()

async function onClick(e: MouseEvent) {
  const btn = (e.target as HTMLElement).closest<HTMLButtonElement>('[data-copy]')
  if (!btn) return
  const code = btn.closest('.code')?.querySelector('pre')?.innerText ?? ''
  try {
    await navigator.clipboard.writeText(code)
    btn.textContent = '已复制 ✓'
  } catch {
    btn.textContent = '复制失败'
  }
  setTimeout(() => (btn.textContent = '复制'), 1600)
}
</script>

<template>
  <!-- eslint-disable-next-line vue/no-v-html -- HTML comes from our own Markdown renderer -->
  <div class="md" @click="onClick" v-html="html" />
</template>
