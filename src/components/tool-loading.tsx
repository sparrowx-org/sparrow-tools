"use client";

import { ThinkingOrb } from "@/components/leibox/thinking-orb/ThinkingOrb";

const LOADING_ORB = {
  state: "searching" as const,
  size: 32,
  dots: 96,
  interactive: false,
  haptics: false,
  color: "#7c5cff",
};

export function ToolLoading() {
  return (
    <div className="text-muted flex min-h-0 flex-1 flex-col items-center justify-center gap-3 text-xs">
      <ThinkingOrb options={LOADING_ORB} className="size-8 shrink-0" />
      <span>正在加载工具…</span>
    </div>
  );
}
