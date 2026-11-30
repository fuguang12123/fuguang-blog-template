<script setup lang="ts">
const props = defineProps<{ counts: number[]; compact?: boolean }>()
const steps = computed(() => APPLICATION_STAGES.map((label, index) => {
  const count = props.counts[index] ?? 0, previous = props.counts[index - 1] ?? 0
  return { label, count, width: count / Math.max(1, props.counts[0] ?? 0) * 100, rate: index && previous ? `${Math.round(count / previous * 100)}%` : '—' }
}))
</script>
<template>
  <div class="funnel" :class="{ compact }" aria-label="投递漏斗">
    <div v-for="step in steps" :key="step.label" class="step">
      <span class="label">{{ step.label }}</span><div class="track" aria-hidden="true"><i :style="{ width: `${step.width}%` }" /></div><b class="mono">{{ step.count }}</b><span v-if="!compact" class="rate mono">{{ step.rate }}</span>
    </div>
  </div>
</template>
<style scoped>
.funnel { display: grid; gap: 14px; }.step { display: grid; grid-template-columns: 90px minmax(0, 1fr) 34px 48px; align-items: center; gap: 12px; font-size: 13px; }.track { height: 24px; background: var(--soft); border: 1px solid var(--hairline); overflow: hidden; border-radius: 5px 9px 6px 3px; }.track i { display: block; height: 100%; background: var(--ag); }.step:nth-child(2n) .track i { background: var(--ay); }.step b { text-align: right; }.rate { text-align: right; color: var(--mute); font-size: 11px; }.compact { display: grid; grid-template-columns: repeat(6, minmax(0, 1fr)); gap: 6px; margin: 20px 0 12px; }.compact .step { display: flex; flex-direction: column-reverse; gap: 8px; border: 1px solid var(--hairline); padding: 12px 3px; border-radius: var(--r-sm); background: var(--soft); }.compact .label { font-size: 10px; text-align: center; min-height: 28px; }.compact b { font-family: var(--f-display); font-size: 25px; }.compact .track { display: none; }
@media (max-width: 640px) { .step { grid-template-columns: 78px minmax(0, 1fr) 26px 42px; gap: 8px; font-size: 12px; }.compact b { font-size: 21px; } }
</style>
