/** A media prefix is an HTTP(S) origin, optionally followed by a directory. */
export function mediaBase(base = '') {
  const value = base.trim().replace(/\/+$/, '')
  if (!value) return ''
  const url = new URL(value)
  if (!['http:', 'https:'].includes(url.protocol) || url.username || url.password || url.search || url.hash) {
    throw new Error('媒体地址前缀必须是不含查询参数的 HTTP(S) 地址')
  }
  return value
}

export function isOssMediaPath(path: string) {
  return path.startsWith('/media/blog/')
}

export function relativeMediaUrl(url: string, base = '', ossBase = '') {
  const ossPrefix = mediaBase(ossBase)
  if (ossPrefix && url.startsWith(`${ossPrefix}/media/blog/`)) return url.slice(ossPrefix.length)
  const prefix = mediaBase(base)
  return prefix && url.startsWith(`${prefix}/media/`) ? url.slice(prefix.length) : url
}

export function resolveMediaUrl(url: string, base = '', ossBase = '') {
  const prefix = mediaBase(base)
  const ossPrefix = mediaBase(ossBase)
  const path = relativeMediaUrl(url, prefix, ossPrefix)
  if (ossPrefix && isOssMediaPath(path)) return `${ossPrefix}${path}`
  return path.startsWith('/media/') ? `${prefix}${path}` : url
}

export function mediaImageSrcset(url: string, base = '', ossBase = '') {
  const path = relativeMediaUrl(url, base, ossBase)
  const match = path.match(/^(\/media\/.+)-(480|960|1600)\.webp$/)
  return match ? [480, 960, 1600].map((width) => `${resolveMediaUrl(`${match[1]}-${width}.webp`, base, ossBase)} ${width}w`).join(', ') : undefined
}

/** Rewrite actual media attributes, leaving code examples, scripts and text alone. */
export function rewriteMediaAttributes(html: string, base = '', relative = false, ossBase = '') {
  const convert = (url: string) => relative ? relativeMediaUrl(url, base, ossBase) : resolveMediaUrl(url, base, ossBase)
  return html.replace(/<(script|style|pre|code|textarea)\b[^>]*>[\s\S]*?<\/\1\s*>|<(?:img|video|audio|source|a)\b(?:[^>"']|"[^"]*"|'[^']*')*>/gi, (tag, protectedTag) => {
    if (protectedTag) return tag
    return tag.replace(/(\s(?:src|poster|href|srcset)\s*=\s*)(["'])([\s\S]*?)\2/gi, (_: string, attr: string, quote: string, value: string) => {
      const result = /srcset\s*=/i.test(attr)
        ? value.split(',').map((candidate) => candidate.replace(/^(\s*)(\S+)/, (_part, pad, url) => pad + convert(url))).join(',')
        : convert(value)
      return attr + quote + result + quote
    })
  })
}

/** Keep uploaded paths portable in Markdown; do not rewrite fenced or inline code. */
export function normalizeMediaMarkdown(source: string, base = '', ossBase = '') {
  const prefix = mediaBase(base)
  const ossPrefix = mediaBase(ossBase)
  if (!prefix && !ossPrefix) return source
  let fence = '', length = 0
  return source.split(/(\r?\n)/).map((line) => {
    const marker = line.match(/^\s{0,3}(`{3,}|~{3,})/)
    if (marker) {
      if (!fence) { fence = marker[1]![0]!; length = marker[1]!.length }
      else if (marker[1]![0] === fence && marker[1]!.length >= length) fence = ''
      return line
    }
    if (fence) return line
    return line.split(/(`+[^`]*`+)/g).map((part, index) => {
      if (index % 2) return part
      let value = rewriteMediaAttributes(part, prefix, true, ossPrefix)
      if (ossPrefix) value = value.replaceAll(`${ossPrefix}/media/blog/`, '/media/blog/')
      if (prefix) value = value.replaceAll(`${prefix}/media/`, '/media/')
      return value
    }).join('')
  }).join('')
}
