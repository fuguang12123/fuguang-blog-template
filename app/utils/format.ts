const pad = (n: number) => String(n).padStart(2, '0')

/** 'md' → 10-03, 'ymd' → 2026-10-03. Rendered in the visitor-agnostic Asia/Shanghai day. */
export function fmtDate(value: string | Date | null | undefined, style: 'md' | 'ymd' = 'ymd') {
  if (!value) return ''
  const d = new Date(new Date(value).getTime() + 8 * 3600_000) // UTC+8, so SSR and browser agree
  const md = `${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())}`
  return style === 'md' ? md : `${d.getUTCFullYear()}-${md}`
}

export function yearOf(value: string | Date | null | undefined) {
  if (!value) return ''
  return String(new Date(new Date(value).getTime() + 8 * 3600_000).getUTCFullYear())
}

/** Responsive srcset for images uploaded through the admin (they come in 480/960/1600). */
export function srcsetFor(url?: string | null) {
  const config = useRuntimeConfig().public
  return url ? mediaImageSrcset(url, config.mediaBaseUrl, config.ossMediaBaseUrl) : undefined
}
