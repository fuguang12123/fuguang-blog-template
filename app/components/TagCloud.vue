<script setup lang="ts">
withDefaults(defineProps<{
  items: { tag: string; n: number }[]
  selected?: string
  category?: string
  keyword?: string
  compact?: boolean
}>(), { compact: false })
</script>

<template>
  <nav class="tag-cloud" :class="{ compact }" aria-label="按标签筛选">
    <NuxtLink v-for="(item, i) in items" :key="item.tag" class="tag-ticket" :class="[`tone-${i % 4}`, i % 2 ? 'wob2' : 'wob', { on: selected === item.tag }]" :to="{ path: '/posts', query: { ...(category ? { category } : {}), ...(keyword ? { q: keyword } : {}), tag: item.tag } }" :aria-current="selected === item.tag ? 'page' : undefined">
      <span class="hash mono" aria-hidden="true">#</span><span class="word kl">{{ item.tag }}</span><span class="count mono">{{ item.n }}<span class="sr-only"> 篇文章</span></span>
    </NuxtLink>
  </nav>
</template>

<style scoped>
.tag-cloud { display: flex; align-items: flex-start; flex-wrap: wrap; gap: 18px 16px; }
.tag-ticket { display: inline-flex; align-items: center; gap: 10px; max-width: 100%; padding: 13px 17px; border: 2px solid var(--line); background: var(--card); color: var(--ink); box-shadow: 4px 4px 0 var(--shd); transition: transform var(--motion-press) var(--ease-ui), background var(--motion-hover) ease; }
.word { font-size: 22px; overflow-wrap: anywhere; min-width: 0; }
.hash { font-size: 19px; color: var(--tag-accent); flex-shrink: 0; }
.count { display: inline-grid; place-items: center; min-width: 26px; min-height: 26px; padding: 2px 5px; border-left: 1px dashed var(--hairline); font-size: 11px; color: var(--mute); flex-shrink: 0; }
.tone-0 { --tag-accent: var(--ap); }.tone-1 { --tag-accent: var(--ab); }.tone-2 { --tag-accent: var(--ag); }.tone-3 { --tag-accent: var(--ay); }
@media (hover: hover) and (pointer: fine) {
  .tag-ticket:hover:not(.on):not(:active) { transform: translate(-2px, -2px) rotate(-1deg); background: var(--soft); border-color: var(--tag-accent); }
}
.tag-ticket:focus-visible { border-color: var(--tag-accent); background: var(--soft); }.tag-ticket:active { transform: translate(3px, 3px); box-shadow: 1px 1px 0 var(--shd); }
.tag-ticket.on { background: var(--ay); color: var(--onA); transform: translate(3px, 3px); box-shadow: 1px 1px 0 var(--shd); }
.tag-ticket.on .hash, .tag-ticket.on .count { color: inherit; }.tag-ticket.on .count { border-color: currentColor; }
.compact { gap: 12px; }.compact .tag-ticket { min-height: 44px; padding: 6px 11px; gap: 7px; box-shadow: 3px 3px 0 var(--shd); }.compact .word { font-size: 15px; }.compact .hash { font-size: 14px; }.compact .count { min-height: 22px; min-width: 22px; }
@media (max-width: 640px) {
  .tag-cloud { gap: 14px 10px; }.tag-ticket { padding: 10px 12px; gap: 7px; }.word { font-size: 18px; }
  .compact { flex-wrap: nowrap; overflow-x: auto; padding: 4px 4px 8px; overscroll-behavior-x: contain; scrollbar-width: thin; scrollbar-color: var(--hairline) transparent; }.compact .tag-ticket { flex-shrink: 0; }
}
</style>
