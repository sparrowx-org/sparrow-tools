import { Marked } from 'marked'

const markdown = new Marked({
  gfm: true,
  breaks: false,
})

/** 纯函数渲染 Markdown，便于测试和复用；浏览器端再经过 DOMPurify 清洗。 */
export function renderMarkdownHtml(source: string): string {
  return markdown.parse(source, { async: false }) as string
}
