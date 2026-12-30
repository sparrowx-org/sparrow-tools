"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { History, Search } from "lucide-react";
import { categories, toolMap, tools } from "@/lib/tools";
import { ToolCard } from "@/components/tool-card";
import { getRecentTools } from "@/lib/recent";
import { cn } from "@/lib/utils";

type Filter = "全部" | string;
type RuntimeFilter = "all" | "client" | "server";

export function Home() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [category, setCategory] = useState<Filter>("全部");

  const isRecentView = searchParams.get("view") === "recent";
  const runtimeParam = searchParams.get("runtime");
  const runtime: RuntimeFilter =
    runtimeParam === "client" || runtimeParam === "server" ? runtimeParam : "all";

  useEffect(() => {
    window.dispatchEvent(new Event("sparrow:nav-change"));
  }, [searchParams]);

  const recentTools = useMemo(
    () =>
      getRecentTools().flatMap((id) => {
        const tool = toolMap.get(id);
        return tool ? [tool] : [];
      }),
    [],
  );

  const recentIds = useMemo(
    () => new Set(recentTools.map((tool) => tool.id)),
    [recentTools],
  );

  const viewTools = useMemo(
    () => (isRecentView ? recentTools : tools),
    [isRecentView, recentTools],
  );

  const runtimeTools = useMemo(
    () =>
      runtime === "all"
        ? viewTools
        : viewTools.filter((tool) => tool.runtime === runtime),
    [runtime, viewTools],
  );

  const counts = useMemo(() => {
    const map = new Map<string, number>();
    for (const tool of runtimeTools) {
      map.set(tool.category, (map.get(tool.category) ?? 0) + 1);
    }
    return map;
  }, [runtimeTools]);

  const visible = useMemo(
    () =>
      category === "全部"
        ? runtimeTools
        : runtimeTools.filter((tool) => tool.category === category),
    [category, runtimeTools],
  );

  const hasServer = viewTools.some((tool) => tool.runtime === "server");

  function setRuntime(next: RuntimeFilter) {
    const params = new URLSearchParams(searchParams.toString());
    if (next === "all") params.delete("runtime");
    else params.set("runtime", next);
    const query = params.toString();
    router.replace(query ? `/?${query}` : "/", { scroll: false });
  }

  return (
    <div className="space-y-4 sm:space-y-5">
      {!isRecentView && recentTools.length > 0 && (
        <section id="recent" className="flex flex-wrap items-center gap-2">
          <span className="mr-1 inline-flex items-center gap-1.5 text-xs text-muted-foreground">
            <History className="size-3.5" />
            最近使用
          </span>
          {recentTools.slice(0, 6).map((tool) => {
            const Icon = tool.icon;
            return (
              <Link
                key={tool.id}
                href={`/tool/${tool.id}`}
                className="inline-flex items-center gap-1.5 rounded-full border border-border/70 bg-card/75 px-2.5 py-1.5 text-xs text-muted-foreground transition-colors hover:border-primary/35 hover:text-foreground"
              >
                <Icon className="size-3.5" />
                {tool.name}
              </Link>
            );
          })}
        </section>
      )}

      <section className="space-y-3">
        <div className="flex flex-col gap-3 rounded-xl border border-border/65 bg-card/50 p-2.5 xl:flex-row xl:items-center">
          <div className="flex shrink-0 items-center gap-1 rounded-lg bg-muted/70 p-1">
            {(
              [
                ["all", "全部", viewTools.length],
                ["client", "客户端", viewTools.filter((tool) => tool.runtime === "client").length],
                ["server", "服务端", viewTools.filter((tool) => tool.runtime === "server").length],
              ] as const
            )
              .filter(([value]) => value !== "server" || hasServer)
              .map(([value, label, count]) => (
                <button
                  key={value}
                  type="button"
                  onClick={() => setRuntime(value)}
                  className={cn(
                    "inline-flex h-7 items-center gap-1.5 rounded-md px-2.5 text-xs font-medium transition-colors",
                    runtime === value
                      ? "bg-background text-foreground shadow-sm"
                      : "text-muted-foreground hover:text-foreground",
                  )}
                >
                  {label}
                  <span className="text-[10px] opacity-60">{count}</span>
                </button>
              ))}
          </div>

          <span className="hidden h-5 w-px shrink-0 bg-border xl:block" />

          <div className="flex min-w-0 flex-1 flex-wrap gap-1.5">
            <FilterChip
              active={category === "全部"}
              onClick={() => setCategory("全部")}
              label="全部分类"
              count={runtimeTools.length}
            />
            {categories.map((item) => (
              <FilterChip
                key={item.name}
                active={category === item.name}
                onClick={() => setCategory(item.name)}
                label={item.label}
                count={counts.get(item.name) ?? 0}
              />
            ))}
          </div>

          <span className="shrink-0 text-[11px] text-muted-foreground">
            当前 {visible.length} 个
          </span>
        </div>

        {isRecentView && (
          <div className="flex items-center gap-2 text-xs text-muted-foreground">
            <History className="size-3.5" />
            {recentTools.length > 0
              ? `最近使用过的 ${recentTools.length} 个工具`
              : "这里会保留你最近打开过的工具"}
          </div>
        )}

        {visible.length > 0 ? (
          <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4">
            {visible.map((tool, index) => (
              <ToolCard key={tool.id} tool={tool} index={index} />
            ))}
          </div>
        ) : (
          <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-border bg-card/30 px-6 py-16 text-center">
            <span className="flex size-11 items-center justify-center rounded-xl bg-muted text-muted-foreground">
              <Search className="size-5" />
            </span>
            <p className="mt-3 text-sm font-medium">
              {isRecentView ? "还没有最近使用记录" : "没有符合条件的工具"}
            </p>
            <p className="mt-1 text-xs text-muted-foreground">
              {isRecentView
                ? "打开任意工具后，它会出现在这里。"
                : "换一个分类或运行环境试试。"}
            </p>
          </div>
        )}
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
        "inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-[11px] font-medium transition-colors",
        active
          ? "border-primary/30 bg-primary/10 text-primary"
          : "border-transparent text-muted-foreground hover:bg-muted/70 hover:text-foreground",
      )}
    >
      {label}
      <span className="text-[10px] opacity-60">{count}</span>
    </button>
  );
}
