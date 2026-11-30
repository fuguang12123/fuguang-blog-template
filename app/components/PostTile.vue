<script setup lang="ts">
import type { PostSummary, PostTileShape } from '~/types/blog'

const props = defineProps<{ post: PostSummary; shape: PostTileShape }>()
// Article identity stays the same when pagination or filters change its position.
const tone = computed(() => {
  const tones = ['paper', 'yellow', 'green', 'pink', 'blue', 'paper'] as const
  let hash = 2166136261
  for (const char of props.post.slug) hash = Math.imul(hash ^ char.charCodeAt(0), 16777619)
  return tones[(hash >>> 0) % tones.length]!
})
const coverFailed = ref(false)
const coverImage = ref<HTMLImageElement>()
watch(() => props.post.coverUrl, () => { coverFailed.value = false })
const hasCover = computed(() => !!props.post.coverUrl && !coverFailed.value)
onMounted(() => {
  // A cached image can fail before Vue attaches the SSR image's error handler.
  if (coverImage.value?.complete && !coverImage.value.naturalWidth) coverFailed.value = true
})
const silhouettes: Record<string, string> = {
  feature: 'M24 3C48-2 88 1 96 23C103 45 95 77 80 91C64 105 30 101 13 86C-1 70-2 38 6 19C9 10 16 5 24 3Z',
  arch: 'M98 50A48 48 0 1 1 2 50A48 48 0 1 1 98 50Z',
  ticket: 'M8 2H90L98 50L90 98H8L2 50Z',
  cut: 'M25 2H75L98 50L75 98H25L2 50Z',
  round: 'M98 50A48 48 0 1 1 2 50A48 48 0 1 1 98 50Z',
}
</script>

<template>
  <article class="post-tile reveal" :class="[`tile-${shape}`, `tone-${tone}`, { 'is-shaped': silhouettes[shape], 'has-cover': hasCover }]" data-reveal="paper">
    <svg v-if="silhouettes[shape]" class="tile-silhouette" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><path :d="silhouettes[shape]" /></svg>
    <div class="tile-geometry" aria-hidden="true"><span /><i /><svg class="tile-star ic" viewBox="0 0 60 60"><path d="m30 4 7 17 19 2-14 13 4 19-16-10-17 10 4-19L3 23l20-2Z" /></svg></div>
    <span v-if="shape === 'feature' || shape === 'note'" class="tape" aria-hidden="true" />
    <div class="tile-meta mono">
      <NuxtLink class="tile-category" :to="{ path: '/posts', query: { category: post.category } }">{{ post.category }}</NuxtLink>
      <time :datetime="post.publishedAt ? new Date(post.publishedAt).toISOString() : undefined" :title="fmtDate(post.publishedAt)">{{ fmtDate(post.publishedAt, 'md') }}</time>
    </div>
    <figure v-if="hasCover" class="tile-cover">
      <img ref="coverImage" :src="post.coverUrl!" :srcset="srcsetFor(post.coverUrl)" :sizes="shape === 'feature' ? '(max-width: 1100px) 65vw, 360px' : '(max-width: 640px) 75vw, (max-width: 1100px) 40vw, 360px'" :alt="`${post.title}的封面`" width="960" height="600" loading="lazy" decoding="async" @error="coverFailed = true" />
    </figure>
    <div class="tile-copy">
      <span v-if="shape === 'feature'" class="tile-label hand" aria-hidden="true">这一页，慢慢读</span>
      <h3 class="tile-title kl"><NuxtLink class="tile-link" :to="`/posts/${post.slug}`"><span>{{ post.title }}</span></NuxtLink></h3>
      <p v-if="post.summary" class="tile-summary">{{ post.summary }}</p>
    </div>
    <div class="tile-bottom">
      <div class="tile-tags"><NuxtLink v-for="t in post.tags.slice(0, 2)" :key="t" :to="{ path: '/posts', query: { tag: t } }">#{{ t }}</NuxtLink></div>
      <span class="tile-read"><span>{{ post.readingMinutes }} 分钟</span><svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6" /></svg></span>
    </div>
  </article>
</template>

