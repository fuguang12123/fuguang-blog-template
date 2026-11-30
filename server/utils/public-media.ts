export function publicMediaUrl(url: string | null) {
  const config = useRuntimeConfig().public
  return url ? resolveMediaUrl(url, config.mediaBaseUrl, config.ossMediaBaseUrl) : null
}
