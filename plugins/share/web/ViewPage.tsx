"use client";

import {
  Check,
  Copy,
  Download,
  ExternalLink,
  Eye,
  FileCode,
  QrCode,
  Trash2,
} from 'lucide-react'
import Link from 'next/link'
import { useCallback, useEffect, useState } from 'react'
import { useParams } from 'next/navigation'
import { toast } from '@heroui/react'
import { api, ApiError, type Share } from "./lib/api"
import { copyText } from "./lib/clipboard"
import { formatBytes, formatExpiry, formatTime } from "./lib/format"
import { findRecent, forget } from "./lib/recent"
import { CodeBlock } from "./components/CodeBlock"
import { FilePreview } from "./components/FilePreview"
import { HtmlPreview } from "./components/HtmlPreview"
import { MarkdownView } from "./components/MarkdownView"
import { PasswordGate } from "./components/PasswordGate"
import { QrPanel } from "./components/QrPanel"
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Tabs } from '@/components/ui/tabs'
import { Toolbar } from '@/components/field'
import { ThinkingOrb } from '@/components/leibox/thinking-orb/ThinkingOrb'
import { cn } from '@/lib/utils'

const LOADING_ORB_OPTIONS = {
  state: 'searching' as const,
  size: 28,
  dots: 96,
  interactive: false,
  haptics: false,
  color: '#7c5cff',
}

function isTextLike(share: Share): boolean {
  if (share.kind === 'file') return share.previewable && /^(text\/|application\/(json|xml|javascript|sql|yaml|toml))/.test(share.mime)
  return true
}

