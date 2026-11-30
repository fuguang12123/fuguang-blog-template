<script setup lang="ts">
import type { StagePrivateRow } from '../../../shared/types/stage-private'
const emit = defineEmits<{ change: [rows: StagePrivateRow[]] }>()
const dialog = ref<HTMLDialogElement>(), passwordInput = ref<HTMLInputElement>()
const password = ref(''), message = ref(''), busy = ref(false), unlocked = ref(false)
const rows = ref<StagePrivateRow[]>([]), expiresAt = ref(0)
let generation = 0, controller: AbortController | undefined, timer: ReturnType<typeof setInterval> | undefined
let returnFocus: HTMLElement | null = null
function clearView() {
  generation++; controller?.abort(); rows.value = []; unlocked.value = false; expiresAt.value = 0
  emit('change', [])
}
async function lock() {
  clearView()
  try { await $fetch('/api/stage-access/lock', { method: 'POST', body: {} }) } catch { /* Clear memory even offline. */ }
}
function openDialog() {
  returnFocus = document.activeElement as HTMLElement
  message.value = ''; password.value = ''; dialog.value?.showModal()
  nextTick(() => passwordInput.value?.focus())
}
function closeDialog() {
  password.value = ''; dialog.value?.close(); returnFocus?.focus(); void lock()
}
async function unlock() {
  if (busy.value) return
  busy.value = true; message.value = ''
  const current = ++generation
  try {
    const session = await $fetch('/api/stage-access/unlock', { method: 'POST', body: { password: password.value } })
    password.value = ''
    if (current !== generation) { await $fetch('/api/stage-access/lock', { method: 'POST', body: {} }); return }
    controller = new AbortController()
    const records: StagePrivateRow[] = []
    for (let page = 1; ; page++) {
      const result = await $fetch('/api/stage-private', { query: { page }, signal: controller.signal })
      if (current !== generation) return
      records.push(...result.items)
      if (!result.hasMore) break
    }
    if (current !== generation) return
    rows.value = records; unlocked.value = true; expiresAt.value = session.expiresAt
    emit('change', records); dialog.value?.close(); returnFocus?.focus()
  } catch (err) {
    if (current !== generation) return
    const status = (err as { statusCode?: number }).statusCode
    message.value = status === 403 ? '请通过安全入口打开此页后查看真实信息。'
      : status === 401 ? '口令不正确，请再检查一下。' : status === 429 ? '尝试次数较多，请稍后再试。' : '私密查看暂时不可用，请稍后重试。'
    await lock()
  } finally { busy.value = false; password.value = '' }
}
function onVisibility() { if (document.hidden && (unlocked.value || busy.value)) { closeDialog(); void lock() } }
onMounted(() => {
  document.addEventListener('visibilitychange', onVisibility)
  timer = setInterval(() => { if (unlocked.value && Date.now() >= expiresAt.value) void lock() }, 1000)
})
onBeforeUnmount(() => { document.removeEventListener('visibilitychange', onVisibility); clearInterval(timer); void lock() })
</script>
<template>
  <div class="private-tools">
    <span class="pill" role="status">{{ unlocked ? '私密查看中' : '匿名展示' }}</span>
    <button v-if="!unlocked" class="btn sm wob" @click="openDialog">查看真实信息</button>
    <button v-else class="btn sm wob" @click="lock">恢复匿名</button>
    <span v-if="unlocked" class="privacy-hint">仅当前会话可见 · 离开此标签页自动恢复匿名</span>
  </div>
  <dialog ref="dialog" class="private-dialog bx w" aria-labelledby="private-title" @cancel.prevent="closeDialog">
    <form @submit.prevent="unlock">
      <div class="dialog-heading"><h2 id="private-title" class="kl">查看真实投递</h2><button type="button" class="btn sm" aria-label="关闭" @click="closeDialog">×</button></div>
      <p>输入查看口令，打开公司、岗位和完整进度。</p>
      <label for="stage-password">查看口令</label>
      <input id="stage-password" ref="passwordInput" v-model="password" class="inp" type="password" autocomplete="current-password" maxlength="256" required :disabled="busy">
      <p class="dialog-error" role="alert">{{ message }}</p>
      <button class="btn wob" type="submit" :disabled="busy">{{ busy ? '正在验证…' : '解锁查看' }}</button>
      <p class="privacy-hint">退出或两小时后恢复匿名。查看口令不授予编辑权限。</p>
    </form>
  </dialog>
  <section v-if="unlocked" class="private-records bx w" aria-label="完整私密投递记录">
    <div class="record-heading"><h2 class="kl">完整投递记录</h2><span>{{ rows.length }} 条 · 包含已结束流程</span></div>
    <article v-for="row in rows" :key="row.id" class="private-record">
      <template v-if="row.detail">
        <div class="record-heading"><h3>{{ row.detail.company }}</h3><b>{{ row.detail.status }}</b></div>
        <p>{{ row.detail.role }}</p><p>{{ row.detail.nextStep }}</p>
        <dl>
          <template v-if="row.detail.startsAt"><dt>安排开始</dt><dd>{{ shanghaiDateTime(row.detail.startsAt) }}</dd></template>
          <template v-if="row.detail.deadline"><dt>截止／建议时间</dt><dd>{{ shanghaiDateTime(row.detail.deadline) }}</dd></template>
          <dt>时限性质</dt><dd>{{ row.detail.timeKind || '未给定' }}</dd>
          <dt>首次通知记录日</dt><dd>{{ row.detail.recordDate }}（不代表实际投递日）</dd>
        </dl>
      </template>
      <template v-else><h3>{{ row.alias }}</h3><p>真实资料尚未同步。</p></template>
    </article>
    <p v-if="!rows.length">暂时没有投递记录。</p>
  </section>
</template>
<style scoped>
.private-tools { display: flex; flex-wrap: wrap; align-items: center; gap: 12px; margin: 0 0 24px; }.privacy-hint { color: var(--mute); font-size: 12px; line-height: 1.8; }
.private-dialog { width: min(440px, calc(100% - 36px)); max-height: 85dvh; overflow: auto; padding: 24px; color: var(--ink); background: var(--card); }.private-dialog::backdrop { background: rgb(0 0 0 / 55%); }
.dialog-heading, .record-heading { display: flex; justify-content: space-between; align-items: center; gap: 14px; flex-wrap: wrap; }.dialog-heading h2, .record-heading h2 { margin: 0; }.private-dialog label { display: block; margin: 20px 0 8px; }.private-dialog input { width: 100%; }
.dialog-error { min-height: 24px; font-size: 13px; }.private-records { padding: 24px; margin-bottom: 28px; }.record-heading > span { font-size: 12px; color: var(--mute); }
.private-record { padding: 20px 0; border-top: 1px dashed var(--hairline); overflow-wrap: anywhere; }.private-record:first-of-type { margin-top: 22px; }.private-record h3 { margin: 0; font-size: 18px; }.private-record p { font-size: 14px; line-height: 1.8; }
.private-record dl { display: grid; grid-template-columns: 115px minmax(0, 1fr); gap: 8px 12px; font-size: 12px; line-height: 1.8; }.private-record dt { color: var(--mute); }.private-record dd { margin: 0; }
@media (max-width: 600px) { .private-records { padding: 18px; }.private-record dl { grid-template-columns: minmax(0, 1fr); gap: 4px; }.private-record dd { margin-bottom: 8px; } }
</style>
