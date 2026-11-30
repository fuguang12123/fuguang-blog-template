<script setup lang="ts">
definePageMeta({ layout: 'admin', middleware: 'admin' })

type Form = {
  title: string
  slug: string
  summary: string
  category: string
  tags: string[]
  coverUrl: string | null
  mdSource: string
  status: 'draft' | 'published'
}

const route = useRoute()
const id = computed(() => (route.params.id === 'new' ? null : Number(route.params.id)))
const form = reactive<Form>({ title: '', slug: '', summary: '', category: '随笔', tags: [], coverUrl: null, mdSource: '', status: 'draft' })
const tagText = ref('')
const savedSnapshot = ref('')
const lastSaved = ref<Date | null>(null)
const error = ref('')
const saving = ref(false)

if (id.value) {
  const post = await $fetch<Form & { updatedAt: string }>(`/api/admin/posts/${id.value}`).catch(() => null)
  if (!post) throw createError({ statusCode: 404, statusMessage: '没有这篇文章', fatal: true })
  Object.assign(form, { title: post.title, slug: post.slug, summary: post.summary, category: post.category, tags: post.tags, coverUrl: post.coverUrl, mdSource: post.mdSource, status: post.status })
  lastSaved.value = new Date(post.updatedAt)
}
tagText.value = form.tags.join(', ')
const snapshot = () => JSON.stringify({ ...form, tags: parseTags(tagText.value) })
savedSnapshot.value = snapshot()
const dirty = computed(() => snapshot() !== savedSnapshot.value)

useSeoMeta({ title: () => (id.value ? `编辑：${form.title || '无标题'}` : '写新文章') })

