"use client";

import { useEffect, useState, type ReactNode } from "react";
import Link from "next/link";
import { Bird, Monitor, Moon, Search, Sun } from "lucide-react";
import { Toaster } from "sonner";
import { Button } from "@/components/ui/button";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { CommandMenu } from "@/components/command-menu";
import { useTheme } from "@/lib/use-theme";

function isEditable(target: EventTarget | null) {
  if (!(target instanceof HTMLElement)) return false;
  return (
    target.isContentEditable ||
    ["INPUT", "TEXTAREA", "SELECT"].includes(target.tagName)
  );
}

export function AppShell({ children }: { children: ReactNode }) {
  const { theme, preference, setPreference, toggle } = useTheme();
  const [commandOpen, setCommandOpen] = useState(false);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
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

  return (
    <TooltipProvider delayDuration={200}>
      <div className="flex h-dvh flex-col overflow-hidden">
        <header className="shrink-0 border-b border-border/60 bg-background">
          <div className="mx-auto flex h-14 w-full max-w-[1440px] items-center gap-3 px-4 sm:px-6">
            <Link href="/" className="group flex items-center gap-2">
              <span className="flex size-7 items-center justify-center rounded-lg bg-gradient-to-br from-violet-500 via-primary to-sky-500 text-white shadow-sm">
                <Bird className="size-4" />
              </span>
              <span className="text-sm font-semibold tracking-tight">
                Sparrow Tools
              </span>
            </Link>

            <div className="ml-auto flex items-center gap-2">
              <button
                type="button"
                onClick={() => setCommandOpen(true)}
                className="group flex h-9 w-56 items-center gap-2 rounded-lg border border-border/80 bg-card/60 px-3 text-sm text-muted-foreground shadow-xs transition-colors hover:border-primary/40 hover:text-foreground"
              >
                <Search className="size-4" />
                <span className="flex-1 text-left">搜索工具</span>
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
                    {/* 首屏固定渲染同一个图标，挂载后再按偏好切换，避免 hydration 不一致 */}
                    {mounted && preference === "system" ? (
                      <Monitor />
                    ) : mounted && theme === "light" ? (
                      <Moon />
                    ) : (
                      <Sun />
                    )}
                  </Button>
                </TooltipTrigger>
                <TooltipContent>
                  {preference === "system"
                    ? "跟随系统（点击切换为浅色）"
                    : preference === "light"
                      ? "浅色（点击切换为深色）"
                      : "深色（点击切换为跟随系统）"}
                </TooltipContent>
              </Tooltip>
            </div>
          </div>
        </header>

        <div className="min-h-0 flex-1">{children}</div>
      </div>

      <CommandMenu
        open={commandOpen}
        onOpenChange={setCommandOpen}
        onToggleTheme={toggle}
        themePreference={preference}
        onSelectTheme={setPreference}
      />
      <Toaster theme={theme} position="top-center" richColors />
    </TooltipProvider>
  );
}
