"use client";

import type { ReactNode } from "react";
import Link from "next/link";
import { ArrowLeft, Cloud, Lock } from "lucide-react";
import type { Tool } from "@/lib/tools";

export function ToolLayout({ tool, children }: { tool: Tool; children: ReactNode }) {
  const Icon = tool.icon;
  return (
    <div className="flex min-h-0 flex-1 flex-col gap-2.5">
      <div className="flex shrink-0 flex-wrap items-center gap-x-3 gap-y-1">
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 text-sm text-muted-foreground transition-colors hover:text-foreground"
        >
          <ArrowLeft className="size-4" />
          全部工具
        </Link>
        <span className="h-4 w-px bg-border" />
        <div className="flex min-w-0 items-center gap-2">
          <Icon className="size-4 shrink-0 text-muted-foreground" />
          <h1 className="text-base font-semibold tracking-tight">{tool.name}</h1>
        </div>
        <span className="hidden truncate text-xs text-muted-foreground sm:inline">
          {tool.tagline}
        </span>
        {tool.runtime === "server" ? (
          <span className="ml-auto hidden items-center gap-1 text-[11px] text-muted-foreground/70 md:inline-flex">
            <Cloud className="size-3" />
            服务端运行
          </span>
        ) : (
          <span className="ml-auto hidden items-center gap-1 text-[11px] text-muted-foreground/70 md:inline-flex">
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
        <div className="min-h-0 flex-1 overflow-y-auto pb-2">{children}</div>
      )}
    </div>
  );
}
