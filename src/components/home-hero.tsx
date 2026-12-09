"use client";

import { Command } from "lucide-react";

/** 首页顶部的全宽标题条：标题 + ⌘K 搜索入口。 */
export function HomeHero() {
  return (
    <section className="relative overflow-hidden border-b border-border/60 bg-card/40 px-4 py-8 text-center sm:px-6 sm:py-10">
      <div className="pointer-events-none absolute inset-0 bg-grid opacity-60" />
      <div className="pointer-events-none absolute left-1/2 top-0 size-[360px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-primary/20 blur-[110px]" />

      <div className="relative mx-auto flex max-w-2xl flex-col items-center gap-4">
        <h1 className="text-balance text-2xl font-semibold tracking-tight sm:text-3xl">
          开发者的
          <span className="bg-gradient-to-r from-violet-500 via-primary to-sky-500 bg-clip-text text-transparent">
            顺手小工具
          </span>
        </h1>

        <button
          type="button"
          onClick={() => {
            window.dispatchEvent(
              new KeyboardEvent("keydown", { key: "k", metaKey: true }),
            );
          }}
          className="flex w-full max-w-md items-center gap-3 rounded-xl border border-border/80 bg-background/80 px-4 py-2.5 text-left text-sm text-muted-foreground shadow-sm backdrop-blur transition-colors hover:border-primary/40 hover:text-foreground"
        >
          <Command className="size-4" />
          <span className="flex-1">搜索工具，或按 ⌘K 快速打开</span>
          <kbd className="rounded border border-border/80 bg-muted px-1.5 py-0.5 font-sans text-[10px]">
            ⌘K
          </kbd>
        </button>
      </div>
    </section>
  );
}
