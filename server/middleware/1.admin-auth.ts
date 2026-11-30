/** Every /api/admin/* route requires the admin session. */
export default defineEventHandler(async (event) => {
  if (!event.path.startsWith('/api/admin/')) return
  const { user } = await requireUserSession(event)
  if (user.role !== 'admin') throw createError({ statusCode: 403 })
})
