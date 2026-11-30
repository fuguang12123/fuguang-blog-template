<template>
  <div class="margin-notes" aria-hidden="true">
    <div class="rail rail-left">
      <div class="binding"><i v-for="n in 7" :key="n" /></div>
      <span class="edition mono">生活观察簿 / 持续更新</span>
      <div class="curiosity reveal"><span class="kl">保持<br />好奇</span><svg class="draw" viewBox="0 0 90 40"><path d="M7 26 C25 7 55 9 76 23 M62 17 L78 24 L67 34" /></svg></div>
      <div class="scribble hand reveal">想到了，<br /><span>就写下来。</span><DoodleStar class="margin-star draw" /></div>
      <div class="chapter-mark mono"><span>随手记录</span><i /><span>慢慢积累</span></div>
    </div>
    <div class="rail rail-right">
      <div class="round-stamp reveal"><span class="kl">写代码</span><b>↗</b><span class="kl">也写生活</span></div>
      <div class="note hand reveal"><span>慢慢来，</span><br />也会很快。<svg class="draw" viewBox="0 0 100 64"><path d="M86 7 C88 36 62 54 18 44 M29 34 L15 44 L30 53" /></svg></div>
      <div class="paper-label kl reveal">一点热爱<br /><span>一直向前</span></div>
      <svg class="spark" viewBox="0 0 80 80"><path d="M40 8 L43 29 L59 17 L50 37 L74 42 L50 46 L61 66 L43 54 L37 75 L34 52 L14 63 L26 45 L6 37 L29 35 L20 14 L36 28 Z" /></svg>
    </div>
  </div>
</template>

<style scoped>
.margin-notes { display: none; position: absolute; inset: 0; overflow: clip; container: page-margins / size; pointer-events: none; user-select: none; }
.rail { position: absolute; top: 0; bottom: 0; width: 134px; color: var(--mute); }
.rail-left { left: max(26px, calc((100% - var(--page-width)) / 4 - 67px)); }
.rail-right { right: max(26px, calc((100% - var(--page-width)) / 4 - 67px)); }
.binding { display: flex; flex-direction: column; gap: 22px; position: absolute; top: 45px; left: -8px; }
.binding i { width: 17px; height: 7px; border: 1px solid var(--hairline); border-radius: 100%; rotate: -18deg; }
.edition { writing-mode: vertical-rl; font-size: 10px; letter-spacing: 3px; position: absolute; left: 22px; top: 45px; opacity: .75; }
.curiosity { position: absolute; top: 240px; left: 12px; rotate: -10deg; color: var(--ab); }
.curiosity > span { font-size: 28px; line-height: 1.5; }
svg { fill: none; stroke: currentColor; stroke-width: 2; stroke-linecap: round; stroke-linejoin: round; }
.curiosity svg { display: block; width: 88px; height: 40px; margin: 6px 0 0 -12px; }
.scribble { position: absolute; top: 665px; left: 8px; font-size: 24px; line-height: 1.5; rotate: -8deg; }
.scribble > span { text-decoration: underline; text-decoration-color: var(--ap); text-underline-offset: 7px; }
.margin-star { width: 32px; height: 32px; margin: 18px 0 0 45px; color: var(--ap); display: block; rotate: 13deg; }
.chapter-mark { position: absolute; top: 1150px; left: 28px; display: grid; justify-items: center; gap: 20px; font-size: 10px; letter-spacing: 2px; writing-mode: vertical-rl; opacity: .7; }
.chapter-mark i { width: 1px; height: 80px; background: var(--hairline); }
.round-stamp { position: absolute; top: 90px; right: 6px; width: 96px; height: 96px; border: 2px solid currentColor; outline: 1px dashed currentColor; outline-offset: -7px; border-radius: 50%; rotate: 12deg; color: var(--ap); display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 1px; opacity: .8; }
.round-stamp span { font-size: 14px; }.round-stamp b { font-size: 25px; line-height: 1.1; }
.note { position: absolute; top: 365px; right: -2px; font-size: 24px; line-height: 1.6; rotate: 7deg; }
.note > span { color: var(--mute); }.note svg { display: block; width: 90px; height: 60px; margin-top: 8px; color: var(--ab); }
.paper-label { position: absolute; top: 785px; right: 10px; padding: 10px 12px; border: 2px solid var(--line); background: var(--soft); box-shadow: 3px 3px 0 var(--shd); color: var(--ink); rotate: 8deg; font-size: 17px; line-height: 1.8; }
.paper-label::before { content: ''; position: absolute; width: 36px; height: 13px; background: var(--tape2); top: -8px; left: 28px; rotate: -15deg; }.paper-label > span { color: var(--mute); }
.spark { position: absolute; top: 1180px; right: 25px; width: 68px; height: 68px; color: var(--ag); rotate: -12deg; opacity: .65; }
@media (min-width: 1560px) { .margin-notes { display: block; } }
@media (min-width: 1680px) and (max-width: 1739px) { .rail { scale: .88; transform-origin: top center; } }
/* The absolute canvas inherits the page height without affecting content or the sticky TOC. */
@container page-margins (max-height: 1369px) { .chapter-mark { display: none; } }
@container page-margins (max-height: 1279px) { .spark { display: none; } }
@container page-margins (max-height: 909px) { .paper-label { display: none; } }
@container page-margins (max-height: 819px) { .scribble { display: none; } }
@container page-margins (max-height: 559px) { .note { display: none; } }
@container page-margins (max-height: 409px) { .curiosity { display: none; } }
</style>
