<script setup lang="ts">
const route = useRoute()
const progress = ref(0)
let frame = 0
let resize: ResizeObserver | undefined

function update() {
  frame = 0
  const article = document.querySelector<HTMLElement>('[data-reading-body]')
  if (!article) { progress.value = 0; return }
  const rect = article.getBoundingClientRect()
  const start = rect.top + window.scrollY - 24
  const length = Math.max(1, rect.height - window.innerHeight + 48)
  progress.value = Math.max(0, Math.min(1, (window.scrollY - start) / length))
}
function schedule() { if (!frame) frame = requestAnimationFrame(update) }
function observe() {
  resize?.disconnect()
  const article = document.querySelector('[data-reading-body]')
  if (article) resize?.observe(article)
  schedule()
}
watch(() => route.fullPath, async () => { await nextTick(); observe() })
onMounted(() => {
  if ('ResizeObserver' in window) resize = new ResizeObserver(schedule)
  window.addEventListener('scroll', schedule, { passive: true })
  window.addEventListener('resize', schedule, { passive: true })
  observe()
})
onBeforeUnmount(() => {
  window.removeEventListener('scroll', schedule)
  window.removeEventListener('resize', schedule)
  cancelAnimationFrame(frame)
  resize?.disconnect()
})
</script>

<template><div class="reading-progress" aria-hidden="true"><i :style="{ transform: `scaleX(${progress})` }" /></div></template>

<style scoped>
.reading-progress { position: fixed; top: 0; left: 0; right: 0; z-index: 42; height: 3px; pointer-events: none; }
.reading-progress i { display: block; width: 100%; height: 100%; background: var(--ay); transform-origin: left; }
</style>