export function ViewPage({ id }: { id: string }) {
  const [share, setShare] = useState<Share | null>(null)
  const [text, setText] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)
  const [mode, setMode] = useState<'preview' | 'source'>('preview')
  const [showQr, setShowQr] = useState(false)
  const [copied, setCopied] = useState(false)
  const [canDelete, setCanDelete] = useState(() => Boolean(findRecent(id)))

  const load = useCallback(async () => {
    setLoading(true)
    setError(null)
    setText(null)
    try {
      const meta = await api.get(id)
      setShare(meta)
      if (meta.locked) return
      if (isTextLike(meta)) {
        // A single content request keeps the payload fetch predictable.
        const res = await fetch(meta.raw_url)
        if (!res.ok) {
          throw new ApiError(res.status, res.status === 410 ? '该分享已被阅读并销毁' : '内容读取失败')
        }
        setText(await res.text())
      }
      // The server counts a view when the payload is served; reflect it now
      // instead of showing the stale number from the metadata call.
      setShare((current) => (current ? { ...current, views: current.views + 1 } : current))
    } catch (err) {
      if (err instanceof ApiError && err.status === 404) setError('分享不存在或已过期')
      else setError(err instanceof Error ? err.message : '加载失败')
    } finally {
      setLoading(false)
    }
  }, [id])

  useEffect(() => {
    void load()
  }, [load])

  async function copy(value: string, label: string) {
    if (await copyText(value)) {
      setCopied(true)
      setTimeout(() => setCopied(false), 1500)
      toast.success(`${label}已复制`)
    } else {
      toast.danger('复制失败，请手动复制')
    }
  }

  async function remove() {
    const entry = findRecent(id)
    if (!entry) return
    try {
      await api.remove(id, entry.delete_token)
      forget(id)
      setCanDelete(false)
      toast.success('已删除')
      setError('分享已删除')
      setShare(null)
    } catch (err) {
      if (err instanceof ApiError && err.status === 404) {
        forget(id)
        setCanDelete(false)
        toast.success('该分享已不存在，已从本机列表移除')
        setError('分享已删除')
        setShare(null)
      } else {
        toast.danger(err instanceof Error ? err.message : '删除失败')
      }
    }
  }

  if (loading) {
    return (
      <div className="text-muted-foreground flex items-center justify-center gap-2 py-24 text-sm">
        <ThinkingOrb options={LOADING_ORB_OPTIONS} className="size-7 shrink-0" />
        加载中…
      </div>
    )
  }

  if (error || !share) {
    return (
      <div className="mx-auto flex max-w-md flex-col items-center gap-3 px-4 py-24 text-center">
        <p className="text-lg font-medium">{error ?? '分享不存在'}</p>
        <Button asChild variant="outline">
          <Link href="/tool/share">去创建一个</Link>
        </Button>
      </div>
    )
  }

  if (share.locked) {
    return (
      <div className="px-4 py-16">
        <PasswordGate id={share.id} title={share.title} onUnlock={() => void load()} />
      </div>
    )
  }

  const textual = text !== null
  const htmlShare = share.kind === 'html'
  const showSourceToggle = textual && (share.kind === 'markdown' || htmlShare)

  return (
    <div className="mx-auto flex w-full max-w-[1440px] flex-col gap-4 px-6 py-6">
      <div className="flex flex-col gap-3">
        <h1 className="break-words text-xl font-semibold tracking-tight">{share.title}</h1>
        <div className="flex flex-wrap items-center gap-2">
          <Badge variant="secondary">{share.lang || share.kind}</Badge>
          <Badge variant="outline">{formatBytes(share.size)}</Badge>
          <Badge variant="outline">创建于 {formatTime(share.created_at)}</Badge>
          <Badge variant="outline">{formatExpiry(share.expires_at)}</Badge>
          <Badge variant="outline">
            <Eye />
            {share.views} 次查看
          </Badge>
        </div>
      </div>

      <Toolbar className="rounded-lg border border-border/60 bg-default/30 px-2.5 py-2">
        <Button size="sm" onClick={() => copy(share.url, '短链')}>
          {copied ? <Check /> : <Copy />}
          复制短链
        </Button>
        {textual && (
          <Button
            size="sm"
            variant="ghost"
            className="text-muted-foreground"
            onClick={() => copy(text ?? '', '内容')}
          >
            <Copy />
            复制内容
          </Button>
        )}
        <Button size="sm" variant="ghost" className="text-muted-foreground" asChild>
          <a href={share.download_url} download>
            <Download />
            下载
          </a>
        </Button>
        <Button size="sm" variant="ghost" className="text-muted-foreground" asChild>
          <a href={share.raw_url} target="_blank" rel="noreferrer">
            <ExternalLink />
            原始内容
          </a>
        </Button>
        <Button
          size="sm"
          variant="ghost"
          aria-pressed={showQr}
          className={cn("text-muted-foreground", showQr && "bg-default text-foreground")}
          onClick={() => setShowQr((value) => !value)}
        >
          <QrCode />
          二维码
        </Button>
        {canDelete && (
          <Button size="sm" variant="ghost" className="text-destructive" onClick={remove}>
            <Trash2 />
            删除
          </Button>
        )}
        {showSourceToggle && (
          <Tabs
            aria-label="查看模式"
            className="ml-auto"
            size="sm"
            value={mode}
            onValueChange={(value) => setMode(value as 'preview' | 'source')}
            options={[
              { value: 'preview', label: '预览', icon: <Eye /> },
              { value: 'source', label: '源码', icon: <FileCode /> },
            ]}
          />
        )}
      </Toolbar>

      {showQr && (
        <div className="flex justify-center">
          <QrPanel value={share.url} />
        </div>
      )}

      <Content share={share} text={text} mode={mode} />
    </div>
  )
}

/** `/s/[id]` 页面入口：宿主的 AppShell 提供页头，这里只负责内容区。 */
export default function ShareViewPage() {
  const params = useParams<{ id: string }>()
  return (
    <div className="h-full overflow-y-auto">
      <ViewPage id={decodeURIComponent(params.id)} />
    </div>
  )
}

function Content({ share, text, mode }: { share: Share; text: string | null; mode: 'preview' | 'source' }) {
  if (text !== null) {
    if (share.kind === 'markdown' && mode === 'preview') {
      return (
        <Card>
          <MarkdownView source={text} />
        </Card>
      )
    }
    if (share.kind === 'html' && mode === 'preview') {
      return <HtmlPreview source={text} title={share.title} />
    }
    return <CodeBlock code={text} lang={share.lang || share.kind} lineNumbers={text.split('\n').length > 3} />
  }

  return <FilePreview share={share} />
}
