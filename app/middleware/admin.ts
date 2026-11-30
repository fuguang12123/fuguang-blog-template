/** Guards /admin pages (the API is guarded separately on the server). */
export default defineNuxtRouteMiddleware(async () => {
  const { loggedIn, fetch } = useUserSession()
  if (!loggedIn.value) await fetch()
  if (!loggedIn.value) return navigateTo('/admin/login')
})
