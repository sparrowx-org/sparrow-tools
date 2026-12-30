"use client";

import type { ReactNode } from "react";
import Link from "next/link";
import { ArrowLeft, Cloud, Lock } from "lucide-react";
import type { Tool } from "@/lib/tools";

export function ToolLayout({ tool, children }: { tool: Tool; children: ReactNode }) {
  const Icon = tool.icon;
  return (
    <div className="flex min-h-0 flex-1 flex-col gap-1.5">
      <div className="flex h-9 shrink-0 items-center gap-2">
        <Link
          href="/"
          className="inline-flex h-8 items-center gap-1.5 rounded-lg px-1.5 text-xs text-muted-foreground transition-colors hover:bg-accent-soft hover:text-foreground sm:px-2"
        >
          <ArrowLeft className="size-4" />
          <span className="hidden sm:inline">全部工具</span>
        </Link>
        <span className="h-4 w-px shrink-0 bg-border" />
        <div className="flex min-w-0 items-center gap-1.5">
          <Icon className="size-3.5 shrink-0 text-primary" />
          <h1 className="truncate text-sm font-semibold tracking-tight sm:text-[15px]">
            {tool.name}
          </h1>
        </div>
        <span className="hidden min-w-0 truncate text-[11px] text-muted-foreground xl:inline">
          {tool.tagline}
        </span>
        {tool.runtime === "server" ? (
          <span className="ml-auto hidden shrink-0 items-center gap-1 rounded-full bg-sky-500/8 px-2 py-1 text-[10px] text-sky-600 dark:text-sky-400 md:inline-flex">
            <Cloud className="size-3" />
            服务端运行
          </span>
        ) : (
          <span className="ml-auto hidden shrink-0 items-center gap-1 rounded-full bg-emerald-500/8 px-2 py-1 text-[10px] text-emerald-600 dark:text-emerald-400 md:inline-flex">
            <Lock className="size-3" />
            客户端运行
          </span>
        )}
      </div>

      {tool.workspace ? (
        // 工作区型工具：自带内部滚动，铺满剩余高度
        <div className="flex min-h-0 flex-1 flex-col">{children}</div>
      ) : (
        // 普通工具：整个内容区是唯一滚动容器
        <div className="tool-viewport min-h-0 flex-1 overflow-y-auto">{children}</div>
      )}
    </div>
  );
}
