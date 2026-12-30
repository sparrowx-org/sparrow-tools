"use client";

import { useRef, useState } from "react";
import { Download, FileUp, Eraser, Upload } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { CopyButton } from "@/components/copy-button";
import { Field, Panel, Toolbar } from "@/components/field";
import { Segmented } from "@/components/segmented";
import { decodeBase64, encodeBase64, formatBytes } from "@/lib/encoding";
import { usePersistentState } from "@/lib/use-persistent-state";
import { cn } from "@/lib/utils";

export default function Base64Tool() {
  const [tab, setTab] = useState<"text" | "file">("text");
  const [text, setText] = usePersistentState("base64:text", "Hello, Sparrow Tools 🐦");
  const [mode, setMode] = useState<"encode" | "decode">("encode");
  const [error, setError] = useState("");

  const result = (() => {
    if (!text.trim()) return "";
    try {
      return mode === "encode" ? encodeBase64(text) : decodeBase64(text);
    } catch {
      return "";
    }
  })();

  function run(next: "encode" | "decode") {
    setMode(next);
    setError("");
    try {
      if (next === "decode") decodeBase64(text);
    } catch (event) {
      setError(event instanceof Error ? event.message : "Base64 格式无效");
    }
  }

  return (
    <div className="space-y-3">
      <Segmented
        value={tab}
        onChange={setTab}
        options={[
          { value: "text", label: "文本" },
          { value: "file", label: "文件" },
        ]}
      />

      {tab === "text" ? (
        <div className="space-y-3">
          <Toolbar className="rounded-lg border border-border/60 bg-default/30 px-2.5 py-2">
            <Segmented
              value={mode}
              onChange={(value) => run(value)}
              options={[
                { value: "encode", label: "编码" },
                { value: "decode", label: "解码" },
              ]}
            />
            <Button
              size="sm"
              variant="ghost"
              className="text-muted-foreground"
              onClick={() => {
                setText(result);
                setMode(mode === "encode" ? "decode" : "encode");
                setError("");
              }}
              disabled={!result}
            >
              结果作为输入
            </Button>
            <Button
              size="sm"
              variant="ghost"
              className="text-muted-foreground"
              onClick={() => setText("")}
            >
              <Eraser /> 清空
            </Button>
          </Toolbar>

          <div className="grid gap-3 lg:grid-cols-2">
            <Field
              label={mode === "encode" ? "原始文本" : "Base64"}
              action={
                <Badge variant="outline">
                  {new Blob([text]).size} B
                </Badge>
              }
            >
              <Textarea
                value={text}
                onChange={(event) => {
                  setText(event.target.value);
                  setError("");
                }}
                className="h-[calc(100dvh-220px)] min-h-[240px] resize-none"
                placeholder={mode === "encode" ? "输入要编码的文本" : "粘贴 Base64 字符串"}
              />
            </Field>
            <Field
              label={mode === "encode" ? "Base64" : "解码结果"}
              action={<CopyButton value={result} size="xs" />}
            >
              <pre
                className={cn(
                  "h-[calc(100dvh-220px)] min-h-[240px] overflow-auto whitespace-pre-wrap break-words rounded-lg border bg-default/30 p-3 font-mono text-[12.5px] leading-relaxed",
                  error && "border-destructive/40 bg-destructive/5",
                )}
              >
                {error ? (
                  <span className="text-destructive">解码失败：{error}</span>
                ) : (
                  result || (
                    <span className="text-muted-foreground/60">
                      {mode === "encode" ? "编码结果" : "解码结果"}会显示在这里
                    </span>
                  )
                )}
              </pre>
            </Field>
          </div>
        </div>
      ) : (
        <FilePanel />
      )}
    </div>
  );
}

function FilePanel() {
  const [fileInfo, setFileInfo] = useState<{ name: string; size: number; base64: string } | null>(
    null,
  );
  const [downloadName, setDownloadName] = useState("decoded.bin");
  const [downloadError, setDownloadError] = useState("");
  const fileRef = useRef<HTMLInputElement>(null);

  async function onFile(file: File | undefined) {
    if (!file) return;
    const buffer = await file.arrayBuffer();
    let binary = "";
    const bytes = new Uint8Array(buffer);
    const chunk = 0x8000;
    for (let i = 0; i < bytes.length; i += chunk) {
      binary += String.fromCharCode(...bytes.subarray(i, i + chunk));
    }
    setFileInfo({ name: file.name, size: file.size, base64: btoa(binary) });
  }

  function download() {
    setDownloadError("");
    try {
      const base64 = fileInfo?.base64 ?? "";
      if (!base64) return;
      const binary = atob(base64.replace(/\s+/g, ""));
      const bytes = new Uint8Array(binary.length);
      for (let i = 0; i < binary.length; i += 1) bytes[i] = binary.charCodeAt(i);
      const url = URL.createObjectURL(new Blob([bytes]));
      const anchor = document.createElement("a");
      anchor.href = url;
      anchor.download = downloadName || "decoded.bin";
      anchor.click();
      URL.revokeObjectURL(url);
    } catch {
      setDownloadError("Base64 无法转换为文件，请检查内容");
    }
  }

  return (
    <div className="space-y-4">
      <Panel className="space-y-4">
        <div className="flex flex-wrap items-center gap-2">
          <Button size="sm" onClick={() => fileRef.current?.click()}>
            <Upload /> 选择文件
          </Button>
          <input
            ref={fileRef}
            type="file"
            className="hidden"
            onChange={(event) => onFile(event.target.files?.[0])}
          />
          {fileInfo && (
            <span className="text-xs text-muted-foreground">
              {fileInfo.name} · {formatBytes(fileInfo.size)}
            </span>
          )}
        </div>

        <Field
          label="文件的 Base64"
          action={<CopyButton value={fileInfo?.base64 ?? ""} size="xs" />}
        >
          <pre className="max-h-[240px] min-h-[120px] overflow-auto whitespace-pre-wrap break-all rounded-lg border bg-default/30 p-3 font-mono text-[12px] leading-relaxed">
            {fileInfo?.base64 || (
              <span className="text-muted-foreground/60">选择文件后在此显示 Base64</span>
            )}
          </pre>
        </Field>
      </Panel>

      <Panel className="space-y-3">
        <div className="flex items-center gap-2 text-sm font-medium">
          <FileUp className="size-4 text-primary" /> Base64 还原为文件
        </div>
        <p className="text-xs text-muted-foreground">
          粘贴 Base64 内容到上方后会使用同一份数据导出；也可以直接点击下载。
        </p>
        <div className="flex flex-wrap items-end gap-2">
          <Field label="文件名" className="w-56">
            <Input
              value={downloadName}
              onChange={(event) => setDownloadName(event.target.value)}
              className="h-9"
            />
          </Field>
          <Button size="sm" onClick={download} disabled={!fileInfo}>
            <Download /> 下载文件
          </Button>
        </div>
        {downloadError && <p className="text-xs text-destructive">{downloadError}</p>}
      </Panel>
    </div>
  );
}
