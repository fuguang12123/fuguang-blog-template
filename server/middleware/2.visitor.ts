export default defineEventHandler((event) => {
  if (event.method === 'GET' && /^\/(?:$|posts(?:\/|$)|stage(?:\/|$))/.test(event.path.split('?')[0]!)) visitorHash(event)
})
