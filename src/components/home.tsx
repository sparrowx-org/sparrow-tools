"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { categories, toolMap, tools } from "@/lib/tools";
import { ToolCard } from "@/components/tool-card";
import { getRecentTools } from "@/lib/recent";
import { cn } from "@/lib/utils";

type Filter = "全部" | string;
type RuntimeFilter = "all" | "client" | "server";

export function Home() {
  const [filter, setFilter] = useState<Filter>("全部");
  const [runtime, setRuntime] = useState<RuntimeFilter>("all");

  const counts = useMemo(() => {
    const map = new Map<string, number>();
    for (const tool of tools) {
      map.set(tool.category, (map.get(tool.category) ?? 0) + 1);
    }
    return map;
  }, []);

  const hasServer = tools.some((tool) => tool.runtime === "server");

  const visible = useMemo(
    () =>
      tools.filter(
        (tool) =>
          (filter === "全部" || tool.category === filter) &&
          (runtime === "all" || tool.runtime === runtime),
      ),
    [filter, runtime],
  );

  const recent = useMemo(
    () =>
      getRecentTools().flatMap((id) => {
        const tool = toolMap.get(id);
        return tool ? [tool] : [];
      }),
    [],
  );

  return (
    <div className="space-y-6">
      {recent.length > 0 && (
        <section className="flex flex-wrap items-center gap-2 text-xs">
          <span className="text-muted-foreground">最近使用</span>
          {recent.map((tool) => {
            const Icon = tool.icon;
            return (
              <Link
                key={tool.id}
                href={`/tool/${tool.id}`}
                className="inline-flex items-center gap-1.5 rounded-full border border-border/70 bg-card px-2.5 py-1.5 text-muted-foreground transition-colors hover:border-primary/40 hover:text-foreground"
              >
                <Icon className="size-3.5" />
                {tool.name}
              </Link>
            );
          })}
        </section>
      )}

      <section>
        <div className="mb-4 flex flex-wrap items-center gap-1.5">
          {hasServer && (
            <>
              {(
                [
                  ["all", "全部"],
                  ["client", "客户端"],
                  ["server", "服务端"],
                ] as const
              ).map(([value, label]) => (
                <FilterChip
                  key={value}
                  active={runtime === value}
                  onClick={() => setRuntime(value)}
                  label={label}
                  count={
                    value === "all"
                      ? tools.length
                      : tools.filter((tool) => tool.runtime === value).length
                  }
                />
              ))}
              <span className="mx-1 h-4 w-px bg-border" />
            </>
          )}
          <FilterChip
            active={filter === "全部"}
            onClick={() => setFilter("全部")}
            label="全部分类"
            count={
              runtime === "all"
                ? tools.length
                : tools.filter((tool) => tool.runtime === runtime).length
            }
          />
          {categories.map((category) => (
            <FilterChip
              key={category.name}
              active={filter === category.name}
              onClick={() => setFilter(category.name)}
              label={category.label}
              count={
                runtime === "all"
                  ? (counts.get(category.name) ?? 0)
                  : tools.filter(
                      (tool) =>
                        tool.category === category.name && tool.runtime === runtime,
                    ).length
              }
            />
          ))}
        </div>

        <div className="masonry">
          {visible.map((tool, index) => (
            <ToolCard key={tool.id} tool={tool} index={index} />
          ))}
        </div>
      </section>
    </div>
  );
}

function FilterChip({
  active,
  onClick,
  label,
  count,
}: {
  active: boolean;
  onClick: () => void;
  label: string;
  count: number;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-medium transition-colors",
        active
          ? "border-primary/50 bg-primary/10 text-primary"
          : "border-border/70 bg-card/40 text-muted-foreground hover:border-border hover:text-foreground",
      )}
    >
      {label}
      <span
        className={cn(
          "rounded-full px-1.5 text-[10px]",
          active ? "bg-primary/15" : "bg-muted",
        )}
      >
        {count}
      </span>
    </button>
  );
}
