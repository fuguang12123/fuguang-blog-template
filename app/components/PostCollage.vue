<script setup lang="ts">
import type { PostSummary, PostTileShape } from '~/types/blog'

const props = withDefaults(defineProps<{ posts: PostSummary[]; highlightFirst?: boolean }>(), { highlightFirst: true })
const hasLead = computed(() => props.highlightFirst && props.posts.length >= 4)
const opening: { shape: PostTileShape; columns: number }[] = [
  { shape: 'feature', columns: 5 }, { shape: 'fold', columns: 4 },
  { shape: 'arch', columns: 3 }, { shape: 'ticket', columns: 7 },
]
const compact: { shape: PostTileShape; columns: number }[] = [
  { shape: 'note', columns: 4 }, { shape: 'cut', columns: 3 }, { shape: 'round', columns: 5 },
  { shape: 'fold', columns: 4 }, { shape: 'arch', columns: 3 }, { shape: 'ticket', columns: 5 },
]
// Estimate text width without browser measurements, so SSR and hydration agree.
const textUnits = (text: string) => Array.from(text).reduce((n, c) => n + (/[\u0000-\u007f]/.test(c) ? .55 : 1), 0)
function needsWideShape(post?: PostSummary) {
  return !!post && (!!post.coverUrl || textUnits(post.title) > 20 || textUnits(post.category) > 6 || textUnits(post.tags.slice(0, 2).join(' ')) > 14)
}
const tiles = computed(() => props.posts.map((post, index) => {
  if (props.highlightFirst && index < 4) {
    let { shape, columns } = opening[index]!
    // The opening composition has one lead spanning two rows; the rest stay compact.
    if (needsWideShape(props.posts[2])) {
      if (index === 1) columns = 3
      if (index === 2) { columns = 4; shape = 'ticket' }
    }
    if (props.posts.length === 1) columns = 12
    if (props.posts.length === 2 && index === 1) columns = 7
    return { post, shape, columns, lead: hasLead.value && index === 0, flat: !hasLead.value && index === 0 }
  }

  const offset = index - (props.highlightFirst ? 4 : 0)
  const slot = offset % 3
  const start = index - slot
  const rowLength = Math.min(3, props.posts.length - start)
  let { shape, columns } = compact[offset % compact.length]!
  // Share a complete row without reordering posts. Long text gets a wider silhouette.
  if (needsWideShape(props.posts[start + 1])) columns = [3, 5, 4][slot]!
  if (rowLength < 3) columns = 12 / rowLength
  if ((shape === 'arch' || shape === 'cut' || shape === 'round') && (needsWideShape(post) || rowLength === 1)) shape = 'ticket'
  return { post, shape, columns, lead: false, flat: false }
}))
</script>

<template>
  <div class="post-collage" :class="{ 'has-lead': hasLead }">
    <PostTile
      v-for="tile in tiles"
      :key="tile.post.slug"
      :post="tile.post"
      :shape="tile.shape"
      :style="{ '--tile-columns': tile.columns }"
      :class="{
        'tile-lead': tile.lead,
        'flat-tail': tile.flat,
      }"
    />
  </div>
</template>

<style scoped>
/* Sparse row placement keeps visual reading order and keyboard order aligned. */
.post-collage { display: grid; grid-template-columns: repeat(12, minmax(0, 1fr)); grid-auto-flow: row; grid-auto-rows: minmax(164px, auto); gap: 18px; padding: 8px 5px 12px; }
.post-collage > .post-tile { grid-column: span var(--tile-columns); }
.post-collage > .tile-lead { grid-row: span 2; }
.post-collage > .flat-tail { grid-row: span 1; }
@media (min-width: 641px) and (max-width: 1100px) {
  .post-collage { grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 20px; }
  .post-collage > .post-tile { grid-column: span 1; grid-row: span 1; }
  .post-collage > .tile-lead, .post-collage.has-lead > .post-tile:last-child:nth-child(2n), .post-collage:not(.has-lead) > .post-tile:last-child:nth-child(2n + 1) { grid-column: span 2; }
}
@media (max-width: 640px) {
  .post-collage { grid-template-columns: minmax(0, 1fr); grid-auto-rows: auto; gap: 17px; padding: 5px 3px 10px; }
  .post-collage > .post-tile:nth-child(n) { grid-column: 1; grid-row: auto; }
}
</style>
