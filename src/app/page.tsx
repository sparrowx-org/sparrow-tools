import { Home } from "@/components/home";
import { HomeHero } from "@/components/home-hero";
import { builtinTools } from "@/lib/tools-meta";
import { pluginManifests } from "@/plugins/manifests.generated";

export default function HomePage() {
  const toolCount = builtinTools.length + pluginManifests.filter((plugin) => plugin.tool).length;
  return (
    <div className="h-full overflow-y-auto">
      <HomeHero />
      <main className="mx-auto w-full max-w-[1440px] px-4 py-6 sm:px-6 sm:py-8">
        <Home />
      </main>
      <footer className="border-t border-border/60">
        <div className="mx-auto flex w-full max-w-[1440px] flex-col items-center justify-between gap-2 px-4 py-6 text-center text-xs text-muted-foreground sm:flex-row sm:px-6 sm:text-left">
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
