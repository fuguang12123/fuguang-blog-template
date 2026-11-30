<script setup lang="ts">
defineProps<{
  post: { slug: string; title: string; summary?: string; tags: string[]; category: string; readingMinutes: number; publishedAt: string | Date | null }
}>()
</script>

<template>
  <article class="prow reveal" data-reveal="paper">
    <time class="pd mono" :datetime="post.publishedAt ? new Date(post.publishedAt).toISOString() : undefined" :title="fmtDate(post.publishedAt)">
      <span class="pd-label" aria-hidden="true">写于</span>{{ fmtDate(post.publishedAt, 'md') }}
    </time>
    <div class="post-copy"><NuxtLink class="pt kl" :to="`/posts/${post.slug}`"><span class="title-ink">{{ post.title }}</span></NuxtLink><p v-if="post.summary" class="excerpt">{{ post.summary }}</p></div>
    <span class="tags">
      <NuxtLink class="tag wob" :to="{ path: '/posts', query: { category: post.category } }">#{{ post.category }}</NuxtLink>
      <NuxtLink v-for="(t, i) in post.tags.slice(0, 2)" :key="t" class="tag" :class="i % 2 ? 'wob' : 'wob2'" :to="{ path: '/posts', query: { tag: t } }">#{{ t }}</NuxtLink>
    </span>
    <span class="pm"><span>{{ post.readingMinutes }} 分钟</span><span class="pm-arrow" aria-hidden="true"><svg width="16" height="16" viewBox="0 0 24 24" class="ic"><path d="M5 12h14M13 6l6 6-6 6" /></svg></span></span>
  </article>
</template>

<style scoped>
.prow {
  position: relative; display: grid; grid-template-columns: 70px minmax(0, 1fr) auto 70px; gap: 22px; align-items: center;
  padding: 23px 24px 23px 20px; margin-bottom: 16px;
  border: 2px solid var(--line); border-radius: 20px 10px 22px 12px / 12px 22px 10px 20px;
  background: var(--card); box-shadow: 4px 4px 0 var(--shd);
  transition: transform .25s var(--ease-ui), box-shadow .25s var(--ease-ui), background .25s, border-color .25s;
}
.prow::before { content: ''; position: absolute; top: 22px; bottom: 22px; left: -3px; width: 5px; border-radius: 3px; background: var(--ay); scale: 1 0; transform-origin: center; transition: scale .25s var(--ease-ui); }
.prow:focus-within { border-color: var(--ay); }.prow:focus-within::before { scale: 1; }
.pd { display: grid; place-content: center; gap: 3px; align-self: stretch; padding-right: 18px; border-right: 1px dashed var(--hairline); color: var(--mute); font-size: 11px; font-variant-numeric: tabular-nums; text-align: center; }.pd-label { font-family: var(--f-hand); font-size: 18px; }
.post-copy { min-width: 0; }
.pt { font-size: 20px; line-height: 1.5; }
.title-ink { background-image: linear-gradient(var(--hl), var(--hl)); background-repeat: no-repeat; background-position: 0 90%; background-size: 0 .35em; transition: background-size .3s var(--ease-ui); box-decoration-break: clone; -webkit-box-decoration-break: clone; }
.prow:focus-within .title-ink { background-size: 100% .35em; }
.excerpt { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; margin: 7px 0 0; color: var(--mute); font-family: var(--f-body); font-size: 12px; line-height: 1.8; }
.pt::after { content: ''; position: absolute; inset: 0; z-index: 1; border-radius: inherit; }
.pt:focus-visible::after { outline: 3px solid var(--focus); outline-offset: 3px; }
.tags a { position: relative; z-index: 2; }.tags a:hover { background: var(--ay); color: var(--onA); }
.pm { display: grid; justify-items: end; gap: 10px; color: var(--mute); font-weight: 500; font-size: 10px; }.pm-arrow { display: grid; place-items: center; width: 30px; height: 30px; border: 1px solid var(--hairline); border-radius: 50%; transition: translate .25s var(--ease-ui), background .25s, color .25s; }.prow:focus-within .pm-arrow { background: var(--ay); color: var(--onA); translate: 3px 0; }
@media (hover: hover) and (pointer: fine) {
  .prow:hover { transform: translate(-3px, -3px) rotate(-.25deg); box-shadow: 8px 8px 0 var(--shd); background: var(--soft); border-color: var(--ay); }
  .prow:hover::before { scale: 1; }.prow:hover .title-ink { background-size: 100% .35em; }.prow:hover .pm-arrow { background: var(--ay); color: var(--onA); translate: 3px 0; }
}
@media (min-width: 641px) and (max-width: 900px) { .prow { grid-template-columns: 64px minmax(0,1fr) 72px; }.tags { display: none; } }
@media (max-width: 640px) {
  .prow { grid-template-columns: minmax(0, 1fr); gap: 10px; padding: 18px; }
  .pd { display: flex; justify-content: flex-start; align-items: center; gap: 8px; border-right: 0; padding-right: 0; text-align: left; }.pd-label { font-size: 16px; }.pm { display: none; }
  .pt { font-size: 19px; }.excerpt { font-size: 11px; }
}
</style>
