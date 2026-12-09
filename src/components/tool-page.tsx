"use client";

import { Suspense } from "react";
import { toolMap, type Tool } from "@/lib/tools";
import { ToolLayout } from "@/components/tool-layout";
import { NotFound } from "@/components/not-found";

export function ToolPage({ id }: { id: string }) {
  const tool = toolMap.get(id);
  if (!tool) return <NotFound />;
  return (
    <ToolLayout tool={tool}>
      <Suspense fallback={<ToolFallback />}>
        <ToolComponent tool={tool} />
      </Suspense>
    </ToolLayout>
  );
}

function ToolComponent({ tool }: { tool: Tool }) {
  const Component = tool.component;
  return <Component />;
}

function ToolFallback() {
  return (
    <div className="flex min-h-0 flex-1 items-center justify-center">
      <div className="size-6 animate-spin rounded-full border-2 border-muted border-t-primary" />
    </div>
  );
}
