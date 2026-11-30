/** Hold API / page requests until migrations have run. Static assets pass straight through. */
export default defineEventHandler(async (event) => {
  const path = event.path
  if (path.startsWith('/_nuxt/') || path.startsWith('/_fonts/') || path.startsWith('/media/') || path === '/api/health') return
  try {
    await dbReady()
  } catch {
    throw createError({ statusCode: 503, statusMessage: '数据库还没准备好' })
  }
})
