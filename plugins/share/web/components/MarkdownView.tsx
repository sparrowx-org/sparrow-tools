"use client";

import DOMPurify from 'dompurify'
import { marked } from 'marked'
import { useMemo } from 'react'

marked.setOptions({ gfm: true, breaks: true })

let hookInstalled = false

/** DOMPurify 在 SSR 环境下是工厂而不是实例，所以懒初始化并只跑在浏览器里。 */
function sanitize(raw: string): string {
  if (typeof window === 'undefined') return raw
  if (!hookInstalled) {
    DOMPurify.addHook('afterSanitizeAttributes', (node) => {
      const el = node as Element
      if (el.tagName === 'A') {
        el.setAttribute('target', '_blank')
        el.setAttribute('rel', 'noopener noreferrer')
      }
    })
    hookInstalled = true
  }
  return DOMPurify.sanitize(raw)
}

export function MarkdownView({ source }: { source: string }) {
  const html = useMemo(() => {
    const raw = marked.parse(source, { async: false }) as string
    return sanitize(raw)
  }, [source])

  return (
    <div
      className="prose dark:prose-invert max-w-none p-6 text-sm leading-relaxed [&_pre]:text-[13px]"
      dangerouslySetInnerHTML={{ __html: html }}
    />
  )
}
