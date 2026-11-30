<script setup lang="ts">
const { reduced } = useMotionPreference()
const route = useRoute()
const sparks = ref<{ id: number; x: number; y: number; color: string }[]>([])
const timers = new Map<number, ReturnType<typeof setTimeout>>()
const colors = ['var(--ay)', 'var(--ap)', 'var(--ab)', 'var(--ag)']
let serial = 0

function remove(id: number) {
  clearTimeout(timers.get(id))
  timers.delete(id)
  sparks.value = sparks.value.filter((spark) => spark.id !== id)
}

function clear() {
  for (const timer of timers.values()) clearTimeout(timer)
  timers.clear()
  sparks.value = []
}

function onClick(event: MouseEvent) {
  if (reduced.value || document.hidden || event.button !== 0 || event.detail === 0) return
  if ('pointerType' in event && event.pointerType && event.pointerType !== 'mouse') return
  const target = event.target instanceof Element ? event.target : null
  if (!target?.closest('.site') || target.closest('input, textarea, select, [contenteditable]:not([contenteditable="false"]), video, audio, :disabled, [aria-disabled="true"], .motion-toggle, .tt')) return
  // Keep a hard limit even during fast repeated clicks; coordinates never affect layout.
  if (sparks.value.length >= 6) remove(sparks.value[0]!.id)
  const id = serial++
  sparks.value.push({ id, x: event.clientX, y: event.clientY, color: colors[id % colors.length]! })
  // Fallback for a cancelled animation or a browser that omits animationend.
  timers.set(id, setTimeout(() => remove(id), 900))
}

watch(reduced, (value) => { if (value) clear() }, { flush: 'sync' })
watch(() => route.fullPath, clear)
const onVisibility = () => { if (document.hidden) clear() }
onMounted(() => {
  document.addEventListener('click', onClick, true)
  document.addEventListener('visibilitychange', onVisibility)
})
onBeforeUnmount(() => {
  document.removeEventListener('click', onClick, true)
  document.removeEventListener('visibilitychange', onVisibility)
  clear()
})
</script>

<template>
  <div class="click-sparks" aria-hidden="true">
    <svg v-for="spark in sparks" :key="spark.id" class="click-spark" viewBox="0 0 80 80" :style="{ left: `${spark.x}px`, top: `${spark.y}px`, '--spark-color': spark.color }" @animationend.self="remove(spark.id)">
      <ellipse class="ring" cx="40" cy="40" rx="13" ry="11" />
      <g class="rays"><path d="M40 15 L41 9 M61 25 L67 21 M62 50 L69 53 M25 60 L21 66 M17 32 L10 30" /></g>
      <path class="star" d="M40 25 L44 35 L56 36 L47 43 L49 54 L40 48 L30 54 L33 43 L24 36 L36 35 Z" />
      <circle class="dot" cx="58" cy="57" r="2.5" />
    </svg>
  </div>
</template>

<style scoped>
.click-sparks { position: fixed; inset: 0; z-index: 80; overflow: clip; pointer-events: none; }
.click-spark { position: absolute; width: 80px; height: 80px; translate: -50% -50%; overflow: visible; animation: spark-fade .62s ease-out both; }
.click-spark * { transform-box: fill-box; transform-origin: center; }
.ring, .rays { fill: none; stroke: var(--spark-color); stroke-width: 2; stroke-linecap: round; }
.ring { animation: spark-ring .62s ease-out both; }
.rays { animation: spark-rays .62s ease-out both; }
.star { fill: var(--spark-color); stroke: var(--line); stroke-width: 1.5; stroke-linejoin: round; animation: spark-star .62s var(--ease-ui) both; }
.dot { fill: var(--spark-color); animation: spark-dot .62s ease-out both; }
@keyframes spark-fade { 0%, 35% { opacity: 1; } 100% { opacity: 0; } }
@keyframes spark-ring { from { transform: scale(.25) rotate(-12deg); opacity: .8; } to { transform: scale(2.2) rotate(12deg); opacity: 0; } }
@keyframes spark-rays { from { transform: scale(.35) rotate(-8deg); } to { transform: scale(1.15) rotate(10deg); } }
@keyframes spark-star { 0% { transform: scale(.15) rotate(-28deg); } 25% { transform: translate(2px, -5px) scale(.85) rotate(-5deg); } 100% { transform: translate(11px, -22px) scale(.6) rotate(24deg); } }
@keyframes spark-dot { from { transform: translate(-8px, -8px) scale(.5); } to { transform: translate(8px, 6px) scale(.7); } }
@media (prefers-reduced-motion: reduce) { .click-sparks { display: none; } }
html[data-motion='off'] .click-sparks { display: none; }
</style>
