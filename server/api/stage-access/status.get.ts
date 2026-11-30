export default defineEventHandler((event) => {
  const session = stagePrivateSession(event)
  return { unlocked: Boolean(session), expiresAt: session?.expiresAt ?? null }
})
