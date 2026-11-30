<script setup lang="ts">
definePageMeta({ layout: 'admin', middleware: 'admin' })
if (!useRuntimeConfig().public.applicationBoard) throw createError({ statusCode: 404, statusMessage: '投递看板暂未开放' })
useSeoMeta({ title: '投递管理' })
const page = ref(1), query = ref(''), search = ref('')
const { data, error: listError, refresh } = await useFetch('/api/admin/applications', { query: { page, q: query }, key: 'admin-applications' })
type Row = NonNullable<typeof data.value>['items'][number]
type EventRow = { id: number; applicationId: number; kind: keyof typeof APPLICATION_EVENT_KINDS; title: string; startsAt: string; status: 'scheduled' | 'done' | 'cancelled'; notes: string }
const editingId = ref<number | null>(null), busy = ref(false), message = ref(''), error = ref('')
const defaults = () => ({ company: '', anonymousName: '某公司', role: '', channel: '', stage: 0, boardColumn: 'applied' as ApplicationColumn, result: 'active' as ApplicationResult, visibility: 'anonymous' as ApplicationVisibility, appliedAt: shanghaiToday(), notes: '' })
const form = reactive(defaults())
const events = ref<EventRow[]>([]), eventId = ref<number | null>(null)
const eventDefaults = () => ({ kind: 'interview' as keyof typeof APPLICATION_EVENT_KINDS, title: '', startsAt: '', status: 'scheduled' as EventRow['status'], notes: '' })
const eventForm = reactive(eventDefaults())
function reset() { editingId.value = null; Object.assign(form, defaults()); events.value = []; eventId.value = null; Object.assign(eventForm, eventDefaults()); error.value = ''; message.value = '' }
async function loadEvents() { if (editingId.value) events.value = await $fetch<EventRow[]>('/api/admin/application-events', { query: { applicationId: editingId.value } }) }
async function edit(row: Row) {
  editingId.value = row.id
  Object.assign(form, { company: row.company, anonymousName: row.anonymousName, role: row.role, channel: row.channel, stage: row.stage, boardColumn: row.boardColumn, result: row.result, visibility: row.visibility, appliedAt: row.appliedAt, notes: row.notes })
  eventId.value = null; Object.assign(eventForm, eventDefaults()); error.value = ''; message.value = ''
  try { await loadEvents() } catch { error.value = '日程没加载出来，再点一次编辑试试吧' }
}
function failure(caught: unknown) { error.value = (caught as { data?: { statusMessage?: string } }).data?.statusMessage ?? '刚才没保存成功，再试一次吧' }
async function save() {
  if (busy.value) return
  busy.value = true; error.value = ''; message.value = ''
  try {
    const row = editingId.value ? await $fetch(`/api/admin/applications/${editingId.value}`, { method: 'PUT', body: form }) : await $fetch('/api/admin/applications', { method: 'POST', body: form })
    editingId.value = row.id; form.boardColumn = row.boardColumn; message.value = '投递已保存'; await refresh()
  } catch (caught) { failure(caught) } finally { busy.value = false }
}
async function advance(row: Row) {
  if (busy.value) return
  busy.value = true; error.value = ''
  try {
    const updated = await $fetch(`/api/admin/applications/${row.id}/advance`, { method: 'POST', body: { expectedStage: row.stage } })
    if (editingId.value === row.id) { form.stage = updated.stage; form.boardColumn = updated.boardColumn }
    message.value = `已推进到${APPLICATION_STAGES[updated.stage]}`; await refresh()
  } catch (caught) { failure(caught); await refresh() } finally { busy.value = false }
}
async function remove(row: Row) {
  if (busy.value || !window.confirm(`删除「${row.company} · ${row.role}」及关联日程？删除后不能恢复。`)) return
  busy.value = true
  try { await $fetch(`/api/admin/applications/${row.id}`, { method: 'DELETE' }); if (editingId.value === row.id) reset(); await refresh() } catch (caught) { failure(caught) } finally { busy.value = false }
}
function editEvent(event: EventRow) { eventId.value = event.id; Object.assign(eventForm, { ...event, startsAt: shanghaiDateTime(event.startsAt).replace(' ', 'T') }) }
async function saveEvent() {
  if (!editingId.value || busy.value) return
  busy.value = true; error.value = ''
  try {
    const local = eventForm.startsAt.length === 16 ? `${eventForm.startsAt}:00` : eventForm.startsAt
    const body = { ...eventForm, applicationId: editingId.value, startsAt: new Date(`${local}+08:00`).toISOString() }
    if (eventId.value) await $fetch(`/api/admin/application-events/${eventId.value}`, { method: 'PUT', body })
    else await $fetch('/api/admin/application-events', { method: 'POST', body })
    eventId.value = null; Object.assign(eventForm, eventDefaults()); await loadEvents(); message.value = '日程已保存'
  } catch (caught) { failure(caught) } finally { busy.value = false }
}
async function eventStatus(event: EventRow, status: EventRow['status']) {
  if (busy.value) return
  busy.value = true
  try { await $fetch(`/api/admin/application-events/${event.id}`, { method: 'PUT', body: { ...event, status } }); await loadEvents(); message.value = '日程已更新' } catch (caught) { failure(caught) } finally { busy.value = false }
}
watch(() => form.stage, (stage) => { if (stage === 5) form.boardColumn = 'offer'; else if (form.boardColumn === 'offer') form.boardColumn = stage ? 'interview' : 'applied' })
</script>
<template>
  <section class="sec">
    <div class="heading"><div><span class="tagl wob">只给自己看的工作台</span><h1 class="h2 disp">投递管理<DoodleUnderline class="bc draw" /></h1></div><NuxtLink to="/stage" class="btn sm wob">看看公开看板 ↗</NuxtLink><button class="btn y wob" type="button" :disabled="busy" @click="reset">＋ 新投递</button></div>
    <p v-if="message" role="status" class="notice">{{ message }}</p><p v-if="error" role="alert" class="notice error">{{ error }}</p>
    <div class="workspace">
      <div>
        <form class="search" @submit.prevent="query = search; page = 1"><input v-model="search" class="inp" aria-label="搜索公司或岗位" placeholder="搜索公司或岗位" maxlength="100" /><button class="btn sm wob" type="submit">搜索</button></form>
        <div v-if="listError" role="status"><p>投递暂时没加载出来。</p><button class="btn sm wob" @click="() => refresh()">再试一次</button></div>
        <div class="records"><article v-for="row in data?.items" :key="row.id" class="record bx w"><div class="record-title"><h2 class="kl">{{ row.company }}</h2><span class="tag wob">{{ APPLICATION_VISIBILITY[row.visibility] }}</span></div><p>{{ row.role }} · {{ APPLICATION_STAGES[row.stage] }} · {{ APPLICATION_RESULTS[row.result] }}</p><div class="meta">{{ row.appliedAt }} · {{ row.channel || '未记录渠道' }} · {{ APPLICATION_COLUMNS.find(c => c.key === row.boardColumn)?.label }}</div><div class="actions"><button class="btn sm wob" :disabled="busy" @click="edit(row)">编辑 / 日程</button><button v-if="row.result === 'active' && row.stage < 5" class="btn sm g wob2" :disabled="busy" @click="advance(row)">推进到{{ APPLICATION_STAGES[row.stage + 1] }} →</button><button class="btn sm p wob" :disabled="busy" @click="remove(row)">删除</button></div></article><p v-if="!listError && !data?.items.length" class="hand empty">从第一条投递开始，慢慢记录。</p></div>
        <nav v-if="data && data.total > 20" class="pager" aria-label="投递翻页"><button class="btn sm wob" :disabled="page <= 1" @click="page--">上一页</button><span>{{ page }} / {{ Math.ceil(data.total / 20) }}</span><button class="btn sm wob" :disabled="page * 20 >= data.total" @click="page++">下一页</button></nav>
      </div>
      <div class="editor">
        <form class="bx w edit-form" @submit.prevent="save"><h2 class="kl">{{ editingId ? '编辑投递' : '记一条新投递' }}</h2><label>公司名（仅公开时展示）<input v-model="form.company" class="inp" required maxlength="100" /></label><label>岗位（前台可见）<input v-model="form.role" class="inp" required maxlength="80" /></label><div class="two"><label>公开程度<select v-model="form.visibility" class="inp"><option v-for="(label, key) in APPLICATION_VISIBILITY" :key="key" :value="key">{{ label }}</option></select></label><label>匿名名称<input v-model="form.anonymousName" class="inp" required maxlength="30" /></label></div><p class="hint">匿名只显示匿名名称；隐藏不参与公开统计、卡片和日程。渠道与备注始终只在后台。</p><div class="two"><label>最高阶段<select v-model.number="form.stage" class="inp"><option v-for="(label, index) in APPLICATION_STAGES" :key="index" :value="index">{{ label }}</option></select></label><label>看板列<select v-model="form.boardColumn" class="inp"><option v-for="column in APPLICATION_COLUMNS" :key="column.key" :value="column.key" :disabled="column.key === 'offer' && form.stage !== 5">{{ column.label }}</option></select></label></div><div class="two"><label>投递日期<input v-model="form.appliedAt" type="date" class="inp" required /></label><label>结果<select v-model="form.result" class="inp"><option v-for="(label, key) in APPLICATION_RESULTS" :key="key" :value="key">{{ label }}</option></select></label></div><label>渠道（私有）<input v-model="form.channel" class="inp" maxlength="100" /></label><label>备注（私有）<textarea v-model="form.notes" class="inp" rows="4" maxlength="10000" /></label><button class="btn y wob" type="submit" :disabled="busy">{{ busy ? '保存中…' : '保存投递' }}</button></form>
        <section v-if="editingId" class="bx w event-panel"><h2 class="kl">关联日程</h2><div v-for="event in events" :key="event.id" class="event"><b>{{ event.title || APPLICATION_EVENT_KINDS[event.kind] }}</b><time>{{ shanghaiDateTime(event.startsAt) }}（北京时间）</time><span>{{ { scheduled: '待进行', done: '已完成', cancelled: '已取消' }[event.status] }}</span><div class="actions"><button class="btn sm wob" :disabled="busy" @click="editEvent(event)">修改</button><button v-if="event.status === 'scheduled'" class="btn sm g wob" :disabled="busy" @click="eventStatus(event, 'done')">完成</button><button v-if="event.status === 'scheduled'" class="btn sm wob" :disabled="busy" @click="eventStatus(event, 'cancelled')">取消</button></div></div><p v-if="!events.length" class="hint">暂时没有安排。</p><form class="event-form" @submit.prevent="saveEvent"><h3>{{ eventId ? '修改日程' : '新增日程' }}</h3><label>类型<select v-model="eventForm.kind" class="inp"><option v-for="(label, key) in APPLICATION_EVENT_KINDS" :key="key" :value="key">{{ label }}</option></select></label><label>开始时间（北京时间）<input v-model="eventForm.startsAt" class="inp" type="datetime-local" required /></label><label>日程标题（私有）<input v-model="eventForm.title" class="inp" maxlength="120" /></label><label>日程备注（私有）<textarea v-model="eventForm.notes" class="inp" maxlength="5000" rows="2" /></label><div class="actions"><button class="btn sm y wob" :disabled="busy" type="submit">保存日程</button><button v-if="eventId" class="btn sm wob" type="button" @click="eventId = null; Object.assign(eventForm, eventDefaults())">改为新增</button></div></form></section>
      </div>
    </div>
  </section>
