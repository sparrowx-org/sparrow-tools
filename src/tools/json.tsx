"use client";

import { useMemo, useState, type ReactNode } from "react";
import * as yaml from "js-yaml";
import { JSONPath } from "jsonpath-plus";
import {
  AlertCircle,
  ArrowDownAZ,
  Braces,
  CheckCircle2,
  Code2,
  Copy,
  Download,
  Eraser,
  FileJson,
  IndentIncrease,
  Minimize2,
  Network,
  Search,
  Sparkles,
  Table2,
  Wand2,
} from "lucide-react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { CopyButton } from "@/components/copy-button";
import { JsonEditor } from "@/components/json-editor";
import { JsonTree } from "@/components/json-tree";
import { DocTabBar, useJsonDocs } from "@/components/json-tabs";
import { Segmented } from "@/components/segmented";
import {
  escapeJsonString,
  escapeJsonUnicode,
  sortJsonKeys,
  unescapeString,
} from "@/lib/json-utils";
import { generateTypeScript } from "@/lib/ts-type";
import { usePersistentState } from "@/lib/use-persistent-state";
import { cn } from "@/lib/utils";

const SAMPLE = `{
  "name": "Sparrow Tools",
  "version": "0.1.0",
  "private": true,
  "features": ["json", "hash", "timestamp"],
  "author": { "name": "Sparrow", "url": "https://example.com" },
  "stars": 128,
  "active": true,
  "deprecated": null
}`;

type ParseResult =
  | { ok: true; value: unknown }
  | { ok: false; error: string };

