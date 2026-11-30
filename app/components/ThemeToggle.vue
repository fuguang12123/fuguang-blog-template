<!--
  Light/dark switch. The new theme is revealed as a circle growing from the click point
  (View Transitions API); browsers without it, or with reduced motion, just switch.
  Which knob icon shows is decided by CSS on html.dark, so SSR and hydration always agree.
-->
<script setup lang="ts">
const colorMode = useColorMode()
const { reduced } = useMotionPreference()
let transition: ViewTransition | undefined

function clearTransition() {
  transition = undefined
  document.documentElement.classList.remove('vt-theme')
  for (const property of ['--tx', '--ty', '--tr']) document.documentElement.style.removeProperty(property)
}

function toggle(e: MouseEvent) {
  if (transition) return
  const next = colorMode.value === 'dark' ? 'light' : 'dark'
  const apply = async () => {
    colorMode.preference = next
    await nextTick()
  }
  if (!document.startViewTransition || reduced.value || e.detail === 0) {
    void apply()
    return
  }
  const root = document.documentElement
  const box = (e.currentTarget as HTMLElement).getBoundingClientRect()
  const x = e.clientX || box.left + box.width / 2
  const y = e.clientY || box.top + box.height / 2
  root.style.setProperty('--tx', `${x}px`)
  root.style.setProperty('--ty', `${y}px`)
  root.style.setProperty('--tr', `${Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y))}px`)
  root.classList.add('vt-theme')
  try {
    transition = document.startViewTransition(apply)
    transition.finished.then(clearTransition, clearTransition)
  } catch {
    clearTransition()
    void apply()
  }
}
watch(reduced, (value) => { if (value) transition?.skipTransition() })
const removeGuard = useRouter().beforeEach(() => { transition?.skipTransition() })
onBeforeUnmount(() => { removeGuard(); transition?.skipTransition(); clearTransition() })
</script>

<template>
  <button class="tt" type="button" aria-label="切换亮色 / 暗色" title="切换亮色 / 暗色" @click="toggle">
    <svg class="ico sun" width="16" height="16" viewBox="0 0 24 24" aria-hidden="true">
      <circle class="ic" cx="12" cy="12" r="4" />
      <path class="ic" d="M12 2v2M12 20v2M2 12h2M20 12h2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" />
    </svg>
    <svg class="ico moon" width="16" height="16" viewBox="0 0 24 24" aria-hidden="true">
      <path class="ic" d="M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5z" />
    </svg>
    <span class="knob" aria-hidden="true">
      <svg class="k-sun" width="14" height="14" viewBox="0 0 24 24"><circle class="icf" cx="12" cy="12" r="5" /></svg>
      <svg class="k-moon" width="14" height="14" viewBox="0 0 24 24"><path class="icf" d="M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5z" /></svg>
    </span>
  </button>
</template>

<style scoped>
.tt {
  position: relative; display: inline-flex; align-items: center; flex: none;
  width: 84px; height: 44px; padding: 0;
  border: 3px solid var(--line); border-radius: 999px; background: var(--card);
  box-shadow: 3px 3px 0 var(--shd); cursor: pointer; transition: transform var(--motion-press) var(--ease-ui);
}
@media (hover: hover) and (pointer: fine) {
  .tt:hover:not(:active) { transform: translate(-2px, -2px); box-shadow: 5px 5px 0 var(--shd); }
}
.tt:active { transform: translate(3px, 3px); box-shadow: 0 0 0 var(--shd); }
.ico { position: absolute; top: 50%; margin-top: -8px; color: var(--ink); opacity: .45; }
.sun { left: 9px; }
.moon { right: 9px; }
.knob {
  position: absolute; top: 3px; left: 3px; width: 32px; height: 32px;
  display: flex; align-items: center; justify-content: center;
  border: 3px solid var(--line); border-radius: 50%; background: var(--ay); color: var(--onA);
  transition: transform 220ms var(--ease-ui), background 200ms ease;
}
.k-moon { display: none; }
html.dark .knob { transform: translateX(40px); background: var(--ab); color: var(--onB); }
html.dark .k-sun { display: none; }
html.dark .k-moon { display: block; }
</style>
