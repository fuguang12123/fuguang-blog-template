const boardApi = /^\/api\/(?:stage(?:-access|-private)?|admin\/(?:applications|application-events|application-private))(?:\/|$)/i

export default defineEventHandler((event) => {
  if (boardApi.test(getRequestURL(event).pathname) && !useRuntimeConfig(event).public.applicationBoard) {
    throw createError({ statusCode: 404, statusMessage: '投递看板暂未开放' })
  }
})
