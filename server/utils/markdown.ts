import MarkdownIt from 'markdown-it'
import type { Token } from 'markdown-it'
import anchor from 'markdown-it-anchor'
import container from 'markdown-it-container'
import Shiki from '@shikijs/markdown-it'
import type { BundledLanguage } from 'shiki'
import type { TocItem } from '../database/schema'

/** Keep CJK characters in heading ids so Chinese headings get readable anchors. */
export function slugifyHeading(s: string) {
  return (
    s
      .trim()
      .toLowerCase()
      .replace(/\s+/g, '-')
      .replace(/[^\p{L}\p{N}_-]/gu, '')
      .replace(/-+/g, '-')
      .replace(/^-|-$/g, '') || 'section'
  )
}

const CALLOUT_TITLES: Record<string, string> = { tip: '✎ 划重点', warning: '注意！', danger: '踩坑警告' }
const VARIANT_RE = /^(\/media\/.+)-(480|960|1600)\.webp$/

type MD = ReturnType<typeof MarkdownIt>

// 'text' is one of Shiki's built-in plain languages but isn't in the BundledLanguage union.
const PLAIN = 'text' as BundledLanguage

let instance: Promise<MD> | undefined

function createRenderer() {
  return (async () => {
    const md = MarkdownIt({ html: true, linkify: true, typographer: false })

    md.use(
      await Shiki({
        themes: { light: 'github-light', dark: 'github-dark-default' },
        defaultColor: false,
        langs: [
          'bash', 'shell', 'js', 'ts', 'tsx', 'jsx', 'vue', 'json', 'yaml', 'toml', 'ini', 'sql', 'java', 'go',
          'python', 'c', 'cpp', 'rust', 'kotlin', 'html', 'css', 'scss', 'diff', 'dockerfile', 'nginx', 'markdown', 'xml',
        ],
        langAlias: { sh: 'bash', zsh: 'bash', conf: 'ini', redis: 'ini', yml: 'yaml', golang: 'go', py: 'python' },
        defaultLanguage: PLAIN,
        fallbackLanguage: PLAIN,
      }),
    )

    // Code blocks get a header bar with the language and a copy button.
    const fence = md.renderer.rules.fence!
    md.renderer.rules.fence = (tokens, idx, opts, env, self) => {
      const lang = tokens[idx]!.info.trim().split(/\s+/)[0] || 'text'
      return (
        `<div class="code"><div class="code-h"><span class="lang">${md.utils.escapeHtml(lang)}</span>` +
        `<button type="button" class="copy" data-copy>复制</button></div>` +
        fence(tokens, idx, opts, env, self) +
        `</div>`
      )
    }

    md.use(anchor, {
      slugify: slugifyHeading,
      level: [2, 3],
      permalink: anchor.permalink.linkInsideHeader({
        symbol: '#',
        placement: 'after',
        class: 'header-anchor',
        ariaHidden: true,
      }),
      // md.render() is synchronous, so the module-level sink is safe to use here.
      callback: (token, { slug, title }) => {
        tocSink?.push({ level: token.tag === 'h2' ? 2 : 3, id: slug, title })
      },
    })

    for (const name of ['tip', 'warning', 'danger']) {
      md.use(container, name, {
        render(tokens: Token[], idx: number) {
          const token = tokens[idx]!
          if (token.nesting === 1) {
            const custom = token.info.trim().slice(name.length).trim()
            const title = md.utils.escapeHtml(custom || CALLOUT_TITLES[name] || '')
            return `<div class="callout ${name}"><p class="callout-t">${title}</p>\n`
          }
          return '</div>\n'
        },
      })
    }

    md.renderer.rules.table_open = () => '<div class="table-wrap"><table>\n'
    md.renderer.rules.table_close = () => '</table></div>\n'

    // Lazy-load images; uploaded images get a responsive srcset.
    md.renderer.rules.image = (tokens, idx, opts, _env, self) => {
      const token = tokens[idx]!
      token.attrSet('alt', self.renderInlineAsText(token.children ?? [], opts, _env))
      token.attrSet('loading', 'lazy')
      token.attrSet('decoding', 'async')
      const m = String(token.attrGet('src') ?? '').match(VARIANT_RE)
      if (m) {
        token.attrSet('srcset', [480, 960, 1600].map((w) => `${m[1]}-${w}.webp ${w}w`).join(', '))
        token.attrSet('sizes', '(max-width: 760px) 100vw, 760px')
      }
      return self.renderToken(tokens, idx, opts)
    }

    // External links open in a new tab.
    const linkOpen = md.renderer.rules.link_open ?? ((t, i, o, _e, s) => s.renderToken(t, i, o))
    md.renderer.rules.link_open = (tokens, idx, opts, env, self) => {
      const href = String(tokens[idx]!.attrGet('href') ?? '')
      if (/^https?:\/\//.test(href)) {
        tokens[idx]!.attrSet('target', '_blank')
        tokens[idx]!.attrSet('rel', 'noopener noreferrer')
      }
      return linkOpen(tokens, idx, opts, env, self)
    }

    return md
  })()
}

// markdown-it-anchor's callback has no per-render context, so collect into a sink while rendering.
let tocSink: TocItem[] | undefined

function readingMinutes(src: string) {
  const text = src.replace(/```[\s\S]*?```/g, ' ')
  const cjk = (text.match(/[㐀-鿿]/g) ?? []).length
  const words = (text.replace(/[㐀-鿿]/g, ' ').match(/[A-Za-z0-9]+/g) ?? []).length
  return Math.max(1, Math.round(cjk / 400 + words / 220))
}

function firstParagraph(md: MD, src: string) {
  const tokens = md.parse(src, {})
  for (let i = 0; i < tokens.length; i++) {
    if (tokens[i]!.type === 'paragraph_open' && tokens[i + 1]?.type === 'inline') {
      const text = (tokens[i + 1]!.children ?? [])
        .filter((c: Token) => c.type === 'text' || c.type === 'code_inline')
        .map((c: Token) => c.content)
        .join('')
        .trim()
      if (text) return text.length > 120 ? `${text.slice(0, 118)}…` : text
    }
  }
  return ''
}

export async function renderMarkdown(src: string) {
  instance ??= createRenderer()
  const md = await instance
  const toc: TocItem[] = []
  tocSink = toc
  let html: string
  try {
    html = md.render(src)
  } finally {
    tocSink = undefined
  }
  // firstParagraph() parses again, which would re-run the anchor callback, so it runs after the sink is closed.
  const config = useRuntimeConfig().public
  return { html: rewriteMediaAttributes(html, config.mediaBaseUrl, false, config.ossMediaBaseUrl), toc, readingMinutes: readingMinutes(src), autoSummary: firstParagraph(md, src) }
}
