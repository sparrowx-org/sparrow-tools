import { useMemo, useState } from "react";
import { Command, Layers, ShieldCheck, Sparkles } from "lucide-react";
import { categories, toolMap, tools, type ToolCategory } from "@/lib/tools";
import { ToolCard } from "@/components/tool-card";
import { getRecentTools } from "@/lib/recent";
import { cn } from "@/lib/utils";

type Filter = "全部" | ToolCategory;

export function Home() {
  const [filter, setFilter] = useState<Filter>("全部");

  const counts = useMemo(() => {
    const map = new Map<string, number>();
    for (const tool of tools) {
      map.set(tool.category, (map.get(tool.category) ?? 0) + 1);
    }
    return map;
  }, []);

  const visible = useMemo(
    () =>
      filter === "全部" ? tools : tools.filter((tool) => tool.category === filter),
    [filter],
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
    <div className="space-y-10">
      <section className="relative overflow-hidden rounded-2xl border border-border/70 bg-card/40 px-6 py-12 text-center sm:px-10 sm:py-16">
        <div className="pointer-events-none absolute inset-0 bg-grid opacity-60" />
        <div className="pointer-events-none absolute left-1/2 top-0 size-[420px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-primary/20 blur-[110px]" />

        <div className="relative mx-auto max-w-2xl">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-border/80 bg-background/60 px-3 py-1 text-[11px] font-medium text-muted-foreground shadow-xs backdrop-blur">
            <ShieldCheck className="size-3.5 text-emerald-500" />
            纯客户端 · 零上传 · 可离线
          </span>

          <h1 className="mt-5 text-balance text-3xl font-semibold tracking-tight sm:text-5xl">
            开发者的
            <span className="bg-gradient-to-r from-violet-500 via-primary to-sky-500 bg-clip-text text-transparent">
              顺手小工具
            </span>
          </h1>
          <p className="mx-auto mt-4 max-w-xl text-balance text-sm leading-relaxed text-muted-foreground sm:text-base">
            JSON、编码、哈希、时间戳、正则……常用的小工具都在这，数据只留在你的浏览器里。
          </p>

          <button
            type="button"
            onClick={() => {
              window.dispatchEvent(
                new KeyboardEvent("keydown", { key: "k", metaKey: true }),
              );
            }}
            className="mx-auto mt-8 flex w-full max-w-md items-center gap-3 rounded-xl border border-border/80 bg-background/80 px-4 py-3 text-left text-sm text-muted-foreground shadow-sm backdrop-blur transition-colors hover:border-primary/40 hover:text-foreground"
          >
            <Command className="size-4" />
            <span className="flex-1">搜索工具，或按 ⌘K 快速打开</span>
            <kbd className="rounded border border-border/80 bg-muted px-1.5 py-0.5 font-sans text-[10px]">
              ⌘K
            </kbd>
          </button>

          <div className="mt-6 flex flex-wrap items-center justify-center gap-x-5 gap-y-2 text-[11px] text-muted-foreground">
            <span className="inline-flex items-center gap-1.5">
              <Layers className="size-3.5" />
              {tools.length} 个工具
            </span>
            <span className="inline-flex items-center gap-1.5">
              <Sparkles className="size-3.5" />
              {categories.length} 个分类
            </span>
            <span className="inline-flex items-center gap-1.5">
              <ShieldCheck className="size-3.5" />
              无需登录
            </span>
          </div>
        </div>
      </section>

      {recent.length > 0 && (
        <section className="flex flex-wrap items-center gap-2 text-xs">
          <span className="text-muted-foreground">最近使用</span>
          {recent.map((tool) => {
            const Icon = tool.icon;
            return (
              <a
                key={tool.id}
                href={`#/tool/${tool.id}`}
                className="inline-flex items-center gap-1.5 rounded-full border border-border/70 bg-card px-2.5 py-1.5 text-muted-foreground transition-colors hover:border-primary/40 hover:text-foreground"
              >
                <Icon className="size-3.5" />
                {tool.name}
              </a>
            );
          })}
        </section>
      )}

      <section>
        <div className="mb-4 flex flex-wrap items-center gap-1.5">
          <FilterChip
            active={filter === "全部"}
            onClick={() => setFilter("全部")}
            label="全部"
            count={tools.length}
          />
          {categories.map((category) => (
            <FilterChip
              key={category.name}
              active={filter === category.name}
              onClick={() => setFilter(category.name)}
              label={category.label}
              count={counts.get(category.name) ?? 0}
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
