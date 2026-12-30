"use client";

import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { Card } from "@/components/ui/card";
import type { Tool } from "@/lib/tools";
import { cn } from "@/lib/utils";

export function ToolCard({ tool, index = 0 }: { tool: Tool; index?: number }) {
  const Icon = tool.icon;
  return (
    <Link
      href={`/tool/${tool.id}`}
      className="group block h-full animate-in-up"
      style={{ animationDelay: `${Math.min(index, 12) * 25}ms` }}
    >
      <Card
        role="article"
        className="relative flex h-full min-h-[170px] flex-col rounded-[22px] p-4 transition-transform duration-300 group-hover:-translate-y-0.5"
      >
        <div className="relative flex items-start justify-between gap-3">
          <div
            className={cn(
              "flex size-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br text-white shadow-sm",
              tool.accent,
            )}
          >
            <Icon className="size-[18px]" />
          </div>
          <div className="flex items-center gap-1.5">
            <span className="rounded-full bg-default/80 px-2 py-0.5 text-[10px] font-medium text-muted-foreground">
              {tool.category}
            </span>
            <span
              className={cn(
                "rounded-full px-2 py-0.5 text-[10px] font-medium",
                tool.runtime === "server"
                  ? "bg-sky-500/10 text-sky-600 dark:text-sky-400"
                  : "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400",
              )}
            >
              {tool.runtime === "server" ? "服务端" : "本地"}
            </span>
          </div>
        </div>

        <div className="relative mt-3.5 min-w-0 flex-1">
          <div className="flex items-start justify-between gap-2">
            <h3 className="min-w-0 truncate text-[15px] font-semibold tracking-tight">
              {tool.name}
            </h3>
            <ArrowUpRight className="mt-0.5 size-4 shrink-0 text-muted-foreground/35 transition-all duration-200 group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-primary" />
          </div>
          <p className="mt-1 truncate text-[11.5px] font-medium text-primary/80">
            {tool.tagline}
          </p>
          <p className="mt-2 line-clamp-2 text-[12.5px] leading-relaxed text-muted-foreground">
            {tool.description}
          </p>
        </div>

        <div className="relative mt-3.5 flex min-h-5 flex-wrap items-center gap-1.5">
          {tool.keywords.slice(0, 3).map((keyword) => (
            <span
              key={keyword}
              className="rounded-md bg-default/55 px-1.5 py-0.5 text-[10px] text-muted-foreground/80"
            >
              {keyword}
            </span>
          ))}
        </div>
      </Card>
    </Link>
  );
}
