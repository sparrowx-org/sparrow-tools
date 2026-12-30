"use client";

import { KeyRound, Link2, Send, Upload } from 'lucide-react'
import {
  useEffect,
  useId,
  useRef,
  useState,
  type ChangeEvent,
  type DragEvent,
  type FormEvent,
} from 'react'
import { createPortal } from 'react-dom'
import { toast } from '@heroui/react'
import { api, getUploadToken, setUploadToken, type AppConfig, type Share } from "../lib/api"
import { formatBytes } from "../lib/format"
import { LANG_OPTIONS, resolveContent } from "../lib/langs"
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Progress } from "@/components/ui/progress"
import { Select } from '@/components/ui/select'
import { Separator } from '@/components/ui/separator'
import { Tabs } from '@/components/ui/tabs'
import { Textarea } from '@/components/ui/textarea'
import { ThinkingOrb } from '@/components/leibox/thinking-orb/ThinkingOrb'
import { UploadTray, type UploadFile } from '@/components/leibox/upload-tile/UploadTray'

const THINKING_ORB_OPTIONS = {
  state: 'thinking' as const,
  size: 28,
  dots: 96,
  interactive: false,
  haptics: false,
  color: '#7c5cff',
}

function previewUpload(
  _file: UploadFile,
  onProgress: (progress: number) => void,
  signal: AbortSignal,
) {
  return new Promise<void>((resolve, reject) => {
    let value = 0.08
    onProgress(value)
    const timer = window.setInterval(() => {
      if (signal.aborted) {
        window.clearInterval(timer)
        reject(new DOMException('Upload cancelled', 'AbortError'))
        return
      }
      value = Math.min(1, value + 0.14)
      onProgress(value)
      if (value >= 1) {
        window.clearInterval(timer)
        resolve()
      }
    }, 90)
  })
}

const TTL_OPTIONS = [
  { value: '3600', label: '1 小时' },
  { value: '86400', label: '1 天' },
  { value: '604800', label: '7 天' },
  { value: '2592000', label: '30 天' },
  { value: '0', label: '永不过期' },
  { value: 'custom', label: '自定义（分钟）' },
]

const KIND_OPTIONS: { value: string; label: string }[] = [
  { value: 'auto', label: '自动识别' },
  { value: 'text', label: '纯文本' },
  { value: 'code', label: '代码' },
  { value: 'markdown', label: 'Markdown' },
  { value: 'html', label: 'HTML 渲染' },
]

interface CreateFormProps {
  config: AppConfig | null
  onCreated: (share: Share) => void
  /** 侧栏容器：密码 / 有效期 / 自定义短链与提交按钮渲染到这里。 */
  optionsTarget?: HTMLElement | null
}

