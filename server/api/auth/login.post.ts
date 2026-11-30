import { z } from 'zod'

const Body = z.object({ username: z.string().min(1).max(64), password: z.string().min(1).max(256) })

export default defineEventHandler(async (event) => {
  const ip = clientIp(event)
  assertLoginAllowed(ip)
  const { username, password } = await readValidatedBody(event, Body.parse)
  if (!credentialsMatch(username, password)) {
    recordLoginFailure(ip)
    throw createError({ statusCode: 401, statusMessage: '用户名或密码不对' })
  }
  clearLoginFailures(ip)
  await setUserSession(event, { user: { name: username, role: 'admin' }, loggedInAt: Date.now() })
  return { ok: true }
})