<style scoped>
.post-tile {
  --tile-bg: var(--card); --tile-accent: var(--ay); --tile-ink: var(--ink); --tile-tilt: -.5deg; --tile-stroke: var(--line); --tile-rule: color-mix(in srgb, var(--tile-ink) 32%, transparent);
  position: relative; isolation: isolate; min-width: 0; display: flex; flex-direction: column; gap: 11px; padding: 18px 22px 16px;
  background: var(--tile-bg); color: var(--tile-ink); border: 2px solid var(--line); border-radius: 10px 22px 12px 20px;
  box-shadow: 5px 5px 0 var(--shd); transform: rotate(var(--tile-tilt));
  transition: transform var(--motion-hover) var(--ease-ui), scale var(--motion-press) var(--ease-ui);
}
.is-shaped { border: 0; border-radius: 0; background: none; box-shadow: none; }
.tile-silhouette { position: absolute; inset: 0; width: 100%; height: 100%; overflow: visible; pointer-events: none; z-index: -2; filter: drop-shadow(5px 5px 0 var(--shd)); }
.tile-silhouette path { fill: var(--tile-bg); stroke: var(--tile-stroke); stroke-width: 2; vector-effect: non-scaling-stroke; stroke-linejoin: round; transition: stroke .2s; }
.is-shaped .tile-geometry, .is-shaped .tile-link::after { clip-path: var(--tile-hit); }
.is-shaped .tile-link:focus-visible::after { outline: 0; }
.is-shaped:has(.tile-link:focus-visible) { --tile-stroke: var(--focus); }
.is-shaped:has(.tile-link:focus-visible) .tile-silhouette path { stroke-width: 4; }
.tile-meta { display: flex; justify-content: space-between; align-items: center; gap: 10px; padding-bottom: 8px; border-bottom: 1px solid var(--tile-rule); font-size: 12px; line-height: 1.5; }
.tile-meta time { flex: none; opacity: .85; font-variant-numeric: tabular-nums; }.tile-category { max-width: 65%; overflow-wrap: anywhere; border-bottom: 1px solid currentColor; padding-bottom: 2px; }
.tile-category, .tile-tags a { position: relative; z-index: 2; }
.tile-copy { min-width: 0; }.tile-title { margin: 0; font-size: clamp(20px, 1.7vw, 24px); line-height: 1.4; overflow-wrap: anywhere; text-wrap: pretty; }
.tile-link::after { content: ''; position: absolute; inset: 0; z-index: 1; border-radius: inherit; }
/* Position the full-card link against the article, while keeping tag links independent. */
.tile-link:focus-visible { outline: none; }.tile-link:focus-visible::after { outline: 3px solid var(--focus); outline-offset: 5px; }
.tile-link span { text-decoration: underline; text-decoration-color: transparent; text-decoration-thickness: 2px; text-underline-offset: .2em; text-decoration-skip-ink: auto; transition: text-decoration-color .2s var(--ease-ui); }
.tile-summary { display: -webkit-box; -webkit-box-orient: vertical; -webkit-line-clamp: 2; overflow: hidden; margin: 8px 0 0; font-size: 13px; line-height: 1.65; color: var(--mute); overflow-wrap: anywhere; }
.tile-bottom { display: flex; align-items: flex-end; justify-content: space-between; gap: 10px; border-top: 1px solid var(--tile-rule); padding-top: 11px; }
.tile-tags { display: flex; flex-wrap: wrap; gap: 3px 9px; min-width: 0; font-size: 12px; line-height: 1.5; }.tile-tags a { overflow-wrap: anywhere; }.tile-tags a:hover, .tile-category:hover { text-decoration: underline; text-underline-offset: 4px; }
.tile-read { display: flex; align-items: center; flex: none; gap: 8px; font-size: 12px; white-space: nowrap; }.tile-read svg { width: 25px; height: 25px; padding: 4px; border: 1px solid currentColor; border-radius: 50%; transition: translate .25s var(--ease-ui), background .25s, color .25s, rotate .25s var(--ease-ui); }
.tile-geometry { position: absolute; inset: 0; overflow: hidden; border-radius: inherit; pointer-events: none; z-index: -1; }.tile-geometry span, .tile-geometry i { display: none; position: absolute; }.tile-star { display: none; position: absolute; }
.post-tile .tape { width: 65px; height: 19px; top: -11px; left: 24px; rotate: -8deg; }
.tone-yellow { --tile-bg: var(--sy); --tile-accent: var(--ay); --tile-ink: var(--onS); }
.tone-green { --tile-bg: var(--sg); --tile-accent: var(--ag); --tile-ink: var(--onS); }
.tone-pink { --tile-bg: color-mix(in srgb, var(--sp) 22%, var(--card)); --tile-accent: var(--ap); }
.tone-blue { --tile-bg: var(--sb); --tile-accent: var(--ab); --tile-ink: var(--onSb); }
.tone-yellow .tile-summary, .tone-green .tile-summary, .tone-blue .tile-summary { color: inherit; opacity: .8; }
.tone-blue .tile-label { color: inherit; opacity: .8; }
.tile-cover { position: relative; margin: 3px 0 5px; padding: 5px 5px 14px; border: 2px solid var(--line); background: var(--card); box-shadow: 3px 3px 0 var(--shd); rotate: -1.5deg; pointer-events: none; }
.tile-cover::before { content: ''; position: absolute; top: -9px; left: 40%; width: 48px; height: 15px; background: var(--tape); rotate: 7deg; z-index: 1; }
.tile-cover img { display: block; width: 100%; height: auto; aspect-ratio: 8 / 5; max-height: 144px; object-fit: cover; background: var(--soft); }
.has-cover.tile-feature { gap: 13px; }
.tile-feature .tile-cover { width: 90%; margin-inline: auto; }
.tile-feature .tile-cover img { max-height: 180px; }
.has-cover.tile-feature .tile-label { display: none; }
.has-cover.tile-feature .tile-title { font-size: clamp(26px, 2.3vw, 32px); }
.has-cover.tile-feature .tile-summary { -webkit-line-clamp: 2; margin-top: 10px; }
.tile-feature { --tile-tilt: -2deg; --tile-hit: polygon(24% 3%, 76% 2%, 96% 23%, 98% 60%, 80% 91%, 50% 99%, 13% 86%, 2% 60%, 6% 19%); padding: 32px 13% 38px; gap: 18px; justify-content: center; }
.tile-feature .tile-copy { padding: 0; }.tile-feature .tile-title { font-size: clamp(29px, 2.65vw, 38px); line-height: 1.32; letter-spacing: -.02em; text-wrap: balance; }.tile-feature .tile-summary { margin-top: 14px; font-size: 14px; line-height: 1.8; -webkit-line-clamp: 3; }.tile-label { display: block; margin-bottom: 14px; font-size: 20px; color: var(--mute); }
.tile-feature .tile-meta { width: 82%; margin-inline: auto; }.tile-feature .tile-bottom { width: 76%; margin-inline: auto; }.tile-feature .tape { left: 27%; top: -2px; rotate: -12deg; }
.tile-feature .tile-geometry span { display: block; width: 180px; height: 180px; right: -70px; bottom: 70px; border: 2px solid currentColor; border-radius: 50%; background: var(--sp); opacity: .4; }.tile-feature .tile-star { display: block; width: 28px; height: 28px; right: 15%; top: 36px; rotate: 14deg; opacity: .6; }
.tile-fold { --tile-tilt: 1deg; border-radius: 3px 28px 3px 18px; padding-right: 28px; align-self: center; }.tile-fold .tile-geometry span { display: block; top: -2px; right: -2px; width: 25px; height: 25px; border-bottom: 2px solid var(--line); border-left: 2px solid var(--line); border-radius: 0 0 0 5px; background: var(--soft); }
.tile-arch { --tile-tilt: 2deg; --tile-hit: ellipse(48% 48% at 50% 50%); width: min(100%, 248px); aspect-ratio: 1; align-self: center; justify-self: center; justify-content: center; padding: 32px 33px; gap: 12px; text-align: center; }
.tile-arch .tile-title { font-size: 19px; }.tile-arch .tile-summary, .tile-cut .tile-summary { display: none; }.tile-arch .tile-meta { width: 90%; margin-inline: auto; }.tile-arch .tile-copy, .tile-cut .tile-copy { display: flex; align-items: center; justify-content: center; }
.tile-arch .tile-meta, .tile-cut .tile-meta { gap: 6px; }.tile-arch .tile-bottom, .tile-cut .tile-bottom { flex-direction: column; align-items: center; padding: 8px 0 0; gap: 6px; }.tile-arch .tile-tags, .tile-cut .tile-tags { justify-content: center; }
.tile-ticket { --tile-tilt: -1.2deg; --tile-hit: polygon(8% 2%, 90% 2%, 98% 50%, 90% 98%, 8% 98%, 2% 50%); padding: 23px 10%; justify-content: center; }.tile-ticket .tile-title { font-size: 24px; }.tile-ticket .tile-summary { -webkit-line-clamp: 1; }
.tile-note { --tile-tilt: -.7deg; border-radius: 2px 3px 24px 3px; background-image: repeating-linear-gradient(transparent 0 27px, var(--rule) 27px 28px); }.tile-note .tape { left: auto; right: 24px; rotate: 9deg; }
.tile-cut { --tile-tilt: -3deg; --tile-hit: polygon(25% 2%, 75% 2%, 98% 50%, 75% 98%, 25% 98%, 2% 50%); padding: 24px 21%; justify-content: center; text-align: center; }
.tile-cut .tile-title { font-size: 20px; }.tile-cut .tile-meta { padding-inline: 3%; }
.tile-round { --tile-tilt: 2deg; --tile-hit: ellipse(48% 48% at 50% 50%); align-self: center; padding: 28px 14%; min-height: 190px; text-align: center; }
.tile-round .tile-meta, .tile-round .tile-bottom { width: 90%; margin-inline: auto; }.tile-round .tile-summary { -webkit-line-clamp: 1; }
.post-tile:focus-within { border-color: var(--tile-accent); --tile-stroke: var(--tile-accent); }.post-tile:focus-within .tile-link span { text-decoration-color: var(--tile-accent); }.post-tile:focus-within .tile-read svg { translate: 3px -2px; }
.post-tile:has(.tile-link:focus-visible) .tile-read svg { background: var(--tile-accent); color: var(--onA); rotate: -35deg; }
.post-tile:has(.tile-link:active) { scale: .99; }
html.dark .post-tile:not(.tone-paper) { --tile-stroke: var(--tile-accent); }
.post-tile.is-shaped:has(.tile-link:focus-visible) { --tile-stroke: var(--focus); }
.flat-tail.tile-feature .tile-label, .flat-tail.tile-feature .tile-geometry { display: none; }.flat-tail.tile-feature .tile-copy { padding: 0; }.flat-tail.tile-feature .tile-title { font-size: 27px; }.flat-tail.tile-feature .tile-summary { margin-top: 9px; -webkit-line-clamp: 2; }
@media (hover: hover) and (pointer: fine) {
  .post-tile:hover { transform: translateY(-3px) rotate(0deg); border-color: var(--tile-accent); z-index: 3; }
  .is-shaped:hover { --tile-stroke: var(--tile-accent); }
  .post-tile:hover .tile-link span { text-decoration-color: var(--tile-accent); }.post-tile:hover .tile-read svg { translate: 3px -2px; }
  .post-tile:hover .tile-read svg { background: var(--tile-accent); color: var(--onA); rotate: -35deg; }
}
@media (min-width: 641px) and (max-width: 1100px) {
  .tile-feature { padding: 30px 15% 32px; }.tile-feature .tile-title { font-size: 30px; }.tile-feature .tile-label { margin-bottom: 7px; }.tile-feature .tile-summary { margin-top: 10px; -webkit-line-clamp: 2; }
  .tile-ticket { padding: 24px 12%; }.tile-ticket .tile-title { font-size: 23px; }.tile-cut { padding-inline: 20%; }.tile-round { padding-inline: 15%; }
}
@media (max-width: 640px) {
  .post-tile { padding: 18px 20px 16px; gap: 10px; --tile-tilt: -.3deg; }.tile-title, .tile-ticket .tile-title { font-size: 21px; }.tile-summary { margin-top: 7px; -webkit-line-clamp: 1; }.tile-bottom { padding-top: 9px; }.tile-read svg { width: 23px; height: 23px; }
  .tile-feature { padding: 28px 13% 32px; }.tile-feature .tile-title, .flat-tail.tile-feature .tile-title { font-size: 26px; }.tile-feature .tile-label { font-size: 18px; margin-bottom: 8px; }.tile-feature .tile-summary { font-size: 13px; margin-top: 10px; -webkit-line-clamp: 2; }.tile-feature .tile-geometry { display: none; }
  .tile-cover img, .tile-feature .tile-cover img { max-height: 140px; }.has-cover.tile-feature .tile-title { font-size: 26px; }
  .tile-arch { padding: 32px 33px; }.tile-cut .tile-title { font-size: 20px; }.tile-ticket { padding: 23px 11%; }.tile-cut { padding: 24px 22%; }.tile-round { padding: 28px 15%; min-height: 190px; }
}
</style>
