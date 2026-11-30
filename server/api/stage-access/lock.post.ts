export default defineEventHandler((event) => {
  assertStagePrivateOrigin(event)
  endStagePrivateSession(event)
  return { unlocked: false }
})
