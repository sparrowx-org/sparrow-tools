"use client";

import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import type { Tool } from "@/lib/tools";
import { cn } from "@/lib/utils";

export function ToolCard({ tool, index = 0 }: { tool: Tool; index?: number }) {
  const Icon = tool.icon;
  return (
    <Link
      href={`/tool/${tool.id}`}
      className="masonry-item group block animate-in-up"
      style={{ animationDelay: `${Math.min(index, 12) * 35}ms` }}
    >
      <article className="relative overflow-hidden rounded-xl border border-border/80 bg-card p-4 shadow-sm transition-all duration-300 hover:-translate-y-0.5 hover:border-primary/40 hover:shadow-lg hover:shadow-primary/5">
        <div
          className={cn(
            "pointer-events-none absolute inset-x-0 -top-16 h-32 bg-gradient-to-b opacity-0 blur-2xl transition-opacity duration-300 group-hover:opacity-25",
            tool.accent,
          )}
        />
        <div className="flex items-start justify-between gap-3">
          <div
            className={cn(
              "flex size-10 shrink-0 items-center justify-center rounded-lg bg-gradient-to-br text-white shadow-sm",
              tool.accent,
            )}
          >
            <Icon className="size-5" />
          </div>
          <ArrowUpRight className="size-4 translate-y-0.5 text-muted-foreground/50 opacity-0 transition-all duration-300 group-hover:translate-y-0 group-hover:text-foreground group-hover:opacity-100" />
        </div>

        <div className="mt-3.5 space-y-1">
          <div className="flex items-center gap-2">
            <h3 className="text-[15px] font-semibold tracking-tight">
              {tool.name}
            </h3>
          </div>
          <p className="text-xs font-medium text-primary/80">{tool.tagline}</p>
        </div>

        <p className="mt-2.5 text-[13px] leading-relaxed text-muted-foreground">
          {tool.description}
        </p>

        <div className="mt-3.5 flex flex-wrap items-center gap-1.5">
          <span className="rounded-full bg-muted px-2 py-0.5 text-[10.5px] font-medium text-muted-foreground">
            {tool.category}
          </span>
          <span
            className={cn(
              "rounded-full px-2 py-0.5 text-[10.5px] font-medium",
              tool.runtime === "server"
                ? "bg-sky-500/12 text-sky-600 dark:text-sky-400"
                : "bg-emerald-500/12 text-emerald-600 dark:text-emerald-400",
            )}
          >
            {tool.runtime === "server" ? "服务端" : "客户端"}
          </span>
          {tool.keywords.slice(0, 3).map((keyword) => (
            <span
              key={keyword}
              className="rounded-full border border-border/70 px-2 py-0.5 text-[10.5px] text-muted-foreground/70"
            >
              {keyword}
            </span>
          ))}
        </div>
      </article>
    </Link>
  );
}
