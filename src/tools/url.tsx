"use client";

import { useMemo, useState } from "react";
import { ArrowDownUp, Eraser, ListTree } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { CopyButton } from "@/components/copy-button";
import { Field, Panel, Toolbar } from "@/components/field";
import { Segmented } from "@/components/segmented";
import { usePersistentState } from "@/lib/use-persistent-state";
import { cn } from "@/lib/utils";

type Kind = "component" | "uri";

export default function UrlTool() {
  const [tab, setTab] = useState<"codec" | "query">("codec");

  return (
    <div className="space-y-3">
      <Segmented
        value={tab}
        onChange={setTab}
        options={[
          { value: "codec", label: "编解码" },
          { value: "query", label: "查询参数" },
        ]}
      />
      {tab === "codec" ? <CodecPanel /> : <QueryPanel />}
    </div>
  );
}

function CodecPanel() {
  const [value, setValue] = usePersistentState(
    "url:input",
    "https://example.com/search?q=你好 世界&tag=a&tag=b&from=文档",
  );
  const [kind, setKind] = useState<Kind>("component");
  const [mode, setMode] = useState<"encode" | "decode">("encode");
  const [error, setError] = useState("");

  const result = useMemo(() => {
    try {
      if (!value) return "";
      if (mode === "encode") {
        return kind === "component" ? encodeURIComponent(value) : encodeURI(value);
      }
      return kind === "component" ? decodeURIComponent(value) : decodeURI(value);
    } catch {
      return "";
    }
  }, [value, mode, kind]);

  return (
    <div className="space-y-3">
      <Toolbar className="rounded-lg border border-border/60 bg-default/30 px-2.5 py-2">
        <Segmented
          value={kind}
          onChange={setKind}
          options={[
            { value: "component", label: "组件值" },
            { value: "uri", label: "完整 URI" },
          ]}
        />
        <Segmented
          value={mode}
          onChange={(next) => {
            setMode(next);
            if (next === "decode") {
              try {
                kind === "component" ? decodeURIComponent(value) : decodeURI(value);
                setError("");
              } catch {
                setError("内容包含无效的百分号编码");
              }
            } else {
              setError("");
            }
          }}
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
            setValue(result);
            setMode(mode === "encode" ? "decode" : "encode");
          }}
          disabled={!result}
        >
          <ArrowDownUp /> 结果作为输入
        </Button>
        <Button
          size="sm"
          variant="ghost"
          className="text-muted-foreground"
          onClick={() => setValue("")}
        >
          <Eraser /> 清空
        </Button>
      </Toolbar>

      <div className="grid gap-3 lg:grid-cols-2">
        <Field label={mode === "encode" ? "原始内容" : "编码后的内容"}>
          <Textarea
            value={value}
            onChange={(event) => {
              setValue(event.target.value);
              setError("");
            }}
            className="h-[calc(100dvh-220px)] min-h-[220px] resize-none"
          />
        </Field>
        <Field label="结果" action={<CopyButton value={result} size="xs" />}>
          <pre
            className={cn(
              "h-[calc(100dvh-220px)] min-h-[220px] overflow-auto whitespace-pre-wrap break-all rounded-lg border bg-default/30 p-3 font-mono text-[12.5px] leading-relaxed",
              error && "border-destructive/40 bg-destructive/5",
            )}
          >
            {error ? (
              <span className="text-destructive">{error}</span>
            ) : (
              result || <span className="text-muted-foreground/60">结果会显示在这里</span>
            )}
          </pre>
        </Field>
      </div>

      <p className="text-xs text-muted-foreground">
        「组件值」对应 encodeURIComponent，会编码 / ? & = 等符号；「完整 URI」对应
        encodeURI，保留 URL 结构符号。
      </p>
    </div>
  );
}

function QueryPanel() {
  const [value, setValue] = usePersistentState(
    "url:query",
    "https://example.com/search?q=你好&tag=a&tag=b&page=2&empty=",
  );

  const parsed = useMemo(() => {
    try {
      const raw = value.includes("?") ? value : `?${value}`;
      const query = raw.split("#")[0]?.split("?").slice(1).join("?") ?? "";
      const params = [...new URLSearchParams(query).entries()];
      return { ok: true as const, params };
    } catch (error) {
      return {
        ok: false as const,
        error: error instanceof Error ? error.message : "解析失败",
      };
    }
  }, [value]);

  const asJson = useMemo(() => {
    if (!parsed.ok) return "";
    const grouped: Record<string, string | string[]> = {};
    for (const [key, item] of parsed.params) {
      const current = grouped[key];
      if (current === undefined) grouped[key] = item;
      else if (Array.isArray(current)) current.push(item);
      else grouped[key] = [current, item];
    }
    return JSON.stringify(grouped, null, 2);
  }, [parsed]);

  return (
    <div className="space-y-3">
      <Field
        label="URL 或查询字符串"
        action={
          <Badge variant="outline">
            <ListTree className="size-3" />
            {parsed.ok ? `${parsed.params.length} 个参数` : "解析失败"}
          </Badge>
        }
      >
        <Textarea
          value={value}
          onChange={(event) => setValue(event.target.value)}
          className="h-24 resize-none"
          placeholder="https://example.com?q=hello&page=1"
        />
      </Field>

      {parsed.ok ? (
        <Panel className="p-0">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b bg-default/40 text-xs text-muted-foreground">
                <tr>
                  <th className="px-4 py-2 font-medium">键</th>
                  <th className="px-4 py-2 font-medium">值</th>
                </tr>
              </thead>
              <tbody>
                {parsed.params.length === 0 && (
                  <tr>
                    <td colSpan={2} className="px-4 py-8 text-center text-muted-foreground">
                      没有查询参数
                    </td>
                  </tr>
                )}
                {parsed.params.map(([key, item], index) => (
                  <tr key={`${key}-${index}`} className="border-b border-border/50 last:border-0">
                    <td className="px-4 py-2 font-mono text-[12.5px] text-violet-600 dark:text-violet-400">
                      {key}
                    </td>
                    <td className="px-4 py-2 font-mono text-[12.5px] break-all">{item}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Panel>
      ) : (
        <p className="text-sm text-destructive">{parsed.error}</p>
      )}

      <Field
        label="按 JSON 分组（同名参数合并为数组）"
        action={<CopyButton value={asJson} size="xs" />}
      >
        <pre className="max-h-64 overflow-auto rounded-lg border bg-default/30 p-3 font-mono text-[12.5px]">
          {asJson || <span className="text-muted-foreground/60">—</span>}
        </pre>
      </Field>
    </div>
  );
}
