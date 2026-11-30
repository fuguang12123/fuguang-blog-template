<script setup lang="ts">
const { author, stage } = useAppConfig()
const { applicationBoard } = useRuntimeConfig().public
const stageUrl = applicationBoard ? '/stage' : { path: '/posts', query: { category: stage.category } }
</script>

<template>
  <section class="wrap hero">
    <div class="hgrid">
      <div>
        <span class="kicker bx wob" data-enter="0"><i aria-hidden="true" />个人博客 · 写给未来的自己</span>
        <h1 class="hh disp">
          <span class="hero-intro" data-enter="0.03">你好，我是 {{ author.name }}。</span>
          <span class="l2" data-enter="0.06">认真写<span class="hl wob">代码<DoodleDoubleUnderline class="draw" /></span></span>
          <span class="l3" data-enter="0.09">也好好生活。<DoodleStar class="star" /></span>
        </h1>
        <p class="lead" data-enter="0.12">
          {{ author.bio }}
        </p>
        <div class="ctas" data-enter="0.15">
          <NuxtLink class="btn y wob" to="/posts">读文章<svg width="18" height="18" viewBox="0 0 24 24" class="ic" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6" /></svg></NuxtLink>
          <NuxtLink class="btn wob2" :to="stageUrl">{{ applicationBoard ? stage.title : stage.category }} ↗</NuxtLink>
        </div>
        <a class="next-chapter" href="#now" data-enter="0.18"><span class="chapter-arrow" aria-hidden="true">↓</span><span>往下翻，看看此刻</span><span class="mono" aria-hidden="true">01</span></a>
      </div>
      <HomeProfileCard />
    </div>
  </section>
</template>

<style scoped>
.hero { padding: 68px 0 96px; }
.hgrid { display: grid; grid-template-columns: minmax(0, 1.5fr) minmax(320px, 1fr); gap: 76px; align-items: center; }
.kicker { display: inline-flex; align-items: center; gap: 10px; padding: 7px 12px; background: var(--card); color: var(--mute); font-size: 12px; border-width: 2px; box-shadow: 3px 3px 0 var(--shd); transform: rotate(-1.5deg); }
.kicker i { width: 7px; height: 7px; border-radius: 50%; background: var(--ag); flex: none; }
.hh { margin: 25px 0 0; font-size: clamp(43px, 5.6vw, 76px); line-height: 1.25; letter-spacing: -.025em; }
.hh > span { display: block; }
.hh .hero-intro { margin-bottom: 14px; color: var(--mute); font-family: var(--f-body); font-weight: 500; font-size: 20px; letter-spacing: 0; }
.hl { position: relative; display: inline-block; margin-left: 8px; padding: 0 11px 3px; background: var(--ay); color: var(--onA); border: 3px solid var(--line); box-shadow: 5px 5px 0 var(--shd); rotate: -2deg; }
.hl .dd { left: -4%; bottom: -22px; width: 108%; height: 15px; }
.l3 { margin-top: 10px; }
.star { width: 37px; height: 37px; margin-left: 12px; }
.lead { max-width: 520px; margin: 27px 0 0; color: var(--mute); font-size: 16px; line-height: 1.95; text-wrap: pretty; }
.ctas { display: flex; gap: 12px; margin-top: 28px; flex-wrap: wrap; align-items: center; }
.next-chapter { display: flex; align-items: center; gap: 12px; width: fit-content; min-height: 44px; margin-top: 30px; color: var(--mute); font-size: 12px; }
.chapter-arrow { display: inline-grid; place-items: center; width: 28px; height: 28px; border: 1px solid var(--hairline); border-radius: 50%; color: var(--ink); font-size: 17px; transition: translate .25s var(--ease-ui); }
.next-chapter .mono { padding-left: 14px; border-left: 1px solid var(--hairline); font-size: 10px; }
@media (hover: hover) and (pointer: fine) {
  .next-chapter:hover { color: var(--ink); }.next-chapter:hover .chapter-arrow { translate: 0 3px; }
}
@media (min-width: 901px) and (max-width: 1120px) { .hgrid { gap: 38px; grid-template-columns: minmax(0, 1.3fr) minmax(300px, 1fr); } }
@media (max-width: 900px) { .hero { padding: 48px 0 62px; }.hgrid { grid-template-columns: minmax(0, 1fr); gap: 48px; }.hh { font-size: clamp(43px, 8vw, 66px); } }
@media (max-width: 640px) {
  .hero { padding-top: 40px; }.hh { font-size: clamp(35px, 9vw, 54px); line-height: 1.28; }
  .hh .hero-intro { font-size: 16px; }.hl { margin-left: 4px; padding: 0 7px; }.star { width: 25px; height: 25px; margin-left: 3px; }
  .lead { font-size: 15px; line-height: 1.9; }.ctas { gap: 10px; }.next-chapter { margin-top: 22px; }
}
</style>
