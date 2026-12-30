"use client";

import { useMemo } from "react";
import { AlertCircle, CheckCircle2 } from "lucide-react";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Field, Panel } from "@/components/field";
import { usePersistentState } from "@/lib/use-persistent-state";
import { cn } from "@/lib/utils";

const FLAGS = [
  { flag: "g", label: "全局" },
  { flag: "i", label: "忽略大小写" },
  { flag: "m", label: "多行" },
  { flag: "s", label: "点匹配换行" },
  { flag: "u", label: "Unicode" },
] as const;

export default function RegexTool() {
  const [pattern, setPattern] = usePersistentState("regex:pattern", "(\\w+)@(\\w+\\.\\w+)");
  const [flags, setFlags] = usePersistentState("regex:flags", "g");
  const [text, setText] = usePersistentState(
    "regex:text",
    `联系 alice${"@"}example.com 或 bob${"@"}demo.org 获取更多信息。`,
  );
  const [replacement, setReplacement] = usePersistentState("regex:replacement", "$1 [at] $2");

  const compiled = useMemo(() => {
    try {
      return { ok: true as const, regex: new RegExp(pattern, flags + (flags.includes("g") ? "" : "g")) };
    } catch (error) {
      return {
        ok: false as const,
        error: error instanceof Error ? error.message : "正则表达式无效",
      };
    }
  }, [pattern, flags]);

  const matches = useMemo(() => {
    if (!compiled.ok || !pattern) return [];
    return [...text.matchAll(compiled.regex)];
  }, [compiled, text, pattern]);

  const highlighted = useMemo(() => {
    if (!compiled.ok || !pattern || matches.length === 0) return text;
    const nodes: React.ReactNode[] = [];
    let cursor = 0;
    matches.forEach((match, index) => {
      const start = match.index ?? 0;
      if (start > cursor) nodes.push(text.slice(cursor, start));
      nodes.push(
        <mark
          key={`m-${index}`}
          className="rounded bg-primary/25 px-0.5 text-foreground ring-1 ring-primary/30"
        >
          {match[0]}
        </mark>,
      );
      cursor = start + match[0].length;
      if (match[0].length === 0) cursor += 1;
    });
    if (cursor < text.length) nodes.push(text.slice(cursor));
    return nodes;
  }, [compiled, text, matches, pattern]);

  const replaced = useMemo(() => {
    if (!compiled.ok) return "";
    try {
      return text.replace(compiled.regex, replacement);
    } catch {
      return "";
    }
  }, [compiled, text, replacement]);

  return (
    <div className="space-y-4">
      <Panel className="space-y-3">
        <Field
          label="正则表达式"
          action={
            compiled.ok ? (
              <Badge variant={pattern ? "success" : "outline"} className="gap-1">
                <CheckCircle2 className="size-3" />
                {pattern ? `${matches.length} 处匹配` : "等待输入"}
              </Badge>
            ) : (
              <Badge variant="destructive" className="gap-1">
                <AlertCircle className="size-3" /> 语法错误
              </Badge>
            )
          }
        >
          <div className="flex items-center gap-1 rounded-lg border bg-transparent px-3 focus-within:border-ring focus-within:ring-2 focus-within:ring-ring/25">
            <span className="font-mono text-sm text-muted-foreground">/</span>
            <Input
              value={pattern}
              onChange={(event) => setPattern(event.target.value)}
              className="h-10 border-0 px-1 font-mono text-[13px] shadow-none focus-visible:ring-0"
              placeholder="输入正则表达式"
              spellCheck={false}
            />
            <span className="font-mono text-sm text-muted-foreground">/{flags}</span>
          </div>
        </Field>

        <div className="flex flex-wrap gap-1.5">
          {FLAGS.map((item) => {
            const active = flags.includes(item.flag);
            return (
              <button
                key={item.flag}
                type="button"
                onClick={() =>
                  setFlags(
                    active
                      ? flags.replace(item.flag, "")
                      : flags + item.flag,
                  )
                }
                className={cn(
                  "inline-flex items-center gap-1 rounded-md border px-2 py-1 text-xs transition-colors",
                  active
                    ? "border-primary/50 bg-primary/10 text-primary"
                    : "text-muted-foreground hover:text-foreground",
                )}
              >
                <span className="font-mono">{item.flag}</span>
                {item.label}
              </button>
            );
          })}
        </div>

        {!compiled.ok && (
          <p className="text-xs text-destructive">{compiled.error}</p>
        )}
      </Panel>

      <div className="grid gap-4 lg:grid-cols-2">
        <Field label="测试文本">
          <Textarea
            value={text}
            onChange={(event) => setText(event.target.value)}
            className="h-[38dvh] min-h-[220px] resize-none"
            placeholder="输入要匹配的文本"
          />
        </Field>
        <Field label="匹配高亮">
          <div className="h-[38dvh] min-h-[220px] overflow-auto whitespace-pre-wrap break-words rounded-lg border bg-default/20 p-3 font-mono text-[12.5px] leading-relaxed">
            {highlighted || (
              <span className="text-muted-foreground/60">匹配结果会高亮显示</span>
            )}
          </div>
        </Field>
      </div>

      {matches.length > 0 && (
        <Panel className="p-0">
          <div className="max-h-72 overflow-auto">
            <table className="w-full text-left text-sm">
              <thead className="sticky top-0 border-b bg-default/60 backdrop-blur text-xs text-muted-foreground">
                <tr>
                  <th className="px-3 py-2 font-medium">#</th>
                  <th className="px-3 py-2 font-medium">匹配</th>
                  <th className="px-3 py-2 font-medium">位置</th>
                  <th className="px-3 py-2 font-medium">分组</th>
                </tr>
              </thead>
              <tbody>
                {matches.map((match, index) => (
                  <tr key={index} className="border-b border-border/50 last:border-0">
                    <td className="px-3 py-2 text-xs text-muted-foreground">{index + 1}</td>
                    <td className="px-3 py-2 font-mono text-[12.5px]">{match[0] || "∅"}</td>
                    <td className="px-3 py-2 font-mono text-[11px] text-muted-foreground">
                      {match.index}
                    </td>
                    <td className="px-3 py-2">
                      <div className="flex flex-wrap gap-1">
                        {match.slice(1).map((group, groupIndex) => (
                          <span
                            key={groupIndex}
                            className="rounded bg-default px-1.5 py-0.5 font-mono text-[11px]"
                          >
                            ${groupIndex + 1}: {group ?? "undefined"}
                          </span>
                        ))}
                        {match.groups &&
                          Object.entries(match.groups).map(([key, value]) => (
                            <span
                              key={key}
                              className="rounded bg-primary/10 px-1.5 py-0.5 font-mono text-[11px] text-primary"
                            >
                              {key}: {value ?? "undefined"}
                            </span>
                          ))}
                        {match.length === 1 && !match.groups && (
                          <span className="text-[11px] text-muted-foreground">—</span>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Panel>
      )}

      <Panel className="space-y-3">
        <Field label="替换为（支持 $1、$<name> 等引用）">
          <Input
            value={replacement}
            onChange={(event) => setReplacement(event.target.value)}
            className="h-9 font-mono text-[13px]"
          />
        </Field>
        <Field label="替换结果">
          <pre className="max-h-48 overflow-auto whitespace-pre-wrap break-words rounded-lg border bg-default/30 p-3 font-mono text-[12.5px] leading-relaxed">
            {replaced || <span className="text-muted-foreground/60">—</span>}
          </pre>
        </Field>
      </Panel>
    </div>
  );
}
