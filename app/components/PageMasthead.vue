<script setup lang="ts">
defineProps<{ eyebrow: string; title: string; note: string; description?: string }>()
</script>

<template>
  <header class="page-masthead">
    <div class="mast-copy">
      <span class="tagl mono" data-enter="0">{{ eyebrow }}</span>
      <h1 class="mast-title disp" data-enter="0.06">{{ title }}<DoodleUnderline class="ac draw" /></h1>
      <p v-if="description" class="mast-description" data-enter="0.12">{{ description }}</p>
    </div>
    <p class="page-note hand" data-enter="0.14" aria-hidden="true"><DoodleStar class="note-star bc draw" />{{ note }}<DoodleArrow class="note-arrow bc draw" /></p>
  </header>
</template>

<style scoped>
.page-masthead { display: flex; justify-content: space-between; align-items: center; gap: 36px; padding-bottom: 32px; margin-bottom: 32px; border-bottom: 1px solid var(--hairline); }
.mast-copy { min-width: 0; }.tagl { margin-bottom: 15px; font-size: 10px; letter-spacing: .15em; }
.mast-title { position: relative; width: fit-content; max-width: 100%; margin: 0; font-size: clamp(48px, 6.4vw, 86px); line-height: 1.08; letter-spacing: -.035em; overflow-wrap: anywhere; text-wrap: balance; }
.mast-description { max-width: 40em; margin: 26px 0 0; color: var(--mute); font-size: 14px; line-height: 1.8; text-wrap: pretty; }
.mast-title .dd { left: -3px; bottom: -12px; width: calc(100% + 6px); height: 12px; }
.page-note { position: relative; flex: none; max-width: 250px; margin: 0 58px 0 30px; padding-left: 34px; color: var(--mute); font-size: 28px; line-height: 1.5; rotate: -5deg; text-wrap: balance; }
.note-star { position: absolute; width: 24px; height: 24px; left: 0; top: 8px; rotate: 12deg; }.note-arrow { width: 68px; height: 47px; right: -56px; bottom: -20px; rotate: 18deg; }
@media (min-width: 1101px) {
  .mast-copy:has(.mast-description) { display: grid; grid-template-columns: minmax(0, auto) minmax(180px, 280px); column-gap: 32px; align-items: end; }
  .mast-copy:has(.mast-description) .tagl { grid-column: 1 / -1; justify-self: start; }
  .mast-description { margin: 0 0 3px; padding-left: 22px; border-left: 1px solid var(--hairline); }
}
@media (max-width: 900px) { .page-note { max-width: 210px; font-size: 24px; } }
@media (max-width: 640px) { .page-masthead { padding-bottom: 24px; margin-bottom: 26px; }.mast-title { font-size: clamp(46px, 12vw, 60px); }.mast-description { margin-top: 24px; font-size: 13px; }.tagl { margin-bottom: 16px; }.page-note { display: none; } }
</style>
