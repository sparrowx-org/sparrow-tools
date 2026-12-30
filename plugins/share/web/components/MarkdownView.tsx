"use client";

import DOMPurify from 'dompurify'
import { useEffect, useMemo, useRef } from 'react'
import { useIsDark } from '@/lib/use-is-dark'
import { highlight } from '../lib/highlight'
import { renderMarkdownHtml } from '../lib/markdown'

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
      if (el.tagName === 'IMG') {
        el.setAttribute('loading', 'lazy')
        el.setAttribute('decoding', 'async')
      }
    })
    hookInstalled = true
  }
  return DOMPurify.sanitize(raw)
}

export function MarkdownView({ source }: { source: string }) {
  const dark = useIsDark()
  const containerRef = useRef<HTMLDivElement>(null)
  const html = useMemo(() => {
    const raw = renderMarkdownHtml(source)
    return sanitize(raw)
  }, [source])

  useEffect(() => {
    const root = containerRef.current
    if (!root) return
    let cancelled = false
    root.innerHTML = html

    const blocks = [...root.querySelectorAll<HTMLElement>('pre > code')]
    for (const code of blocks) {
      const pre = code.parentElement
      if (!pre) continue
      const language = code.className.match(/language-([^\s]+)/)?.[1] ?? 'text'
      const rawCode = code.textContent ?? ''
      highlight(rawCode, language, dark)
        .then((result) => {
          if (cancelled) return
          const template = document.createElement('div')
          template.innerHTML = result
          const highlighted = template.querySelector('pre')
          if (highlighted) pre.replaceWith(highlighted)
        })
        .catch(() => {
          /* 高亮失败时保留原始 pre/code */
        })
    }

    return () => {
      cancelled = true
    }
  }, [html, dark])

  return (
    <div
      ref={containerRef}
      className="prose dark:prose-invert max-w-none p-6 text-sm leading-relaxed [&_img]:h-auto [&_img]:max-w-full [&_img]:rounded-lg [&_pre]:overflow-x-auto [&_pre]:rounded-lg [&_pre]:border [&_pre]:p-4 [&_pre]:text-[13px] [&_table]:block [&_table]:max-w-full [&_table]:overflow-x-auto"
      dangerouslySetInnerHTML={{ __html: html }}
    />
  )
}
