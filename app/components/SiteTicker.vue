<!-- Static editorial band: the duplicated copy fills wide screens without perpetual motion. -->
<script setup lang="ts">
const props = defineProps<{ items: string[] }>()
const line = computed(() => props.items.map((s) => `✦ ${s} `).join(''))
</script>

<template>
  <div class="ticker" aria-hidden="true">
    <div class="ttrack">
      <span>{{ line }}</span><span>{{ line }}</span>
    </div>
  </div>
</template>

<style scoped>
.ticker { background: var(--band); color: var(--bandTx); border-bottom: 2px solid var(--line); overflow: hidden; white-space: nowrap; }
.ttrack { display: inline-flex; gap: 48px; padding: 8px 0; font-weight: 500; font-size: 12px; letter-spacing: .02em; }
.ttrack span { white-space: pre; }
@keyframes scroll { to { transform: translateX(calc(-50% - 18px)); } }
</style>
