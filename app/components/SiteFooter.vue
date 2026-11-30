<script setup lang="ts">
const year = new Date().getFullYear()
const { author } = useAppConfig()
</script>

<template>
  <footer>
    <DoodleRow />
    <div class="foot">
      <div class="wrap closing">
        <div><span class="closing-label mono">感谢你读到这里</span><p class="hand">这一页，先写到这里。</p></div>
        <NuxtLink class="closing-link" to="/posts"><span>继续翻翻</span><span class="closing-arrow" aria-hidden="true">↗</span></NuxtLink>
      </div>
    </div>
    <div class="foot2">
      <div class="wrap">
        <span>© {{ year }} {{ author.name }} · 写代码，也写生活。</span>
        <div class="footer-actions"><MotionToggle /><span><a href="/rss.xml">RSS</a> · <a href="#top">回到顶部 ↑</a></span></div>
      </div>
    </div>
  </footer>
</template>

<style scoped>
.foot { margin-top: 24px; background: var(--foot); color: var(--footAcc); border-top: 3px solid var(--line); }
.closing { display: flex; align-items: center; justify-content: space-between; gap: 24px; padding-block: 46px 38px; }
.closing-label { color: var(--footTx); font-size: 11px; letter-spacing: .12em; }
.closing p { margin: 12px 0 0; font-size: clamp(32px, 4vw, 54px); line-height: 1.3; text-wrap: balance; }
.closing-link { display: flex; align-items: center; gap: 20px; min-height: 48px; padding: 8px 0 8px 12px; font-size: 14px; white-space: nowrap; }
.closing-arrow { display: grid; place-items: center; width: 56px; height: 56px; border: 2px solid var(--footAcc); border-radius: 50%; font-size: 32px; transition: rotate .25s var(--ease-ui), background .25s, color .25s; }
.closing-link:focus-visible .closing-arrow { rotate: 45deg; background: var(--footAcc); color: var(--foot); }
@media (hover: hover) and (pointer: fine) {
  .closing-link:hover .closing-arrow { rotate: 45deg; background: var(--footAcc); color: var(--foot); }
}
.foot2 { background: var(--foot); color: var(--footTx); padding: 0 0 48px; }
.foot2 .wrap { display: flex; justify-content: space-between; gap: 16px; flex-wrap: wrap; font-size: 11px; padding-top: 16px; }
.foot2 a { color: var(--footAcc); }
.footer-actions { display: flex; align-items: center; gap: 18px; flex-wrap: wrap; }
@media (max-width: 640px) { .closing { align-items: flex-start; flex-direction: column; gap: 22px; padding-block: 32px 26px; }.closing p { font-size: 30px; }.closing-link { align-self: flex-end; }.closing-arrow { width: 44px; height: 44px; font-size: 27px; }.foot2 .wrap { border-top: 1px solid var(--footTx); padding-top: 22px; font-size: 12px; } }
</style>
