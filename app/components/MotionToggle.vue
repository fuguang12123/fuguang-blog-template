<script setup lang="ts">
const { enabled, systemReduced, toggle } = useMotionPreference()
</script>

<template>
  <button class="motion-toggle" type="button" :aria-pressed="enabled" :title="systemReduced ? '已遵循系统减少动画设置' : '开启或关闭界面动效'" @click="toggle">
    <svg width="16" height="16" viewBox="0 0 24 24" class="ic" aria-hidden="true"><path d="M4 8h9M4 16h9M16 4l4 8-4 8" /></svg>
    {{ systemReduced ? '系统已减弱动效' : enabled ? '动效：开' : '动效：关' }}
  </button>
</template>

<style scoped>
.motion-toggle { display: inline-flex; align-items: center; justify-content: center; gap: 6px; min-height: 44px; padding: 0 10px; font-size: 12px; border: 1px solid var(--hairline); border-radius: var(--r-sm); background: var(--card); color: var(--mute); cursor: pointer; }
.motion-toggle:hover { color: var(--ink); border-color: var(--ink); }
</style>
