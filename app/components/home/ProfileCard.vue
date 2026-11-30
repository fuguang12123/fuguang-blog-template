<script setup lang="ts">
const { author, stage } = useAppConfig()
const { applicationBoard } = useRuntimeConfig().public
</script>

<template>
  <div class="side">
    <NuxtLink class="burst-st kl" :to="applicationBoard ? '/stage' : { path: '/posts', query: { category: stage.category } }" data-enter="0.12">{{ applicationBoard ? stage.title : stage.label }}</NuxtLink>
    <div class="idcard bx w" data-enter="0.06">
      <span class="tape t1" aria-hidden="true" />
      <div class="idcard-caption mono"><span>个人档案</span><span>持续更新中</span></div>
      <div class="idhead">
        <div class="ava disp wob">{{ author.initial }}</div>
        <div><div class="disp idname">{{ author.name }}</div><div class="idrole">{{ author.role }}</div></div>
      </div>
      <div v-for="row in author.now" :key="row.k" class="idrow"><span>{{ row.k }}</span><b>{{ row.v }}</b></div>
      <DoodleSquiggle class="bc sq" />
    </div>
    <div class="note bx g wob hand" data-enter="0.18">{{ author.mood }}</div>
  </div>
</template>

<style scoped>
.side { position: relative; min-height: 400px; padding: 28px 10px 48px 0; }
.burst-st {
  position: absolute; right: -18px; top: -13px; z-index: 3; width: 104px; height: 104px;
  display: flex; align-items: center; justify-content: center; text-align: center;
  background: var(--ap); color: var(--onA); font-size: 17px; line-height: 1.15; white-space: pre-line; transform: rotate(12deg);
  clip-path: polygon(50% 0, 58.7% 12%, 71.7% 5%, 74.3% 19.5%, 89.1% 18.8%, 85.1% 33.1%, 98.7% 38.9%, 89% 50%, 98.7% 61.1%, 85.1% 66.9%, 89.1% 81.2%, 74.3% 80.5%, 71.7% 95%, 58.7% 88%, 50% 100%, 41.3% 88%, 28.3% 95%, 25.7% 80.5%, 10.9% 81.2%, 14.9% 66.9%, 1.3% 61.1%, 11% 50%, 1.3% 38.9%, 14.9% 33.1%, 10.9% 18.8%, 25.7% 19.5%, 28.3% 5%, 41.3% 12%);
}
.idcard { position: relative; padding: 24px 26px; transform: rotate(2deg); }
.t1 { left: 38%; top: -14px; transform: rotate(-4deg); }
.idcard-caption { display: flex; justify-content: space-between; padding-bottom: 13px; margin-bottom: 20px; border-bottom: 1px solid var(--hairline); color: var(--mute); font-size: 10px; letter-spacing: .12em; }
.idhead { display: flex; gap: 16px; align-items: center; margin-bottom: 16px; }
.ava { width: 68px; height: 68px; display: flex; align-items: center; justify-content: center; border: 3px solid var(--line); background: var(--sy); color: var(--ink); font-size: 33px; flex: none; }
.idname { font-size: 28px; }.idrole { font-size: 13px; color: var(--mute); }
.idrow { display: flex; justify-content: space-between; gap: 10px; padding: 13px 0; border-top: 1px dashed var(--hairline); font-size: 13px; }
.idrow > span { color: var(--mute); flex: none; }.idrow b { font-weight: 500; text-align: right; }
.sq { right: 22px; bottom: -30px; width: 70px; height: 20px; }
.note { position: absolute; left: 30px; bottom: -5px; padding: 10px 18px; background: var(--sg); color: var(--ink); transform: rotate(-5deg); font-size: 22px; }
@media (max-width: 900px) { .side { width: min(390px, calc(100% - 20px)); justify-self: center; } }
@media (max-width: 640px) { .side { width: calc(100% - 20px); }.idcard { right: 0; padding: 23px; }.burst-st { right: -11px; width: 93px; height: 93px; font-size: 15px; } }
</style>
