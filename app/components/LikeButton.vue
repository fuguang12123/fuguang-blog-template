<script setup lang="ts">
const props = defineProps<{ slug: string; initial: number }>()
const likes = ref(props.initial)
const liked = ref(false)
const busy = ref(false)
const loading = ref(true)
const feedback = ref('')

onMounted(async () => {
  try {
    const state = await $fetch<{ likes: number; liked: boolean }>(`/api/posts/${encodeURIComponent(props.slug)}/like`)
    likes.value = state.likes
    liked.value = state.liked
  } catch { feedback.value = '点赞状态暂未同步，点一下试试' }
  finally { loading.value = false }
})

async function toggleLike() {
  if (loading.value || busy.value) return
  const slug = props.slug
  const previous = likes.value
  const previousLiked = liked.value
  const next = !previousLiked
  busy.value = true
  feedback.value = ''
  liked.value = next
  likes.value = Math.max(0, previous + (next ? 1 : -1))
  try {
    const res = await $fetch<{ likes: number; liked: boolean }>(`/api/posts/${encodeURIComponent(slug)}/like`, { method: next ? 'POST' : 'DELETE' })
    if (slug !== props.slug) return
    likes.value = res.likes
    liked.value = res.liked
    if (!res.liked) feedback.value = '已经取消啦，随时再点～'
  } catch {
    if (slug !== props.slug) return
    likes.value = previous
    liked.value = previousLiked
    feedback.value = '刚才没送达，再试一次吧'
  } finally { busy.value = false }
}
</script>

<template>
  <div class="likebar">
    <button class="like wob" :class="{ on: liked }" type="button" :disabled="busy || loading" :aria-busy="busy || loading" :aria-pressed="liked" :aria-label="liked ? '取消点赞' : '点赞'" :title="liked ? '再点一次取消点赞' : '点个赞嘛～'" @click="toggleLike">
      <svg width="24" height="24" viewBox="0 0 24 24" :class="liked ? 'icf' : 'ic'" aria-hidden="true">
        <path d="M12 20s-7-4.4-9.2-8.6C1.2 8.2 3.2 4.5 6.8 4.5c2 0 3.4 1.1 5.2 3 1.8-1.9 3.2-3 5.2-3 3.6 0 5.6 3.7 4 6.9C19 15.6 12 20 12 20z" />
      </svg>
      <span>{{ likes }}</span>
    </button>
    <span class="likenote" role="status">
      <svg class="ddi ac" width="56" height="28" viewBox="0 0 90 40" aria-hidden="true"><path d="M86 22 C 60 6, 30 34, 6 20" /><path d="M16 10 L5 20 L17 28" /></svg>
      {{ feedback || (liked ? '收到啦，谢谢～' : '有用就点个赞嘛～') }}
    </span>
  </div>
</template>

<style scoped>
.likebar { position: relative; display: flex; align-items: center; gap: 20px; margin-top: 40px; padding-top: 26px; border-top: 1px dashed var(--hairline); flex-wrap: wrap; }
.like { position: relative; display: inline-flex; align-items: center; gap: 10px; min-height: 49px; padding: 0 20px; border: 2px solid var(--line); background: var(--card); color: var(--ink); font-weight: 900; font-size: 16px; cursor: pointer; box-shadow: 5px 5px 0 var(--shd); transition: transform var(--motion-press) var(--ease-ui), background var(--motion-hover) ease; }
.like:active { transform: translate(5px, 5px); box-shadow: 0 0 0 var(--shd); }
.like.on { background: var(--ap); color: var(--onA); }
.like:disabled { cursor: wait; }
.likenote { display: inline-flex; align-items: center; gap: 6px; font-family: var(--f-hand); font-weight: 700; font-size: 26px; transform: rotate(-3deg); }
</style>
