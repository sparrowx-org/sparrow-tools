"use client";

import Link from "next/link";
import { Compass } from "lucide-react";
import { Button } from "@/components/ui/button";

export function NotFound() {
  return (
    <div className="flex flex-col items-center justify-center gap-4 px-4 py-24 text-center">
      <span className="flex size-12 items-center justify-center rounded-2xl bg-default text-muted-foreground">
        <Compass className="size-6" />
      </span>
      <div className="space-y-1">
        <h1 className="text-lg font-semibold">页面未找到</h1>
        <p className="text-sm text-muted-foreground">
          这个地址没有对应的工具，可能已经改名或移除。
        </p>
      </div>
      <Button asChild variant="outline">
        <Link href="/">返回全部工具</Link>
      </Button>
    </div>
  );
}
