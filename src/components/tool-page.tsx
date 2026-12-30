"use client";

import { Component, Suspense, type ErrorInfo, type ReactNode } from "react";
import { RefreshCw, TriangleAlert } from "lucide-react";
import { Button } from "@/components/ui/button";
import { toolMap, type Tool } from "@/lib/tools";
import { ToolLayout } from "@/components/tool-layout";
import { NotFound } from "@/components/not-found";
import { ToolLoading } from "@/components/tool-loading";

export function ToolPage({ id }: { id: string }) {
  const tool = toolMap.get(id);
  if (!tool) return <NotFound />;
  return (
    <ToolLayout tool={tool}>
      <ToolErrorBoundary key={tool.id} toolId={tool.id}>
        <Suspense fallback={<ToolLoading />}>
          <ToolComponent tool={tool} />
        </Suspense>
      </ToolErrorBoundary>
    </ToolLayout>
  );
}

function ToolComponent({ tool }: { tool: Tool }) {
  const Component = tool.component;
  return <Component />;
}

class ToolErrorBoundary extends Component<
  { children: ReactNode; toolId: string },
  { error: Error | null }
> {
  state: { error: Error | null } = { error: null };

  static getDerivedStateFromError(error: Error) {
    return { error };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error("工具加载失败", error, info);
  }

  componentDidUpdate(prevProps: Readonly<{ children: ReactNode; toolId: string }>) {
    if (prevProps.toolId !== this.props.toolId && this.state.error) {
      this.setState({ error: null });
    }
  }

  render() {
    if (!this.state.error) return this.props.children;
    return (
      <div className="flex min-h-0 flex-1 flex-col items-center justify-center gap-3 px-4 py-16 text-center">
        <span className="bg-danger-soft text-danger flex size-11 items-center justify-center rounded-full">
          <TriangleAlert className="size-5" />
        </span>
        <div>
          <p className="text-sm font-medium">工具加载失败</p>
          <p className="text-muted mt-1 text-xs">
            页面资源可能已更新，请刷新后重试。
          </p>
        </div>
        <Button size="sm" onClick={() => window.location.reload()}>
          <RefreshCw className="size-3.5" />
          重新加载
        </Button>
      </div>
    );
  }
}
