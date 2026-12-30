"use client";

import { useState } from "react";
import { ChevronRight } from "lucide-react";
import { cn } from "@/lib/utils";
import { CopyButton } from "@/components/copy-button";

function typeOf(value: unknown) {
  if (value === null) return "null";
  if (Array.isArray(value)) return "array";
  return typeof value;
}

function PrimitiveValue({ value }: { value: unknown }) {
  if (typeof value === "string") {
    return <span className="break-all text-emerald-600 dark:text-emerald-400">"{value}"</span>;
  }
  if (typeof value === "number") {
    return <span className="text-sky-600 dark:text-sky-400">{String(value)}</span>;
  }
  if (typeof value === "boolean") {
    return <span className="text-amber-600 dark:text-amber-400">{String(value)}</span>;
  }
  if (value === null) {
    return <span className="text-rose-500 dark:text-rose-400">null</span>;
  }
  return <span className="text-muted-foreground">{String(value)}</span>;
}

function JsonNode({
  label,
  value,
  depth,
}: {
  label: string;
  value: unknown;
  depth: number;
}) {
  const [open, setOpen] = useState(depth < 2);
  const type = typeOf(value);
  const isBranch = type === "object" || type === "array";

  const entries = isBranch
    ? Array.isArray(value)
      ? value.map((item, index) => [String(index), item] as const)
      : Object.entries(value as Record<string, unknown>)
    : [];

  return (
    <div className="font-mono text-[12.5px] leading-6">
      <div
        className={cn(
          "group flex items-start gap-1 rounded px-1.5 hover:bg-default/60",
          isBranch && "cursor-pointer"
        )}
        onClick={() => isBranch && setOpen((current) => !current)}
      >
        <span className="flex size-5 shrink-0 items-center justify-center">
          {isBranch ? (
            <ChevronRight
              className={cn(
                "size-3.5 text-muted-foreground transition-transform",
                open && "rotate-90"
              )}
            />
          ) : (
            <span className="size-1.5 rounded-full bg-border" />
          )}
        </span>
        <span className="shrink-0 text-violet-600 dark:text-violet-400">
          {label}
          <span className="text-muted-foreground">: </span>
        </span>
        {isBranch ? (
          <span className="flex min-w-0 items-center gap-1.5">
            <span className="text-muted-foreground">
              {Array.isArray(value) ? "[" : "{"}
              <span className="mx-1 text-[11px] text-muted-foreground/60">
                {entries.length} {Array.isArray(value) ? "项" : "字段"}
              </span>
              {Array.isArray(value) ? "]" : "}"}
            </span>
            {!open && entries.length > 0 && (
              <span className="text-[11px] text-muted-foreground/50">…</span>
            )}
          </span>
        ) : (
          <PrimitiveValue value={value} />
        )}
        <span className="ml-auto opacity-0 transition-opacity group-hover:opacity-100">
          <CopyButton
            value={
              typeof value === "string" ? value : JSON.stringify(value, null, 2) ?? ""
            }
            size="icon-sm"
            label="复制节点"
          />
        </span>
      </div>

      {isBranch && open && entries.length > 0 && (
        <div className="ml-[11px] border-l border-border/60 pl-1">
          {entries.map(([key, item]) => (
            <JsonNode key={key} label={key} value={item} depth={depth + 1} />
          ))}
        </div>
      )}
    </div>
  );
}

export function JsonTree({ value }: { value: unknown }) {
  return (
    <div className="min-h-0 flex-1 overflow-auto p-2">
      <JsonNode label="$" value={value} depth={0} />
    </div>
  );
}
