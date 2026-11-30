<script setup lang="ts">
import { CATEGORIES } from '../../../shared/utils/constants'

const props = defineProps<{ items: { category: string; n: number }[]; failed?: boolean }>()
defineEmits<{ retry: [] }>()
const hints: Record<string, string> = {
  秋招: '投递、面试与新的开始', 八股: '把知识点，讲明白一点', 算法: '一题一题，慢慢想通',
  生活: '代码之外，也有日常', 折腾: '想法落地的那些过程', 随笔: '还没归类的一点思考',
}
const categories = computed(() => {
  const counts = new Map(props.items.map((item) => [item.category, item.n]))
  return [...new Set<string>([...CATEGORIES, ...props.items.map((item) => item.category)])]
    .map((category) => ({ category, n: counts.get(category) ?? 0, hint: hints[category] ?? '沿着这个话题，继续翻翻' }))
    .filter((item) => item.n > 0)
})
</script>

<template>
  <section class="wrap sec category-section" aria-labelledby="category-heading">
    <div class="sec-h reveal">
      <div><span class="tagl">03 / 分类索引</span><br /><h2 id="category-heading" class="h2 disp">按兴趣翻翻<DoodleUnderline class="ac draw" /></h2></div>
      <span class="hand category-note">从喜欢的话题开始 ↙</span>
    </div>
    <div v-if="failed" class="category-error" role="status">分类暂时没加载出来 <button class="btn sm wob" type="button" @click="$emit('retry')">再试一次</button></div>
    <nav v-else-if="categories.length" class="category-grid" aria-label="文章分类索引">
      <NuxtLink v-for="(item, i) in categories" :key="item.category" :to="{ path: '/posts', query: { category: item.category } }" class="category-card bx reveal" :class="[`tone-${i % 4}`, i % 2 ? 'wob2' : 'wob']">
        <div class="category-top"><span class="mono category-no">{{ String(i + 1).padStart(2, '0') }} /</span><span class="category-count mono">{{ item.n ? `${item.n} 篇` : '暂无文章' }}</span></div>
        <h3 class="kl">{{ item.category }}</h3>
        <div class="category-bottom"><span>{{ item.hint }}</span><span class="category-arrow" aria-hidden="true">↗</span></div>
      </NuxtLink>
    </nav>
    <p v-else class="meta">分类会跟着已发布的文章慢慢长出来。</p>
  </section>
</template>

<style scoped>
.category-section { border-top: 1px solid var(--hairline); }
.category-note { color: var(--mute); font-size: 24px; rotate: -4deg; }
.category-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 260px), 1fr)); gap: 22px; }
.category-card { padding: 22px 24px; min-width: 0; background: var(--card); transition: transform var(--motion-hover) var(--ease-ui); }
.tone-0 { --category-accent: var(--ay); }.tone-1 { --category-accent: var(--ab); }.tone-2 { --category-accent: var(--ap); }.tone-3 { --category-accent: var(--ag); }
@media (hover: hover) and (pointer: fine) {
  .category-card:hover { transform: translate(-2px, -3px); border-color: var(--category-accent); }
}
.category-top { display: flex; align-items: center; justify-content: space-between; gap: 12px; font-size: 11px; color: var(--mute); }
.category-count { padding: 3px 7px; border: 1px solid var(--hairline); border-radius: var(--r-sm); }
.category-card h3 { display: inline-block; margin: 22px 0 20px; font-size: 30px; line-height: 1.2; text-decoration: underline; text-decoration-color: var(--category-accent); text-decoration-thickness: 5px; text-underline-offset: 6px; overflow-wrap: anywhere; }
.category-bottom { display: flex; align-items: center; justify-content: space-between; gap: 10px; font-size: 12px; color: var(--mute); line-height: 1.6; }
.category-arrow { color: var(--ink); font-size: 23px; }
.category-error { display: flex; align-items: center; gap: 14px; color: var(--mute); font-size: 13px; }
@media (max-width: 900px) { .category-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 18px; } }
@media (max-width: 640px) { .category-grid { gap: 14px; }.category-card { padding: 16px 13px; box-shadow: 3px 3px 0 var(--shd); }.category-card h3 { font-size: 25px; margin: 20px 0 14px; }.category-top { gap: 5px; font-size: 10px; }.category-count { padding: 2px 4px; }.category-note { font-size: 21px; }.category-bottom { font-size: 11px; } }
</style>
