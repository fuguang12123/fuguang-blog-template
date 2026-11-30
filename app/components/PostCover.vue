<!--
  Article cover. Uses the uploaded image when there is one; otherwise draws the
  "B" style placeholder (blue block, pink sun, checker band) with a short word on it.
-->
<script setup lang="ts">
const props = defineProps<{ src?: string | null; word: string; alt?: string }>()
const short = computed(() => props.word.slice(0, 12))
</script>

<template>
  <div class="acover" :class="{ img: !!src }">
    <img v-if="src" :src="src" :srcset="srcsetFor(src)" sizes="(max-width: 900px) 100vw, 860px" :alt="alt ?? ''" />
    <template v-else>
      <b class="disp" aria-hidden="true">{{ short }}</b>
      <svg class="dd draw wc" viewBox="0 0 90 60" aria-hidden="true">
        <path d="M8 50 C 20 20, 50 10, 82 12" />
        <path d="M70 4 L84 12 L72 22" />
      </svg>
    </template>
  </div>
</template>

<style scoped>
.acover { position: relative; height: 220px; border: 3px solid var(--line); border-radius: 18px 10px 20px 12px; background: var(--sb); overflow: hidden; }
.acover.img { height: auto; aspect-ratio: 16 / 7; background: var(--soft); }
.acover img { width: 100%; height: 100%; object-fit: cover; }
.acover:not(.img)::before { content: ''; position: absolute; width: 300px; height: 300px; border-radius: 50%; background: var(--sp); border: 3px solid var(--line); right: -60px; top: -80px; }
.acover:not(.img)::after { content: ''; position: absolute; left: 0; right: 0; bottom: 0; height: 30px; background: repeating-linear-gradient(90deg, var(--sb) 0 16px, var(--sy) 16px 32px); border-top: 3px solid var(--line); }
b { position: absolute; left: 30px; top: 44px; z-index: 1; max-width: calc(100% - 60px); font-size: clamp(38px, 5.6vw, 70px); line-height: 1.05; color: var(--coverTx); text-shadow: 3px 3px 0 var(--shd); }
.dd { right: 60px; bottom: 74px; width: 90px; height: 60px; z-index: 2; }
.wc :deep(path) { stroke: var(--coverTx); }
@media (max-width: 640px) { .acover:not(.img) { height: 190px; } b { left: 20px; top: 30px; } .dd { display: none; } }
</style>
