<!-- Hand-drawn underline. Place inside a position:relative parent. -->
<script setup lang="ts">
defineProps<{ variant?: 'a' | 'b' }>()
</script>

<template>
  <svg class="dd" viewBox="0 0 160 16" preserveAspectRatio="none" aria-hidden="true">
    <path v-if="variant === 'b'" d="M3 9 C 40 14, 70 3, 100 9 S 145 12, 157 7" />
    <path v-else d="M3 10 C 30 3, 60 14, 90 8 S 140 5, 157 10" />
  </svg>
</template>
