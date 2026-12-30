"use client";

import {
  ProgressBar as HeroProgressBar,
} from "@heroui/react";
import { cn } from "@/lib/utils";

/** 进度条，value 取 0–1。 */
export function Progress({
  value = 0,
  className,
}: {
  value?: number;
  className?: string;
}) {
  const percent = Math.round(Math.min(1, Math.max(0, value)) * 100);
  return (
    <HeroProgressBar
      value={percent}
      aria-label="上传进度"
      size="sm"
      className={cn("w-full", className)}
    >
      <HeroProgressBar.Track>
        <HeroProgressBar.Fill />
      </HeroProgressBar.Track>
    </HeroProgressBar>
  );
}
