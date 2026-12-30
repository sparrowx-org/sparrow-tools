import { Suspense } from "react";
import { Home } from "@/components/home";
import { builtinTools } from "@/lib/tools-meta";
import { pluginManifests } from "@/plugins/manifests.generated";

export default function HomePage() {
  const toolCount = builtinTools.length + pluginManifests.filter((plugin) => plugin.tool).length;
  return (
    <div className="h-full overflow-y-auto">
      <main className="mx-auto w-full max-w-[1600px] px-3 py-4 sm:px-5 sm:py-5 lg:px-6">
        <Suspense
          fallback={
            <div className="h-72 animate-pulse rounded-2xl border border-border/60 bg-muted/30" />
          }
        >
          <Home />
        </Suspense>
      </main>
      <footer className="border-t border-border/60">
        <div className="mx-auto flex w-full max-w-[1600px] flex-col items-center justify-between gap-2 px-4 py-5 text-center text-xs text-muted-foreground sm:flex-row sm:px-6 sm:text-left">
          <p>客户端工具在浏览器本地完成 · 数据不上传</p>
          <p className="flex items-center gap-1.5">
            <span>共 {toolCount} 个工具</span>
            <span className="text-border">·</span>
            <span>MIT License</span>
          </p>
        </div>
      </footer>
    </div>
  );
}
