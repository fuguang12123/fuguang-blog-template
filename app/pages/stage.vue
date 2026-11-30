<script setup lang="ts">
import type { StagePrivateRow } from '../../shared/types/stage-private'
const { stage } = useAppConfig()
if (!useRuntimeConfig().public.applicationBoard) throw createError({ statusCode: 404, statusMessage: '投递看板暂未开放' })
useSeoMeta({ title: stage.title, description: '记录正在进行的投递、阶段和接下来的安排。' })
const { data, error, refresh } = await useFetch('/api/stage', { key: 'stage-summary' })
const privateRows = ref<StagePrivateRow[]>([])
const privateDetails = computed(() => new Map(privateRows.value.map((r) => [r.id, r.detail])))
const companyName = (id: number, fallback: string) => privateDetails.value.get(id)?.company ?? fallback
const roleName = (id: number, fallback: string) => privateDetails.value.get(id)?.role ?? fallback
const eventCompany = (alias: string) => privateRows.value.find((r) => r.alias === alias)?.detail?.company ?? alias
</script>
<template>
  <section class="wrap sec">
    <PageMasthead eyebrow="当前阶段 / 正在进行" :title="stage.title" note="一步一步，继续向前。" />
    <p class="intro">记录投递，也记录成长。公司默认匿名，私有记录不对外展示。</p>
    <StagePrivateView @change="privateRows = $event" />
    <div v-if="error" class="bx w error" role="status"><p>看板暂时没加载出来。</p><button class="btn sm wob" @click="() => refresh()">再试一次</button></div>
    <template v-else-if="data">
      <div class="panel bx w reveal">
        <div class="top-grid">
          <section><div class="subhead"><h2 class="kl">投递漏斗</h2><span>{{ data.total }} 条可展示投递</span></div><StageFunnel :counts="data.funnel" /><p class="hint">按到达本阶段或之后的记录累计；右侧是相对上一步的转化率。跳过环节进入后续阶段，也视为通过前序层级。</p></section>
          <section><div class="subhead"><h2 class="kl">接下来</h2><span>北京时间</span></div><div class="schedule"><div v-for="event in data.events" :key="event.id" class="ticket"><time class="mono" :datetime="event.startsAt">{{ shanghaiDateTime(event.startsAt) }}</time><b>{{ eventCompany(event.company) }}</b><span>{{ APPLICATION_EVENT_KINDS[event.kind] }}</span></div><p v-if="!data.events.length" class="empty hand">暂时没有新安排，留一点时间给自己。</p></div></section>
        </div>
        <div class="kanban" aria-label="投递看板">
          <section v-for="column in data.columns" :key="column.key" class="column"><h2 class="column-head kl"><span>{{ column.label }}</span><span class="mono">{{ column.total }}</span></h2><div v-for="item in column.items" :key="item.id" class="application-card"><h3 class="kl">{{ companyName(item.id, item.company) }}</h3><p>{{ roleName(item.id, item.role) }}</p><div class="card-meta"><span>{{ APPLICATION_STAGES[item.stage] }}</span><time :datetime="item.appliedAt">{{ item.appliedAt }}</time></div></div><p v-if="!column.total" class="column-empty">这里还空着 ✎</p><p v-if="column.total > column.items.length" class="column-empty">另有 {{ column.total - column.items.length }} 条记录，卡片按最近更新展示。</p></section>
        </div>
      </div>
      <p class="footnote">看板展示进行中的投递，已结束的投递仍计入漏斗。</p>
    </template>
  </section>
</template>
<style scoped>
.annotation { font-size: 25px; color: var(--mute); rotate: -3deg; }.intro { color: var(--mute); margin: -12px 0 28px; font-size: 14px; }.panel { padding: 32px; }.top-grid { display: grid; grid-template-columns: 1.15fr 1fr; gap: 48px; }.subhead { display: flex; justify-content: space-between; align-items: baseline; gap: 10px; margin-bottom: 22px; }.subhead h2 { margin: 0; font-size: 23px; }.subhead > span { font-size: 11px; color: var(--mute); }.hint { font-size: 11px; line-height: 1.9; color: var(--mute); margin: 18px 0 0; }.schedule { display: grid; gap: 12px; }.ticket { display: grid; grid-template-columns: 1fr auto; gap: 7px 12px; padding: 14px 18px; border: 2px solid var(--line); border-left: 6px solid var(--ab); border-radius: 3px 10px 5px 8px; background: var(--sb); }.ticket time { grid-column: 1 / -1; font-size: 12px; color: var(--mute); }.ticket > span { font-size: 12px; }.empty { font-size: 23px; color: var(--mute); }.kanban { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 18px; margin-top: 38px; padding-top: 30px; border-top: 1px dashed var(--hairline); }.column { min-width: 0; background: var(--soft); border: 2px solid var(--line); padding: 13px; border-radius: 10px 4px 12px 6px; }.column-head { display: flex; justify-content: space-between; font-size: 17px; margin: 0 0 15px; }.column-head .mono { font-size: 13px; }.application-card { background: var(--card); border: 2px solid var(--line); padding: 14px 12px; margin-bottom: 12px; box-shadow: 3px 3px 0 var(--shd); overflow-wrap: anywhere; }.application-card h3 { margin: 0 0 8px; font-size: 19px; }.application-card p { margin: 0 0 12px; font-size: 12px; }.card-meta { display: flex; justify-content: space-between; flex-wrap: wrap; gap: 8px; font-size: 10px; color: var(--mute); }.column-empty { color: var(--mute); font-size: 12px; }.footnote { font-size: 12px; color: var(--mute); display: flex; justify-content: space-between; gap: 14px; flex-wrap: wrap; margin-top: 20px; }.footnote a { text-decoration: underline; }.error { padding: 24px; }
@media (max-width: 1000px) { .top-grid { gap: 28px; }.kanban { grid-template-columns: repeat(2, minmax(0, 1fr)); } }
@media (max-width: 700px) { .top-grid { grid-template-columns: minmax(0, 1fr); }.panel { padding: 22px 16px; }.kanban { gap: 12px; }.column { padding: 10px; }.column-head { font-size: 15px; }.application-card { padding: 12px 9px; } }
@media (max-width: 390px) { .kanban { grid-template-columns: minmax(0, 1fr); } }
</style>
