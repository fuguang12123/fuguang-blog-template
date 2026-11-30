export default defineEventHandler((event) => {
  if (!event.path.startsWith('/api/stage-access') && !event.path.startsWith('/api/stage-private') && !event.path.startsWith('/api/admin/application-private')) return
  setResponseHeaders(event, { 'cache-control': 'private, no-store', 'pragma': 'no-cache', 'vary': 'Cookie', 'x-robots-tag': 'noindex, nofollow', 'x-content-type-options': 'nosniff' })
  assertStagePrivateEntry(event)
})