function parseTags(s: string) {
  return [...new Set(s.split(/[,，\s]+/).map((t) => t.replace(/^#/, '').trim()).filter(Boolean))].slice(0, 10)
}

// ---------- live preview (debounced) ----------
const preview = ref('')
const previewMeta = ref({ readingMinutes: 1, headings: 0 })
let timer: ReturnType<typeof setTimeout> | undefined
async function renderPreview() {
  const res = await $fetch('/api/admin/preview', { method: 'POST', body: { mdSource: form.mdSource } }).catch(() => null)
  if (res) {
    preview.value = res.html
    previewMeta.value = { readingMinutes: res.readingMinutes, headings: res.toc.length }
  }
}
watch(() => form.mdSource, () => {
  clearTimeout(timer)
  timer = setTimeout(renderPreview, 350)
})
onMounted(renderPreview)

// ---------- save ----------
async function save(status?: Form['status']) {
  if (saving.value) return
  if (status) form.status = status
  error.value = ''
  if (!form.title.trim()) {
    error.value = '先写个标题吧'
    return
  }
  saving.value = true
  const body = { ...form, tags: parseTags(tagText.value), coverUrl: form.coverUrl || null }
  try {
    if (id.value) {
      const res = await $fetch<{ slug: string }>(`/api/admin/posts/${id.value}`, { method: 'PUT', body })
      form.slug = res.slug
    } else {
      const res = await $fetch<{ id: number; slug: string }>('/api/admin/posts', { method: 'POST', body })
      form.slug = res.slug
      savedSnapshot.value = snapshot()
      await navigateTo(`/admin/edit/${res.id}`, { replace: true })
    }
    tagText.value = parseTags(tagText.value).join(', ')
    savedSnapshot.value = snapshot()
    lastSaved.value = new Date()
  } catch (e) {
    const err = e as { data?: { statusMessage?: string; data?: { issues?: { message: string }[] } } }
    error.value = err.data?.data?.issues?.[0]?.message ?? err.data?.statusMessage ?? '保存失败'
  } finally {
    saving.value = false
  }
}

async function remove() {
  if (!id.value || !window.confirm(`删除「${form.title}」？删除后不能恢复。`)) return
  await $fetch(`/api/admin/posts/${id.value}`, { method: 'DELETE' })
  savedSnapshot.value = snapshot()
  await navigateTo('/admin')
}

// ---------- uploads: button, paste, drag & drop ----------
const editor = ref<HTMLTextAreaElement>()
const uploading = ref(0)

function insertAtCursor(text: string) {
  const el = editor.value
  if (!el) {
    form.mdSource += `\n${text}\n`
    return
  }
  const { selectionStart: s, selectionEnd: e } = el
  const before = form.mdSource.slice(0, s)
  // Keep the inserted block in its own paragraph.
  const pad = !before || before.endsWith('\n\n') ? '' : before.endsWith('\n') ? '\n' : '\n\n'
  const insert = `${pad}${text}\n\n`
  form.mdSource = before + insert + form.mdSource.slice(e)
  nextTick(() => {
    el.focus()
    el.selectionStart = el.selectionEnd = s + insert.length
  })
}

async function upload(file: File) {
  const fd = new FormData()
  fd.append('file', file)
  uploading.value++
  try {
    return await $fetch<{ url: string; markdown: string; kind: string }>('/api/admin/upload', { method: 'POST', body: fd })
  } catch (e) {
    error.value = (e as { data?: { statusMessage?: string } }).data?.statusMessage ?? `上传失败：${file.name}`
    return null
  } finally {
    uploading.value--
  }
}

async function uploadMany(files: Iterable<File>) {
  for (const f of files) {
    const res = await upload(f)
    if (res) insertAtCursor(res.markdown)
  }
}

function onPick(e: Event) {
  const input = e.target as HTMLInputElement
  if (input.files) uploadMany(input.files)
  input.value = ''
}
function onPaste(e: ClipboardEvent) {
  const files = [...(e.clipboardData?.files ?? [])]
  if (files.length) {
    e.preventDefault()
    uploadMany(files)
  }
}
function onDrop(e: DragEvent) {
  const files = [...(e.dataTransfer?.files ?? [])]
  if (files.length) uploadMany(files)
}
async function onCover(e: Event) {
  const input = e.target as HTMLInputElement
  const file = input.files?.[0]
  input.value = ''
  if (!file) return
  const res = await upload(file)
  if (res?.kind === 'image') form.coverUrl = res.url
}

// ---------- keyboard + leave guard ----------
function onKey(e: KeyboardEvent) {
  if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 's') {
    e.preventDefault()
    save()
  }
}
function onBeforeUnload(e: BeforeUnloadEvent) {
  if (dirty.value) e.preventDefault()
}
onMounted(() => {
  window.addEventListener('keydown', onKey)
  window.addEventListener('beforeunload', onBeforeUnload)
})
onBeforeUnmount(() => {
  window.removeEventListener('keydown', onKey)
  window.removeEventListener('beforeunload', onBeforeUnload)
})
onBeforeRouteLeave(() => {
  if (dirty.value && !window.confirm('还有没保存的修改，确定离开吗？')) return false
})

const status = computed(() => {
  if (saving.value) return '保存中…'
  if (uploading.value) return `上传中（${uploading.value}）…`
  if (dirty.value) return '有未保存的修改'
  return lastSaved.value ? `已保存 ${lastSaved.value.toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit' })}` : '新文章'
})
</script>

<template>
  <section class="ed">
    <!-- top bar -->
    <div class="top">
      <input v-model="form.title" class="title disp" placeholder="标题写在这里" aria-label="标题" />
      <div class="actions">
        <span class="state hand" :class="{ dirty }">{{ status }}</span>
        <button type="button" class="btn sm wob" :disabled="saving" @click="save()">保存 <kbd>⌘S</kbd></button>
        <button v-if="form.status === 'draft'" type="button" class="btn sm y wob2" :disabled="saving" @click="save('published')">发布 ✦</button>
        <button v-else type="button" class="btn sm wob2" :disabled="saving" @click="save('draft')">撤回为草稿</button>
        <a v-if="form.status === 'published' && form.slug && !dirty" class="btn sm g wob" :href="`/posts/${form.slug}`" target="_blank">查看 ↗</a>
      </div>
    </div>
    <p v-if="error" class="err" role="alert">{{ error }} <button type="button" @click="error = ''">×</button></p>

    <!-- meta fields -->
    <details class="metabox bx w" :open="!id">
      <summary class="kl">文章信息 <small class="mono">#{{ form.category }} · {{ form.slug || '自动生成链接' }}</small></summary>
      <div class="fields">
        <label>
          <span class="kl">分类</span>
          <input v-model="form.category" class="inp" list="cats" maxlength="20" />
          <datalist id="cats"><option v-for="c in CATEGORIES" :key="c" :value="c" /></datalist>
        </label>
        <label>
          <span class="kl">标签 <small>用逗号或空格分开</small></span>
          <input v-model="tagText" class="inp" placeholder="Redis, 面试" />
        </label>
        <label>
          <span class="kl">链接名 <small>留空自动生成，例如 redis-persistence</small></span>
          <input v-model="form.slug" class="inp mono" placeholder="redis-persistence" />
        </label>
        <label class="cover">
          <span class="kl">封面图 <small>可选</small></span>
          <span class="row">
            <input v-model="form.coverUrl" class="inp mono" placeholder="/media/..." />
            <label class="btn sm wob file">上传<input type="file" accept="image/*" @change="onCover" /></label>
          </span>
        </label>
        <label class="wide">
          <span class="kl">摘要 <small>留空就用正文第一段</small></span>
          <textarea v-model="form.summary" class="inp" rows="2" maxlength="500" />
        </label>
      </div>
    </details>

    <!-- editor + preview -->
    <div class="split">
      <div class="pane bx w">
        <div class="pane-h">
          <span class="kl">Markdown</span>
          <span class="tools">
            <label class="btn sm wob file">↑ 图片 / 视频<input type="file" accept="image/*,video/mp4,video/webm,audio/*" multiple @change="onPick" /></label>
          </span>
        </div>
        <textarea
          ref="editor"
          v-model="form.mdSource"
          class="src mono"
          spellcheck="false"
          placeholder="开始写吧。可以直接粘贴或拖进图片。"
          @paste="onPaste"
          @dragover.prevent
          @drop.prevent="onDrop"
        />
      </div>
      <div class="pane bx w">
        <div class="pane-h">
          <span class="kl">预览</span>
          <span class="mono small">约 {{ previewMeta.readingMinutes }} 分钟 · {{ previewMeta.headings }} 个小标题</span>
        </div>
        <ProseContent class="pv" :html="preview" />
      </div>
    </div>

    <div class="bottom">
      <button v-if="id" type="button" class="btn sm p wob" @click="remove">删除这篇</button>
      <span class="hand tip">小提示：<code>::: tip</code> 提示框 · 粘贴图片自动上传 · ⌘/Ctrl + S 保存</span>
    </div>
  </section>
</template>

<style scoped>
.ed { padding: 20px 0 40px; }
.top { display: flex; gap: 16px; align-items: center; flex-wrap: wrap; }
.title { flex: 1 1 360px; min-width: 0; padding: 6px 4px; border: 0; border-bottom: 3px dashed var(--line); background: transparent; color: var(--ink); font-size: clamp(26px, 3.4vw, 38px); outline: none; }
.title:focus { border-bottom-style: solid; }
.actions { display: flex; gap: 10px; align-items: center; flex-wrap: wrap; }
.state { font-size: 22px; opacity: .8; }
.state.dirty { color: var(--doodleAcc); opacity: 1; }
kbd { font-family: var(--f-mono); font-size: 11px; opacity: .7; }
.err { display: flex; justify-content: space-between; margin: 14px 0 0; padding: 10px 14px; border: 3px solid var(--line); background: var(--ap); color: var(--onA); font-weight: 700; }
.err button { border: 0; background: none; font-size: 18px; cursor: pointer; }
.metabox { margin-top: 20px; padding: 14px 18px; box-shadow: 4px 4px 0 var(--shd); }
.metabox summary { cursor: pointer; font-size: 18px; }
.metabox summary small { font-size: 12px; opacity: .7; margin-left: 8px; }
.fields { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 14px; margin-top: 14px; }
.fields label { display: grid; gap: 6px; }
.fields .kl small { font-family: var(--f-body); font-size: 12px; opacity: .65; margin-left: 6px; }
.fields .wide { grid-column: 1 / -1; }
.cover .row { display: flex; gap: 8px; }
.file { position: relative; overflow: hidden; cursor: pointer; white-space: nowrap; }
.file input { position: absolute; inset: 0; opacity: 0; cursor: pointer; }
.split { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); gap: 20px; margin-top: 20px; }
.pane { display: flex; flex-direction: column; min-width: 0; height: calc(100vh - 160px); min-height: 520px; box-shadow: 4px 4px 0 var(--shd); overflow: hidden; }
.pane-h { display: flex; justify-content: space-between; align-items: center; gap: 10px; padding: 8px 12px; border-bottom: 3px solid var(--line); background: var(--soft); }
.pane-h .kl { font-size: 17px; }
.small { font-size: 12px; opacity: .75; }
.src { flex: 1; width: 100%; padding: 16px 18px; border: 0; resize: none; outline: none; background: var(--card); color: var(--ink); font-size: 14.5px; line-height: 1.75; tab-size: 2; }
.pv { flex: 1; overflow: auto; padding: 4px 20px 30px; font-size: 16px; }
.bottom { display: flex; justify-content: space-between; align-items: center; gap: 12px; margin-top: 18px; flex-wrap: wrap; }
.tip { font-size: 20px; opacity: .8; }
.tip code { font-family: var(--f-mono); font-size: 13px; }
@media (max-width: 900px) {
  .split, .fields { grid-template-columns: minmax(0, 1fr); }
  .pane { height: 60vh; min-height: 360px; }
}
</style>
