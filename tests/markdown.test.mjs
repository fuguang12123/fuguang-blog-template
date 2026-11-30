import test from 'node:test'
import assert from 'node:assert/strict'
import MarkdownIt from 'markdown-it'
import { renderMarkdown } from '../server/utils/markdown.ts'
import { rewriteMediaAttributes } from '../shared/utils/media.ts'

// Nuxt supplies these auto-imports in production; use the real media helper here.
globalThis.useRuntimeConfig = () => ({ public: { mediaBaseUrl: '', ossMediaBaseUrl: '' } })
globalThis.rewriteMediaAttributes = rewriteMediaAttributes
const unescape = MarkdownIt().utils.unescapeAll
const codeText = html => [...html.matchAll(/<pre\b[^>]*><code\b[^>]*>([\s\S]*?)<\/code><\/pre>/g)]
  .map(([, content]) => unescape(content.replace(/<[^>]*>/g, '')))

test('code is rendered once with both palettes, escaped source and a copy control', async () => {
  const result = await renderMarkdown('```java\n// 边界检查\nString label = "<script>";\nint count = 42;\n```')
  assert.equal((result.html.match(/<pre\b/g) ?? []).length, 1)
  assert.equal((result.html.match(/data-copy/g) ?? []).length, 1)
  assert.match(result.html, /--shiki-light:/)
  assert.match(result.html, /--shiki-dark:/)
  assert.equal(codeText(result.html)[0], '// 边界检查\nString label = "<script>";\nint count = 42;')
  assert.ok(!result.html.includes('<script>'))
  const colors = [...result.html.matchAll(/--shiki-light:(#[0-9a-f]+);--shiki-dark:(#[0-9a-f]+)/gi)]
  assert.ok(colors.some(([, light, dark]) => light !== dark), 'the two modes must provide different syntax colors')
})

test('unknown and unlabelled code, aligned tables and heading metadata survive rendering', async () => {
  const result = await renderMarkdown([
    '一段摘要，保留原有内容。', '', '## 渲染检查', '',
    '```unknown-language', '<div>plain & safe</div>', '```', '',
    '```', 'unlabelled code', '```', '',
    '| 项目 | 数量 |', '| :--- | ---: |', '| `code` | 2 |',
  ].join('\n'))
  assert.equal((result.html.match(/<pre\b/g) ?? []).length, 2)
  assert.deepEqual(codeText(result.html), ['<div>plain & safe</div>', 'unlabelled code'])
  assert.match(result.html, /class="table-wrap"><table>/)
  assert.match(result.html, /<th style="text-align:right">数量<\/th>/)
  assert.equal(result.toc.length, 1)
  assert.equal(result.toc[0].title, '渲染检查')
  assert.equal(result.autoSummary, '一段摘要，保留原有内容。')
})