export function CreateForm({ config, onCreated, optionsTarget = null }: CreateFormProps) {
  const formId = useId()
  const [tab, setTab] = useState<'paste' | 'file'>('paste')
  const [content, setContent] = useState('')
  const [kindChoice, setKindChoice] = useState('auto')
  const [lang, setLang] = useState('auto')
  const [title, setTitle] = useState('')
  const [file, setFile] = useState<File | null>(null)
  const [ttl, setTtl] = useState('86400')
  const [customMinutes, setCustomMinutes] = useState('60')
  const [password, setPassword] = useState('')
  const [alias, setAlias] = useState('')
  const [advanced, setAdvanced] = useState(false)
  const [dragging, setDragging] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [progress, setProgress] = useState(0)
  const [uploadToken, setUploadTokenState] = useState(() => getUploadToken())
  const fileInput = useRef<HTMLInputElement>(null)

  const tokenRequired = config?.upload_token_required ?? false
  const maxBytes = config?.max_upload_bytes ?? 50 * 1024 * 1024
  const previewFiles = file
    ? [
        {
          id: `${file.name}-${file.size}-${file.lastModified}`,
          name: file.name,
          size: file.size,
        },
      ]
    : []

  // Any file dropped anywhere on the card switches to the upload tab.
  useEffect(() => {
    function onPaste(event: ClipboardEvent) {
      const pasted = event.clipboardData?.files?.[0]
      if (pasted) {
        event.preventDefault()
        pickFile(pasted)
      }
    }
    window.addEventListener('paste', onPaste)
    return () => window.removeEventListener('paste', onPaste)
  })

  function pickFile(picked: File) {
    if (picked.size > maxBytes) {
      toast.danger(`文件超过上限 ${formatBytes(maxBytes)}`)
      return
    }
    setFile(picked)
    setTab('file')
    if (!title) setTitle(picked.name)
  }

  function onFileChange(event: ChangeEvent<HTMLInputElement>) {
    const picked = event.target.files?.[0]
    if (picked) pickFile(picked)
  }

  function onDrop(event: DragEvent<HTMLDivElement>) {
    event.preventDefault()
    setDragging(false)
    const picked = event.dataTransfer.files?.[0]
    if (picked) pickFile(picked)
  }

  function resolveTtl(): number {
    if (ttl !== 'custom') return Number(ttl)
    const minutes = Number(customMinutes)
    return Number.isFinite(minutes) && minutes > 0 ? Math.round(minutes * 60) : 0
  }

  async function submit(event: FormEvent) {
    event.preventDefault()
    if (tokenRequired && !uploadToken) {
      toast.danger('请先填写上传令牌')
      return
    }
    if (tab === 'paste' && !content.trim()) {
      toast.danger('请先粘贴内容')
      return
    }
    if (tab === 'file' && !file) {
      toast.danger('请先选择文件')
      return
    }

    setSubmitting(true)
    setProgress(0)
    try {
      const ttlSeconds = resolveTtl()
      let share: Share
      if (tab === 'file' && file) {
        const form = new FormData()
        form.append('file', file)
        if (title.trim()) form.append('title', title.trim())
        if (password) form.append('password', password)
        if (alias.trim()) form.append('alias', alias.trim())
        form.append('ttl', String(ttlSeconds))
        share = await api.createFile(form, setProgress)
      } else {
        const { kind, lang: resolvedLang } = resolveContent(content, kindChoice, lang)
        share = await api.createText({
          content,
          kind,
          lang: resolvedLang,
          title: title.trim(),
          password,
          alias: alias.trim(),
          ttl: ttlSeconds,
        })
      }
      toast.success('短链已生成')
      onCreated(share)
      setContent('')
      setTitle('')
      setPassword('')
      setAlias('')
      setFile(null)
      if (fileInput.current) fileInput.current.value = ''
    } catch (error) {
      toast.danger(error instanceof Error ? error.message : '创建失败')
    } finally {
      setSubmitting(false)
    }
  }

  // 密码 / 有效期 / 自定义短链与提交按钮：默认渲染到右侧栏。
  const optionsPanel = (
    <Card>
      <CardContent className="flex flex-col gap-4 p-5">
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="password" className="flex items-center gap-1.5">
            <KeyRound className="size-3.5" />
            访问密码
          </Label>
          <Input
            id="password"
            form={formId}
            type="password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            placeholder="可选，仅保护内容"
            autoComplete="new-password"
          />
        </div>

        <div className="flex flex-col gap-1.5">
          <Label>有效期</Label>
          <div className="flex items-end gap-2">
            <Select
              label={<span className="sr-only">有效期</span>}
              value={ttl}
              onValueChange={(value) => value && setTtl(value)}
              options={TTL_OPTIONS}
              className="min-w-0 flex-1"
            />
            {ttl === 'custom' && (
              <Input
                form={formId}
                type="number"
                min={1}
                value={customMinutes}
                onChange={(event) => setCustomMinutes(event.target.value)}
                className="w-24"
                aria-label="自定义分钟数"
              />
            )}
          </div>
        </div>

        <div className="flex flex-col gap-1.5">
          <div className="flex items-center justify-between">
            <Label htmlFor="alias" className="flex items-center gap-1.5">
              <Link2 className="size-3.5" />
              自定义短链
            </Label>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => setAdvanced((value) => !value)}
            >
              {advanced ? '收起' : '展开'}
            </Button>
          </div>
          {advanced && (
            <div className="flex items-center gap-2">
              <span className="text-muted-foreground shrink-0 text-sm">/s/</span>
              <Input
                id="alias"
                form={formId}
                value={alias}
                onChange={(event) => setAlias(event.target.value)}
                placeholder="3-32 位字母、数字、- 或 _"
                maxLength={32}
              />
            </div>
          )}
        </div>

        {tokenRequired && (
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="upload-token">上传令牌</Label>
            <Input
              id="upload-token"
              form={formId}
              type="password"
              value={uploadToken}
              onChange={(event) => {
                setUploadTokenState(event.target.value)
                setUploadToken(event.target.value)
              }}
              placeholder="站点开启了上传校验，请填写令牌"
              autoComplete="off"
            />
          </div>
        )}

        <Separator />

        {submitting && tab === 'file' && <Progress value={progress} />}
        {submitting && (
          <div className="text-muted-foreground flex items-center justify-center gap-2 text-xs">
            <ThinkingOrb options={THINKING_ORB_OPTIONS} className="size-7 shrink-0" />
            <span>正在生成短链…</span>
          </div>
        )}

        <Button type="submit" form={formId} size="lg" disabled={submitting} className="w-full">
          {tab === 'file' ? <Upload /> : <Send />}
          {submitting ? '生成中…' : '生成短链'}
        </Button>
      </CardContent>
    </Card>
  )

  return (
    <>
      {optionsTarget && createPortal(optionsPanel, optionsTarget)}
      <Card
      onDragOver={(event) => {
        event.preventDefault()
        setDragging(true)
      }}
      onDragLeave={() => setDragging(false)}
      onDrop={onDrop}
      className={dragging ? 'ring-primary ring-2' : undefined}
      >
        <CardContent className="p-5">
          <form id={formId} onSubmit={submit} className="flex flex-col gap-4">
          <Tabs
            aria-label="内容来源"
            className="w-full"
            value={tab}
            onValueChange={(value) => setTab(value as 'paste' | 'file')}
            options={[
              { value: 'paste', label: '粘贴内容' },
              { value: 'file', label: '上传文件' },
            ]}
          />

            {tab === 'paste' && (
              <div className="mt-3 flex flex-col gap-3">
              <Textarea
                value={content}
                onChange={(event) => setContent(event.target.value)}
                placeholder="粘贴代码、文本、Markdown 或完整 HTML…"
                className="min-h-[360px] resize-y font-mono text-[13px] leading-relaxed"
                spellCheck={false}
              />
              <div className="grid gap-3 sm:grid-cols-2">
                <div className="flex flex-col gap-1.5">
                  <Label>内容类型</Label>
                  <Select
                    label={<span className="sr-only">内容类型</span>}
                    value={kindChoice}
                    onValueChange={(value) => value && setKindChoice(value)}
                    options={KIND_OPTIONS}
                  />
                </div>
                <div className="flex flex-col gap-1.5">
                  <Label>语法高亮</Label>
                  <Select
                    label={<span className="sr-only">语法高亮</span>}
                    value={lang}
                    onValueChange={(value) => value && setLang(value)}
                    options={LANG_OPTIONS}
                  />
                </div>
              </div>
              </div>
            )}

            {tab === 'file' && (
              <div className="mt-3">
              <input ref={fileInput} type="file" className="hidden" onChange={onFileChange} />
              <div className="hover:border-primary flex w-full flex-col items-center gap-3 rounded-xl border border-dashed px-4 py-8 transition-colors">
                <UploadTray
                  files={previewFiles}
                  upload={previewUpload}
                  maxSize={maxBytes}
                  size={72}
                  gap={8}
                  locale="zh"
                  onAdd={() => fileInput.current?.click()}
                  onRemove={() => {
                    setFile(null)
                    if (fileInput.current) fileInput.current.value = ''
                  }}
                />
                <div className="text-center text-sm">
                  <p className="font-medium">点击 + 选择文件，或直接拖拽到这里</p>
                  <p className="text-muted-foreground mt-1">
                    也可以 Ctrl/⌘ + V 粘贴剪贴板中的文件 · 单个最大 {formatBytes(maxBytes)}
                  </p>
                </div>
              </div>
              </div>
            )}

          <div className="flex flex-col gap-1.5">
            <Label htmlFor="title">标题（可选）</Label>
            <Input
              id="title"
              value={title}
              onChange={(event) => setTitle(event.target.value)}
              placeholder="留空则自动取文件名或首行内容"
              maxLength={120}
            />
          </div>

            {!optionsTarget && optionsPanel}
          </form>
        </CardContent>
      </Card>
    </>
  )
}
