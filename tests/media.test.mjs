import test from 'node:test'
import assert from 'node:assert/strict'
import { mediaBase, relativeMediaUrl, resolveMediaUrl, mediaImageSrcset, rewriteMediaAttributes, normalizeMediaMarkdown } from '../shared/utils/media.ts'

test('only owned media paths receive the configured prefix', () => {
  assert.equal(resolveMediaUrl('/media/2026/a.webp', 'https://cdn.example.com/assets/'), 'https://cdn.example.com/assets/media/2026/a.webp')
  assert.equal(resolveMediaUrl('https://other.example/a.webp', 'https://cdn.example.com'), 'https://other.example/a.webp')
  assert.equal(relativeMediaUrl('https://cdn.example.com/media/a.webp', 'https://cdn.example.com'), '/media/a.webp')
  assert.equal(resolveMediaUrl('/media/a.webp'), '/media/a.webp')
  assert.throws(() => mediaBase('javascript:alert(1)'))
  assert.throws(() => mediaBase('https://cdn.example.com/?token=secret'))
})
test('responsive media variants keep the same CDN origin', () => {
  assert.equal(mediaImageSrcset('https://cdn.example.com/media/x-960.webp', 'https://cdn.example.com'), 'https://cdn.example.com/media/x-480.webp 480w, https://cdn.example.com/media/x-960.webp 960w, https://cdn.example.com/media/x-1600.webp 1600w')
  assert.equal(mediaImageSrcset('https://other.example/x-960.webp', 'https://cdn.example.com'), undefined)
})
test('media attributes cover images, audio, video, poster and source without rewriting code or external URLs', () => {
  const html = '<img src="/media/i.webp" srcset="/media/i.webp 480w, /media/j.webp 960w"><video poster="/media/p.webp"><source src="/media/a.mp4"></video><audio src="/media/a.mp3"></audio><img src="https://other.example/a.webp"><pre><code>&lt;img src="/media/code.webp"&gt;</code></pre><script>let example = \'<img src="/media/example.webp">\'</script>'
  const out = rewriteMediaAttributes(html, 'https://cdn.example.com')
  assert.match(out, /https:\/\/cdn.example.com\/media\/a.mp4/)
  assert.match(out, /https:\/\/cdn.example.com\/media\/a.mp3/)
  assert.match(out, /https:\/\/cdn.example.com\/media\/p.webp/)
  assert.match(out, /https:\/\/other.example\/a.webp/)
  assert.match(out, /src="\/media\/code.webp"/)
  assert.match(out, /src="\/media\/example.webp"/)
})
test('saved Markdown is portable while fenced and inline code remain examples', () => {
  const source = '![图](https://cdn.example.com/media/i.webp)\n\n`https://cdn.example.com/media/code.webp`\n\n```html\n<img src="https://cdn.example.com/media/example.webp">\n```\n<video src="https://cdn.example.com/media/a.mp4"></video>'
  const out = normalizeMediaMarkdown(source, 'https://cdn.example.com')
  assert.match(out, /!\[图\]\(\/media\/i.webp\)/)
  assert.match(out, /`https:\/\/cdn.example.com\/media\/code.webp`/)
  assert.match(out, /src="https:\/\/cdn.example.com\/media\/example.webp"/)
  assert.match(out, /<video src="\/media\/a.mp4">/)
})

test('local and OSS media coexist without moving old or unrelated bucket paths', () => {
  const local = 'https://local.example.com', oss = 'https://bucket.example.com'
  const path = '/media/blog/2026/10/a-960.webp'
  assert.equal(resolveMediaUrl('/media/2026/old.webp', local, oss), `${local}/media/2026/old.webp`)
  assert.equal(resolveMediaUrl(path, local, oss), oss + path)
  assert.equal(relativeMediaUrl(oss + path, local, oss), path)
  assert.equal(relativeMediaUrl(oss + '/media/another-project/a.webp', local, oss), oss + '/media/another-project/a.webp')
  assert.equal(resolveMediaUrl('/media/blog-other/a.webp', local, oss), `${local}/media/blog-other/a.webp`)
  assert.equal(mediaImageSrcset(oss + path, local, oss), [480, 960, 1600].map(w => `${oss}/media/blog/2026/10/a-${w}.webp ${w}w`).join(', '))
  assert.equal(rewriteMediaAttributes(`<img src="${path}"><audio src="/media/old.mp3"></audio>`, local, false, oss), `<img src="${oss}${path}"><audio src="${local}/media/old.mp3"></audio>`)
})

test('OSS source normalization works without a local CDN and preserves code examples', () => {
  const oss = 'https://bucket.example.com', path = '/media/blog/a.webp'
  const source = `![图](${oss}${path})\n\n\`${oss}${path}\`\n\n~~~html\n<img src="${oss}${path}">\n~~~\n<a href="${oss}${path}">下载</a>\n![外部](${oss}/other/a.webp)`
  const normalized = normalizeMediaMarkdown(source, '', oss)
  assert.ok(normalized.startsWith(`![图](${path})`))
  assert.ok(normalized.includes(`\`${oss}${path}\``))
  assert.ok(normalized.includes(`<img src="${oss}${path}">`))
  assert.ok(normalized.includes(`<a href="${path}">`))
  assert.ok(normalized.includes(`![外部](${oss}/other/a.webp)`))
})
