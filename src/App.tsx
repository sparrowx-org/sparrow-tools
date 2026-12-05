import { lazy, Suspense, useEffect, useMemo, useState } from "react";
import { Bird, Moon, Search, Sun } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Tooltip, TooltipProvider, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { CommandMenu } from "@/components/command-menu";
import { toolMap, tools } from "@/lib/tools";
import { cn } from "@/lib/utils";
import { useHashRoute } from "@/lib/use-hash-route";
import { useTheme } from "@/lib/use-theme";
import { Home } from "@/pages/home";

const ToolPage = lazy(() => import("@/pages/tool-page"));
const NotFound = lazy(() => import("@/pages/not-found"));

function isEditable(target: EventTarget | null) {
  if (!(target instanceof HTMLElement)) return false;
  return (
    target.isContentEditable ||
    ["INPUT", "TEXTAREA", "SELECT"].includes(target.tagName)
  );
}

export default function App() {
  const path = useHashRoute();
  const { theme, toggle } = useTheme();
  const [commandOpen, setCommandOpen] = useState(false);

  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        setCommandOpen((open) => !open);
        return;
      }
      if (event.key === "/" && !isEditable(event.target)) {
        event.preventDefault();
        setCommandOpen(true);
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  const route = useMemo(() => {
    const match = path.match(/^\/tool\/([\w-]+)\/?$/);
    if (match) {
      const tool = toolMap.get(match[1]);
      if (tool) return { kind: "tool" as const, tool };
      return { kind: "not-found" as const };
    }
    if (path === "/" || path === "") return { kind: "home" as const };
    return { kind: "not-found" as const };
  }, [path]);

  useEffect(() => {
    document.title =
      route.kind === "tool"
        ? `${route.tool.name} · Sparrow Tools`
        : route.kind === "home"
          ? "Sparrow Tools · 开发者工具箱"
          : "页面未找到 · Sparrow Tools";
  }, [route]);

  const isTool = route.kind === "tool";

  return (
    <TooltipProvider delayDuration={200}>
      <div className="flex h-dvh flex-col overflow-hidden">
        <header className="shrink-0 border-b border-border/60 bg-background">
          <div
            className={cn(
              "mx-auto flex w-full max-w-[1440px] items-center gap-3 px-4 sm:px-6",
              isTool ? "h-12" : "h-14",
            )}
          >
            <a href="#/" className="group flex items-center gap-2">
              <span className="flex size-7 items-center justify-center rounded-lg bg-gradient-to-br from-violet-500 via-primary to-sky-500 text-white shadow-sm">
                <Bird className="size-4" />
              </span>
              <span className="text-sm font-semibold tracking-tight">
                Sparrow Tools
              </span>
            </a>

            <div className="ml-auto flex items-center gap-2">
              <button
                type="button"
                onClick={() => setCommandOpen(true)}
                className="group flex h-9 items-center gap-2 rounded-lg border border-border/80 bg-card/60 px-3 text-sm text-muted-foreground shadow-xs transition-colors hover:border-primary/40 hover:text-foreground"
              >
                <Search className="size-4" />
                <span className="hidden sm:inline">搜索工具</span>
                <kbd className="ml-2 hidden items-center gap-0.5 rounded border border-border/80 bg-muted px-1.5 py-0.5 font-sans text-[10px] text-muted-foreground sm:flex">
                  <span className="text-[11px]">⌘</span>K
                </kbd>
              </button>

              <Tooltip>
                <TooltipTrigger asChild>
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={toggle}
                    aria-label="切换主题"
                  >
                    {theme === "dark" ? <Sun /> : <Moon />}
                  </Button>
                </TooltipTrigger>
                <TooltipContent>
                  {theme === "dark" ? "切换到浅色" : "切换到深色"}
                </TooltipContent>
              </Tooltip>
            </div>
          </div>
        </header>

        {isTool ? (
          <main className="mx-auto flex w-full max-w-[1440px] min-h-0 flex-1 flex-col px-4 py-3 sm:px-6">
            <Suspense fallback={<ToolFallback />}>
              <ToolPage tool={route.tool} />
            </Suspense>
          </main>
        ) : (
          <div className="min-h-0 flex-1 overflow-y-auto">
            <main className="mx-auto w-full max-w-[1440px] px-4 py-8 sm:px-6 sm:py-10">
              {route.kind === "home" && <Home />}
              {route.kind === "not-found" && (
                <Suspense fallback={null}>
                  <NotFound />
                </Suspense>
              )}
            </main>
            <footer className="border-t border-border/60">
              <div className="mx-auto flex w-full max-w-[1440px] flex-col items-center justify-between gap-2 px-4 py-6 text-center text-xs text-muted-foreground sm:flex-row sm:px-6 sm:text-left">
                <p>所有处理均在浏览器本地完成 · 无后端 · 数据不上传</p>
                <p className="flex items-center gap-1.5">
                  <span>共 {tools.length} 个工具</span>
                  <span className="text-border">·</span>
                  <span>MIT License</span>
                </p>
              </div>
            </footer>
          </div>
        )}
      </div>

      <CommandMenu
        open={commandOpen}
        onOpenChange={setCommandOpen}
        onToggleTheme={toggle}
      />
    </TooltipProvider>
  );
}

function ToolFallback() {
  return (
    <div className="flex min-h-0 flex-1 items-center justify-center">
      <div className="size-6 animate-spin rounded-full border-2 border-muted border-t-primary" />
    </div>
  );
}