export default function JsonTool() {
  const docsApi = useJsonDocs();
  const input = docsApi.active?.content ?? "";
  const setInput = docsApi.setContent;
  const [indent, setIndent] = usePersistentState("json:indent", "2");

  const indentValue = indent === "tab" ? "\t" : Number(indent);

  const parsed = useMemo<ParseResult>(() => {
    try {
      return { ok: true, value: JSON.parse(input) };
    } catch (error) {
      return {
        ok: false,
        error: error instanceof Error ? error.message : String(error),
      };
    }
  }, [input]);

  const formatted = useMemo(
    () => (parsed.ok ? JSON.stringify(parsed.value, null, indentValue) : ""),
    [parsed, indentValue],
  );

  const stats = useMemo(() => {
    if (!parsed.ok) return null;
    const value = parsed.value;
    const type = Array.isArray(value)
      ? `数组 · ${value.length} 项`
      : value && typeof value === "object"
        ? `对象 · ${Object.keys(value).length} 个字段`
        : typeof value;
    return {
      type,
      lines: input ? input.split("\n").length : 0,
      bytes: new Blob([input]).size,
    };
  }, [parsed, input]);

  function applyFormat(options: { minify?: boolean; sort?: boolean } = {}) {
    if (!parsed.ok) return;
    const value = options.sort ? sortJsonKeys(parsed.value) : parsed.value;
    setInput(JSON.stringify(value, null, options.minify ? 0 : indentValue));
  }

  function download() {
    const blob = new Blob([input], { type: "application/json;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = "data.json";
    anchor.click();
    URL.revokeObjectURL(url);
  }

  return (
    <Tabs defaultValue="format" className="flex min-h-0 flex-1 flex-col overflow-hidden rounded-lg border border-border/70">
      {/* 文档标签栏 */}
      <DocTabBar
        docs={docsApi.docs}
        activeId={docsApi.activeId}
        onSelect={docsApi.setActiveId}
        onClose={docsApi.closeDoc}
        onAdd={docsApi.addDoc}
        onRename={docsApi.setName}
      />

      {/* 功能区：视图切换 + 文档操作 */}
      <div className="flex shrink-0 flex-wrap items-center gap-1 border-b border-border/60 bg-muted/20 px-2 py-1.5">
        <div className="-mx-0.5 flex min-w-0 max-w-full items-center gap-1 overflow-x-auto px-0.5 pb-0.5">
        <TabsList className="h-8 flex-nowrap rounded-md bg-transparent p-0">
          <TabsTrigger value="format" className="h-7 gap-1.5 rounded-md px-2.5 text-[13px]">
            <FileJson className="size-3.5" /> 编辑
          </TabsTrigger>
          <TabsTrigger value="tree" className="h-7 gap-1.5 rounded-md px-2.5 text-[13px]">
            <Network className="size-3.5" /> 树形
          </TabsTrigger>
          <TabsTrigger value="table" className="h-7 gap-1.5 rounded-md px-2.5 text-[13px]">
            <Table2 className="size-3.5" /> 表格
          </TabsTrigger>
          <TabsTrigger value="query" className="h-7 gap-1.5 rounded-md px-2.5 text-[13px]">
            <Search className="size-3.5" /> 查询
          </TabsTrigger>
          <TabsTrigger value="yaml" className="h-7 gap-1.5 rounded-md px-2.5 text-[13px]">
            <Sparkles className="size-3.5" /> YAML
          </TabsTrigger>
          <TabsTrigger value="types" className="h-7 gap-1.5 rounded-md px-2.5 text-[13px]">
            <Code2 className="size-3.5" /> 类型
          </TabsTrigger>
        </TabsList>
        </div>

        <span className="mx-1 hidden h-4 w-px bg-border sm:block" />

        <ActionButton onClick={() => applyFormat()} disabled={!parsed.ok} title="格式化">
          <Wand2 /> 格式化
        </ActionButton>
        <ActionButton
          onClick={() => applyFormat({ minify: true })}
          disabled={!parsed.ok}
          title="压缩为单行"
        >
          <Minimize2 /> 压缩
        </ActionButton>
        <ActionButton
          onClick={() => applyFormat({ sort: true })}
          disabled={!parsed.ok}
          title="按字母排序键名"
        >
          <ArrowDownAZ /> 排序
        </ActionButton>
        <ActionButton onClick={() => setInput(unescapeString(input))} title="去除转义字符">
          <Code2 /> 去转义
        </ActionButton>
        <ActionButton onClick={() => setInput(escapeJsonString(input))} title="转义为 JSON 字符串">
          <Braces /> 转义
        </ActionButton>
        <ActionButton
          onClick={() => setInput(escapeJsonUnicode(input))}
          title="转义并把非 ASCII 字符转为 \\uXXXX"
        >
          <Braces /> Unicode 转义
        </ActionButton>
        <ActionButton onClick={() => setIndent((current) => (current === "2" ? "4" : "2"))}>
          <IndentIncrease /> {indent === "tab" ? "Tab" : `${indent} 空格`}
        </ActionButton>

        <div className="ml-auto flex items-center gap-1">
          <ActionButton onClick={download} disabled={!input} title="下载 .json">
            <Download /> 下载
          </ActionButton>
          <ActionButton onClick={() => setInput(SAMPLE)} title="载入示例">
            <Sparkles /> 示例
          </ActionButton>
          <ActionButton onClick={() => setInput("")} disabled={!input} title="清空">
            <Eraser /> 清空
          </ActionButton>
          <ActionButton
            onClick={() => navigator.clipboard.writeText(input)}
            disabled={!input}
            title="复制 JSON"
          >
            <Copy /> 复制
          </ActionButton>
        </div>
      </div>

      {/* 内容区 */}
      <div className="flex min-h-0 flex-1 flex-col bg-background">
        <TabsContent value="format" className="flex min-h-0 flex-1 flex-col data-[state=inactive]:hidden">
          <JsonEditor
            value={input}
            onChange={setInput}
            className={cn("h-full", !parsed.ok && "border-0")}
          />
        </TabsContent>

        <TabsContent value="tree" className="flex min-h-0 flex-1 flex-col data-[state=inactive]:hidden">
          {parsed.ok ? (
            <>
              <div className="flex shrink-0 items-center justify-between border-b border-border/60 px-3 py-1.5 text-[11px] text-muted-foreground">
                <span>点击对象 / 数组可展开或折叠，悬停节点可复制。</span>
                <CopyButton value={formatted} label="复制全部" />
              </div>
              <JsonTree value={parsed.value} />
            </>
          ) : (
            <ErrorState message={parsed.error} />
          )}
        </TabsContent>

        <TabsContent value="table" className="flex min-h-0 flex-1 flex-col data-[state=inactive]:hidden">
          <TablePanel parsed={parsed} />
        </TabsContent>

        <TabsContent value="query" className="flex min-h-0 flex-1 flex-col data-[state=inactive]:hidden">
          <QueryPanel parsed={parsed} />
        </TabsContent>

        <TabsContent value="yaml" className="flex min-h-0 flex-1 flex-col data-[state=inactive]:hidden">
          <YamlPanel parsed={parsed} />
        </TabsContent>

        <TabsContent value="types" className="flex min-h-0 flex-1 flex-col data-[state=inactive]:hidden">
          <TypesPanel parsed={parsed} />
        </TabsContent>
      </div>

      {/* 状态栏 */}
      <div className="flex shrink-0 flex-wrap items-center gap-x-3 gap-y-1 border-t border-border/60 bg-muted/20 px-3 py-1 text-[11px] text-muted-foreground">
        {parsed.ok ? (
          <span className="inline-flex items-center gap-1 text-emerald-600 dark:text-emerald-400">
            <CheckCircle2 className="size-3" />
            {input.trim() ? "语法有效" : "等待输入"}
          </span>
        ) : (
          <span className="inline-flex items-center gap-1 text-destructive">
            <AlertCircle className="size-3" />
            {parsed.error}
          </span>
        )}
        <span className="text-border">|</span>
        <span>JSON</span>
        {stats && (
          <>
            <span className="text-border">|</span>
            <span>{stats.type}</span>
            <span className="text-border">|</span>
            <span>
              {stats.lines} 行 · {stats.bytes} B
            </span>
          </>
        )}
        <span className="ml-auto hidden items-center gap-2 lg:flex">
          <span className="inline-flex items-center gap-1">
            <kbd className="rounded border bg-muted px-1 py-0.5 font-sans text-[10px]">⌘F</kbd>
            查找
          </span>
          <span className="inline-flex items-center gap-1">
            <kbd className="rounded border bg-muted px-1 py-0.5 font-sans text-[10px]">⌘H</kbd>
            替换
          </span>
          <span className="inline-flex items-center gap-1">
            <kbd className="rounded border bg-muted px-1 py-0.5 font-sans text-[10px]">⌘Z</kbd>
            撤销
          </span>
        </span>
      </div>
    </Tabs>
  );
}

function ActionButton({
  children,
  onClick,
  disabled,
  title,
}: {
  children: ReactNode;
  onClick: () => void;
  disabled?: boolean;
  title?: string;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      title={title}
      className="inline-flex h-7 items-center gap-1.5 rounded-md px-2 text-[12.5px] text-muted-foreground transition-colors hover:bg-accent hover:text-foreground disabled:pointer-events-none disabled:opacity-40 [&_svg]:size-3.5"
    >
      {children}
    </button>
  );
}

interface ArraySource {
  label: string;
  value: unknown[];
}

function collectArrays(value: unknown): ArraySource[] {
  if (Array.isArray(value)) return [{ label: "$", value }];
  if (value && typeof value === "object") {
    return Object.entries(value as Record<string, unknown>).flatMap(([key, item]) =>
      Array.isArray(item) ? [{ label: `$.${key}`, value: item }] : [],
    );
  }
  return [];
}

function TablePanel({ parsed }: { parsed: ParseResult }) {
  const [index, setIndex] = useState(0);

  const sources = useMemo(
    () => (parsed.ok ? collectArrays(parsed.value) : []),
    [parsed],
  );
  const selected = sources[Math.min(index, sources.length - 1)];
  const rows = selected?.value.slice(0, 200) ?? [];
  const objectRows = rows.filter(
    (row): row is Record<string, unknown> =>
      row !== null && typeof row === "object" && !Array.isArray(row),
  );
  const columns = useMemo(() => {
    const keys: string[] = [];
    for (const row of objectRows) {
      for (const key of Object.keys(row)) {
        if (!keys.includes(key)) keys.push(key);
      }
    }
    return keys;
  }, [objectRows]);

  if (!parsed.ok) return <ErrorState message={parsed.error} />;

  if (!selected) {
    return (
      <div className="flex min-h-0 flex-1 items-center justify-center p-8 text-center text-sm text-muted-foreground">
        当前 JSON 中没有数组。表格视图适合展示对象数组，例如
        <code className="mx-1 rounded bg-muted px-1.5 py-0.5 font-mono text-xs">
          [{`{"id": 1}`}, {`{"id": 2}`}]
        </code>
        。
      </div>
    );
  }

  if (objectRows.length === 0) {
    return (
      <div className="flex min-h-0 flex-1 flex-col gap-3 p-3">
        <ArrayPicker
          sources={sources}
          index={Math.min(index, sources.length - 1)}
          onChange={setIndex}
        />
        <div className="rounded-lg border border-dashed p-8 text-center text-sm text-muted-foreground">
          该数组包含 {selected.value.length} 个非对象元素，暂不支持表格展示。
        </div>
      </div>
    );
  }

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-b border-border/60 px-3 py-1.5">
        <ArrayPicker
          sources={sources}
          index={Math.min(index, sources.length - 1)}
          onChange={setIndex}
        />
        <span className="text-[11px] text-muted-foreground">
          {selected.value.length} 行 · {columns.length} 列
          {selected.value.length > 200 && " · 仅展示前 200 行"}
        </span>
      </div>

      <div className="min-h-0 flex-1 overflow-auto">
        <table className="w-full border-collapse text-left text-sm">
          <thead className="sticky top-0 z-10 bg-muted/90 backdrop-blur">
            <tr>
              <th className="whitespace-nowrap border-b px-3 py-2 text-[11px] font-medium text-muted-foreground">
                #
              </th>
              {columns.map((column) => (
                <th
                  key={column}
                  className="whitespace-nowrap border-b px-3 py-2 font-mono text-[11px] font-medium text-violet-600 dark:text-violet-400"
                >
                  {column}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {objectRows.map((row, rowIndex) => (
              <tr key={rowIndex} className="border-b border-border/50 last:border-0 hover:bg-muted/30">
                <td className="px-3 py-1.5 font-mono text-[10px] text-muted-foreground/60">
                  {rowIndex + 1}
                </td>
                {columns.map((column) => {
                  const cell = row[column];
                  return (
                    <td key={column} className="max-w-[320px] px-3 py-1.5 align-top">
                      {cell === undefined ? (
                        <span className="text-muted-foreground/40">—</span>
                      ) : cell === null ? (
                        <span className="font-mono text-[11.5px] text-rose-500">null</span>
                      ) : typeof cell === "object" ? (
                        <code className="block truncate font-mono text-[11.5px] text-muted-foreground">
                          {JSON.stringify(cell)}
                        </code>
                      ) : (
                        <span className="break-words font-mono text-[12px]">{String(cell)}</span>
                      )}
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function ArrayPicker({
  sources,
  index,
  onChange,
}: {
  sources: ArraySource[];
  index: number;
  onChange: (index: number) => void;
}) {
  if (sources.length <= 1) {
    return <span className="font-mono text-xs text-muted-foreground">{sources[0]?.label}</span>;
  }
  return (
    <div className="flex items-center gap-2">
      <span className="text-xs text-muted-foreground">数据源</span>
      <Select
        value={String(index)}
        onValueChange={(value) => onChange(Number(value))}
      >
        <SelectTrigger className="h-8 w-auto min-w-[10rem]">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {sources.map((source, sourceIndex) => (
            <SelectItem key={source.label} value={String(sourceIndex)}>
              {source.label} ({source.value.length})
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  );
}

const QUERY_PRESETS = ["$..name", "$.features[*]", "$.*", "$..*"];

function QueryPanel({ parsed }: { parsed: ParseResult }) {
  const [expression, setExpression] = usePersistentState("json:query", "$..name");

  const query = useMemo(() => {
    if (!parsed.ok) return { error: parsed.error, result: "" };
    if (!expression.trim()) return { error: "", result: "" };
    try {
      const result = JSONPath({
        path: expression,
        json: parsed.value as object,
        wrap: true,
      });
      return { error: "", result: JSON.stringify(result, null, 2) };
    } catch (error) {
      return {
        error: error instanceof Error ? error.message : "JSONPath 表达式无效",
        result: "",
      };
    }
  }, [parsed, expression]);

  const count = useMemo(() => {
    if (!query.result) return 0;
    try {
      return (JSON.parse(query.result) as unknown[]).length;
    } catch {
      return 0;
    }
  }, [query.result]);

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div className="flex shrink-0 flex-wrap items-center gap-2 border-b border-border/60 px-3 py-2">
        <span className="text-[11px] text-muted-foreground">JSONPath</span>
        <Input
          value={expression}
          onChange={(event) => setExpression(event.target.value)}
          className="h-8 w-full max-w-xs font-mono text-[12.5px]"
          placeholder="例如 $..name"
          spellCheck={false}
        />
        {QUERY_PRESETS.map((preset) => (
          <button
            key={preset}
            type="button"
            onClick={() => setExpression(preset)}
            className="rounded-full border px-2 py-0.5 font-mono text-[11px] text-muted-foreground transition-colors hover:border-primary/40 hover:text-foreground"
          >
            {preset}
          </button>
        ))}
        <span className="ml-auto flex items-center gap-1">
          <Badge variant={query.error ? "destructive" : "outline"}>
            {query.error ? "表达式错误" : `${count} 个结果`}
          </Badge>
          <CopyButton value={query.result} size="icon-sm" label="复制结果" />
        </span>
      </div>

      {query.error ? (
        <div className="min-h-0 flex-1 overflow-auto p-3">
          <ErrorState message={query.error} />
        </div>
      ) : (
        <pre className="min-h-0 flex-1 overflow-auto p-3 font-mono text-[12.5px] leading-relaxed">
          {query.result || (
            <span className="text-muted-foreground/60">
              输入 JSONPath 表达式后在此显示查询结果
            </span>
          )}
        </pre>
      )}
    </div>
  );
}

function YamlPanel({ parsed }: { parsed: ParseResult }) {
  const [direction, setDirection] = useState<"json2yaml" | "yaml2json">("json2yaml");
  const [yamlInput, setYamlInput] = usePersistentState(
    "json:yaml-input",
    "name: Sparrow Tools\nversion: 0.1.0\nfeatures:\n  - json\n  - hash\n",
  );

  const result = useMemo(() => {
    try {
      if (direction === "json2yaml") {
        if (!parsed.ok) return { error: parsed.error, value: "" };
        return {
          error: "",
          value: yaml.dump(parsed.value, { indent: 2, lineWidth: 120, noRefs: true }),
        };
      }
      const value = yaml.load(yamlInput);
      return { error: "", value: JSON.stringify(value, null, 2) };
    } catch (error) {
      return {
        error: error instanceof Error ? error.message : String(error),
        value: "",
      };
    }
  }, [direction, parsed, yamlInput]);

  const jsonText = useMemo(
    () => (parsed.ok ? JSON.stringify(parsed.value, null, 2) : ""),
    [parsed],
  );

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div className="flex shrink-0 items-center gap-1 border-b border-border/60 px-2 py-1.5">
        <Segmented
          value={direction}
          onChange={setDirection}
          options={[
            { value: "json2yaml", label: "JSON → YAML" },
            { value: "yaml2json", label: "YAML → JSON" },
          ]}
        />
        <span className="ml-2 hidden text-[11px] text-muted-foreground sm:inline">
          {direction === "json2yaml" ? "来源为编辑区中的 JSON" : "在左侧输入 YAML"}
        </span>
        <span className="ml-auto">
          <CopyButton value={result.value} size="icon-sm" label="复制结果" />
        </span>
      </div>

      <div className="grid min-h-0 flex-1 gap-px bg-border/60 lg:grid-cols-2">
        <div className="flex min-h-0 flex-col bg-background">
          <span className="shrink-0 border-b border-border/40 px-3 py-1 text-[11px] text-muted-foreground">
            {direction === "json2yaml" ? "JSON" : "YAML"}
          </span>
          {direction === "json2yaml" ? (
            <pre className="min-h-0 flex-1 overflow-auto whitespace-pre-wrap break-words p-3 font-mono text-[12.5px] leading-relaxed">
              {jsonText || (
                <span className="text-destructive">无法解析：{parsed.ok ? "" : parsed.error}</span>
              )}
            </pre>
          ) : (
            <Textarea
              value={yamlInput}
              onChange={(event) => setYamlInput(event.target.value)}
              className="min-h-0 flex-1 resize-none rounded-none border-0 p-3 shadow-none focus-visible:ring-0"
            />
          )}
        </div>
        <div className="flex min-h-0 flex-col bg-background">
          <span className="shrink-0 border-b border-border/40 px-3 py-1 text-[11px] text-muted-foreground">
            {direction === "json2yaml" ? "YAML" : "JSON"}
          </span>
          <pre className="min-h-0 flex-1 overflow-auto whitespace-pre-wrap break-words p-3 font-mono text-[12.5px] leading-relaxed">
            {result.error ? (
              <span className="text-destructive">{result.error}</span>
            ) : (
              result.value || (
                <span className="text-muted-foreground/60">转换结果会显示在这里</span>
              )
            )}
          </pre>
        </div>
      </div>
    </div>
  );
}

function TypesPanel({ parsed }: { parsed: ParseResult }) {
  const [name, setName] = usePersistentState("json:type-name", "Root");
  const result = useMemo(
    () => (parsed.ok ? generateTypeScript(parsed.value, name) : ""),
    [parsed, name],
  );

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div className="flex shrink-0 items-center gap-2 border-b border-border/60 px-3 py-1.5">
        <span className="text-[11px] text-muted-foreground">类型名称</span>
        <Input
          value={name}
          onChange={(event) => setName(event.target.value)}
          className="h-7 w-40 font-mono text-[12.5px]"
          placeholder="Root"
        />
        <span className="hidden text-[11px] text-muted-foreground sm:inline">
          根据编辑区中的 JSON 自动推断 TypeScript 类型
        </span>
        <span className="ml-auto">
          <CopyButton value={result} size="icon-sm" label="复制类型" />
        </span>
      </div>

      {parsed.ok ? (
        <pre className="min-h-0 flex-1 overflow-auto p-3 font-mono text-[12.5px] leading-relaxed">
          {result}
        </pre>
      ) : (
        <div className="min-h-0 flex-1 overflow-auto p-3">
          <ErrorState message={parsed.error} />
        </div>
      )}
    </div>
  );
}

function ErrorState({ message }: { message: string }) {
  return (
    <div className="flex items-start gap-2 rounded-lg border border-destructive/40 bg-destructive/5 p-4 text-sm text-destructive">
      <AlertCircle className="mt-0.5 size-4 shrink-0" />
      <div className="min-w-0">
        <p className="font-medium">JSON 解析失败</p>
        <p className="mt-1 break-words font-mono text-xs opacity-90">{message}</p>
      </div>
    </div>
  );
}
