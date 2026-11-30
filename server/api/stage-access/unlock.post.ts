import { z } from 'zod'
import { verifyStagePassword } from '../../utils/stage-private-crypto'
const Body = z.object({ password: z.string().min(1).max(256) }).strict()
export default defineEventHandler(async (event) => {
  assertStagePrivateOrigin(event)
  stagePrivateAttempt(event)
  const { password } = await readValidatedBody(event, Body.parse)
  // Reserve an attempt before the asynchronous hash to prevent concurrent bypasses.
  stagePrivateAttempt(event, true)
  if (!await verifyStagePassword(password, useRuntimeConfig().stagePrivate.passwordHash)) throw createError({ statusCode: 401, statusMessage: '查看口令不正确' })
  stagePrivateAttempt(event, false)
  return { unlocked: true, expiresAt: startStagePrivateSession(event) }
})
