"use client";

import { useMemo } from "react";
import { diffLines } from "diff";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Field, Panel } from "@/components/field";
import { usePersistentState } from "@/lib/use-persistent-state";
import { cn } from "@/lib/utils";

export default function DiffTool() {
  const [left, setLeft] = usePersistentState(
    "diff:left",
    "{\n  \"name\": \"sparrow\",\n  \"version\": \"0.1.0\",\n  \"debug\": true\n}",
  );
  const [right, setRight] = usePersistentState(
    "diff:right",
    "{\n  \"name\": \"sparrow-tools\",\n  \"version\": \"0.2.0\",\n  \"debug\": false\n}",
  );

  const parts = useMemo(() => diffLines(left, right), [left, right]);
  const stats = useMemo(() => {
    let added = 0;
    let removed = 0;
    for (const part of parts) {
      const lines = part.value.split("\n").filter((line, index, array) => {
        return !(index === array.length - 1 && line === "");
      }).length;
      if (part.added) added += lines;
      else if (part.removed) removed += lines;
    }
    return { added, removed };
  }, [parts]);

  return (
    <div className="space-y-4">
      <div className="grid gap-3 lg:grid-cols-2">
        <Field label="原始文本">
          <Textarea
            value={left}
            onChange={(event) => setLeft(event.target.value)}
            className="h-[34dvh] min-h-[220px] resize-none"
            placeholder="粘贴原始内容"
          />
        </Field>
        <Field label="对比文本">
          <Textarea
            value={right}
            onChange={(event) => setRight(event.target.value)}
            className="h-[34dvh] min-h-[220px] resize-none"
            placeholder="粘贴修改后的内容"
          />
        </Field>
      </div>

      <Panel className="p-0">
        <div className="flex items-center justify-between border-b px-4 py-2">
          <span className="text-xs font-medium text-muted-foreground">
            逐行对比
          </span>
          <div className="flex items-center gap-1.5">
            <Badge variant="success">+{stats.added} 新增</Badge>
            <Badge variant="destructive">-{stats.removed} 删除</Badge>
          </div>
        </div>
        <div className="max-h-[46dvh] min-h-[240px] overflow-auto font-mono text-[12.5px] leading-6">
          {parts.map((part, index) => {
            const lines = part.value.split("\n");
            if (lines[lines.length - 1] === "") lines.pop();
            const tone = part.added ? "add" : part.removed ? "remove" : "same";
            return (
              <div key={index}>
                {lines.map((line, lineIndex) => (
                  <div
                    key={lineIndex}
                    className={cn(
                      "flex gap-2 px-3",
                      tone === "add" && "bg-emerald-500/10",
                      tone === "remove" && "bg-rose-500/10",
                    )}
                  >
                    <span
                      className={cn(
                        "w-4 shrink-0 select-none text-center",
                        tone === "add" && "text-emerald-600 dark:text-emerald-400",
                        tone === "remove" && "text-rose-600 dark:text-rose-400",
                        tone === "same" && "text-muted-foreground/50",
                      )}
                    >
                      {tone === "add" ? "+" : tone === "remove" ? "-" : " "}
                    </span>
                    <span className="whitespace-pre-wrap break-all">{line || " "}</span>
                  </div>
                ))}
              </div>
            );
          })}
          {left === right && (
            <div className="px-4 py-8 text-center text-xs text-muted-foreground">
              两段文本完全一致
            </div>
          )}
        </div>
      </Panel>
    </div>
  );
}
