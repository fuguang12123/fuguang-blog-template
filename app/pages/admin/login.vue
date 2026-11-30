<script setup lang="ts">
definePageMeta({ layout: false })
useSeoMeta({ title: '登录后台' })

const { fetch: refreshSession } = useUserSession()
const form = reactive({ username: '', password: '' })
const error = ref('')
const busy = ref(false)

async function submit() {
  error.value = ''
  busy.value = true
  try {
    await $fetch('/api/auth/login', { method: 'POST', body: form })
    await refreshSession()
    await navigateTo('/admin')
  } catch (e) {
    error.value = (e as { data?: { statusMessage?: string } }).data?.statusMessage ?? '登录失败'
  } finally {
    busy.value = false
  }
}
</script>

<template>
  <div class="page">
    <form class="card bx w" @submit.prevent="submit">
      <span class="tape" />
      <h1 class="disp">{{ useRuntimeConfig().public.siteName }}<DoodleUnderline class="ac draw" /></h1>
      <p class="hand">只有博主能进来哦</p>
      <label class="kl" for="u">用户名</label>
      <input id="u" v-model="form.username" class="inp" autocomplete="username" required />
      <label class="kl" for="p">密码</label>
      <input id="p" v-model="form.password" class="inp" type="password" autocomplete="current-password" required />
      <p v-if="error" class="err" role="alert">{{ error }}</p>
      <button class="btn y wob" type="submit" :disabled="busy">{{ busy ? '登录中…' : '进去 →' }}</button>
      <NuxtLink to="/" class="back">← 回到首页</NuxtLink>
    </form>
  </div>
</template>

<style scoped>
.page { min-height: 100vh; display: grid; place-items: center; padding: 20px; }
.card { position: relative; width: min(420px, 100%); padding: 34px 30px; display: grid; gap: 10px; transform: rotate(-1deg); }
.tape { left: 40%; top: -13px; transform: rotate(3deg); }
h1 { position: relative; display: inline-block; justify-self: start; margin: 0; font-size: 40px; }
h1 .dd { left: 0; bottom: -14px; width: 100%; height: 16px; }
.hand { font-size: 24px; margin: 8px 0 6px; }
label { font-size: 16px; margin-top: 6px; }
.err { margin: 4px 0 0; padding: 8px 12px; border: 3px solid var(--line); background: var(--ap); color: var(--onA); font-weight: 700; }
.btn { margin-top: 12px; }
.back { justify-self: center; margin-top: 6px; font-weight: 700; font-size: 14px; opacity: .75; }
</style>