</template>
<style scoped>
.heading { display: flex; align-items: center; gap: 14px; flex-wrap: wrap; margin-bottom: 28px; }.heading > div { flex: 1; }.heading .h2 { margin-top: 12px; }.workspace { display: grid; grid-template-columns: minmax(0, 1.2fr) minmax(340px, 1fr); gap: 30px; align-items: start; }.search { display: flex; gap: 10px; margin-bottom: 18px; }.search input { min-width: 0; }.records, .editor { display: grid; gap: 18px; }.record { padding: 20px; }.record-title { display: flex; gap: 12px; justify-content: space-between; align-items: baseline; }.record h2 { font-size: 24px; margin: 0; overflow-wrap: anywhere; }.record p { margin: 12px 0 8px; font-size: 13px; }.actions { display: flex; gap: 8px; flex-wrap: wrap; margin-top: 16px; }.edit-form, .event-panel { padding: 24px; }.edit-form, .event-form { display: grid; gap: 16px; }.edit-form h2, .event-panel h2 { margin: 0 0 8px; font-size: 25px; }label { display: grid; gap: 7px; font-size: 13px; font-weight: 700; min-width: 0; }label .inp { width: 100%; min-width: 0; }textarea { resize: vertical; }.two { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 12px; }.hint { color: var(--mute); font-size: 12px; line-height: 1.8; margin: 0; }.notice { padding: 12px 18px; border: 2px solid var(--line); background: var(--sg); }.notice.error { background: var(--sp); }.event { padding: 14px 0; border-bottom: 1px dashed var(--hairline); display: grid; gap: 6px; font-size: 12px; }.event .actions { margin-top: 5px; }.event-form { margin-top: 20px; }.pager { display: flex; align-items: center; justify-content: center; gap: 14px; margin-top: 20px; }.empty { font-size: 26px; color: var(--mute); }
@media (max-width: 900px) { .workspace { grid-template-columns: minmax(0, 1fr); }.editor { order: -1; } }
@media (max-width: 450px) { .two { grid-template-columns: minmax(0, 1fr); }.edit-form, .event-panel { padding: 18px; } }
.search button { flex: none; }
@media (max-width: 700px) { .heading > div { flex-basis: 100%; } }
</style>
