import test from 'node:test'
import assert from 'node:assert/strict'
import { renderMarkdownHtml } from './markdown.ts'

test('renders GFM tables, task lists, and fenced code blocks', () => {
  const html = renderMarkdownHtml(
    [
      '| Name | Value |',
      '| --- | --- |',
      '| answer | 42 |',
      '',
      '- [x] done',
      '',
      '```ts',
      'const answer = 42',
      '```',
    ].join('\n'),
  )

  assert.match(html, /<table>/)
  assert.match(html, /<th>Name<\/th>/)
  assert.match(html, /<input[^>]*checked=""[^>]*type="checkbox"/)
  assert.match(html, /class="language-ts"/)
  assert.match(html, /const answer = 42/)
})

test('keeps common Markdown line-break behavior', () => {
  const html = renderMarkdownHtml('first line\nsecond line')
  assert.match(html, /<p>first line\nsecond line<\/p>/)
  assert.doesNotMatch(html, /<br\s*\/?>/)
})

test('renders links, images, and nested formatting', () => {
  const html = renderMarkdownHtml(
    'A **bold** [link](https://example.com) and ![image](https://example.com/a.png) with `code`.',
  )
  assert.match(html, /<strong>bold<\/strong>/)
  assert.match(html, /href="https:\/\/example\.com"/)
  assert.match(html, /src="https:\/\/example\.com\/a.png"/)
  assert.match(html, /<code>code<\/code>/)
})

test('escapes HTML inside fenced code and handles Markdown links with titles', () => {
  const html = renderMarkdownHtml(
    '[guide](https://example.com "Guide")\n\n```html\n<script>alert("x")</script>\n```',
  )
  assert.match(html, /title="Guide"/)
  assert.match(html, /&lt;script&gt;alert\(&quot;x&quot;\)&lt;\/script&gt;/)
  assert.doesNotMatch(html, /<script/)
})

test('handles empty input and plain text safely', () => {
  assert.equal(renderMarkdownHtml(''), '')
  assert.match(renderMarkdownHtml('just plain text'), /^<p>just plain text<\/p>/)
})
