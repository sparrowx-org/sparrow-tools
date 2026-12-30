"use client";

import { useCallback, useEffect, useState, type ReactNode } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Bird,
  History,
  LayoutGrid,
  Lock,
  Menu,
  Monitor,
  Moon,
  Search,
  Server,
  Sun,
  X,
} from "lucide-react";
import { Toaster } from "sonner";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { CommandMenu } from "@/components/command-menu";
import { FluidTooltip } from "@/components/leibox/fluid-tooltip/FluidTooltip";
import { useTheme } from "@/lib/use-theme";
import { tools } from "@/lib/tools";
import { cn } from "@/lib/utils";

type NavId = "home" | "client" | "server" | "recent" | "search" | "theme";

const mobileNav: { id: NavId; label: string; hint: string; icon: typeof LayoutGrid }[] = [
  { id: "home", label: "全部工具", hint: "浏览所有 Sparrow 工具", icon: LayoutGrid },
  { id: "client", label: "客户端工具", hint: "在浏览器本地运行", icon: Monitor },
  { id: "server", label: "服务端工具", hint: "需要服务端插件支持", icon: Server },
  { id: "recent", label: "最近使用", hint: "快速回到常用工具", icon: History },
  { id: "search", label: "搜索工具", hint: "按名称、分类或关键词查找", icon: Search },
];

const hasServer = tools.some((tool) => tool.runtime === "server");
const desktopNav = [
  { id: "home", label: "全部工具" },
  { id: "client", label: "客户端工具" },
  ...(hasServer ? [{ id: "server", label: "服务端工具" }] : []),
  { id: "recent", label: "最近使用" },
  { id: "search", label: "搜索工具" },
  { id: "theme", label: "切换主题" },
];

function isEditable(target: EventTarget | null) {
  if (!(target instanceof HTMLElement)) return false;
  return (
    target.isContentEditable ||
    ["INPUT", "TEXTAREA", "SELECT"].includes(target.tagName)
  );
}

function activeNavFromLocation(pathname: string): NavId {
  if (pathname !== "/") return "home";
  const params = new URLSearchParams(window.location.search);
  if (params.get("view") === "recent") return "recent";
  const runtime = params.get("runtime");
  if (runtime === "client" || runtime === "server") return runtime;
  return "home";
}

export function AppShell({ children }: { children: ReactNode }) {
  const { theme, preference, setPreference, toggle } = useTheme();
  const router = useRouter();
  const pathname = usePathname();
  const [commandOpen, setCommandOpen] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [activeNav, setActiveNav] = useState<NavId>("home");
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
    function syncNav() {
      setActiveNav(activeNavFromLocation(pathname));
    }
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
    syncNav();
    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("popstate", syncNav);
    window.addEventListener("sparrow:nav-change", syncNav);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("popstate", syncNav);
      window.removeEventListener("sparrow:nav-change", syncNav);
    };
  }, [pathname]);

  const navigate = useCallback(
    (id: string) => {
      if (id === "search") {
        setMobileOpen(false);
        setCommandOpen(true);
        return;
      }
      if (id === "theme") {
        toggle();
        return;
      }
      const next = id as Exclude<NavId, "search" | "theme">;
      setActiveNav(next);
      setMobileOpen(false);
      if (next === "home") router.push("/");
      else if (next === "recent") router.push("/?view=recent");
      else router.push(`/?runtime=${next}`);
    },
    [router, toggle],
  );

  const fluidOptions = {
    active: activeNav,
    items: desktopNav,
    onSelect: navigate,
  };

  return (
    <TooltipProvider delayDuration={200}>
      <div className="flex h-dvh w-full overflow-hidden bg-background">
        <aside className="relative z-30 hidden w-[72px] shrink-0 border-r border-border/70 bg-card/45 lg:block">
          <Link
            href="/"
            aria-label="Sparrow Tools 首页"
            className="mx-auto mt-4 flex size-10 items-center justify-center rounded-xl bg-gradient-to-br from-violet-500 via-primary to-sky-500 text-white shadow-sm ring-1 ring-black/5 transition-transform hover:scale-105"
          >
            <Bird className="size-[18px]" />
          </Link>

          <div className="pointer-events-none absolute left-0 top-1/2 h-[360px] w-[200px] -translate-y-1/2">
            <FluidTooltip
              className="h-[360px] w-[200px]"
              options={fluidOptions}
            />
          </div>
        </aside>

        <div className="flex min-w-0 flex-1 flex-col">
          <header className="flex h-14 shrink-0 items-center gap-2 border-b border-border/60 bg-background/85 px-3 backdrop-blur-xl sm:px-4">
            <Button
              variant="ghost"
              size="icon"
              className="lg:hidden"
              onClick={() => setMobileOpen(true)}
              aria-label="打开导航"
            >
              <Menu />
            </Button>

            <Link href="/" className="flex items-center gap-2 lg:hidden">
              <span className="flex size-7 items-center justify-center rounded-lg bg-gradient-to-br from-violet-500 via-primary to-sky-500 text-white shadow-sm">
                <Bird className="size-4" />
              </span>
              <span className="text-sm font-semibold tracking-tight">
                Sparrow Tools
              </span>
            </Link>

            <div className="hidden min-w-0 items-center gap-2 text-xs text-muted-foreground lg:flex">
              <span>开发者工具箱</span>
            </div>

            <button
              type="button"
              onClick={() => setCommandOpen(true)}
              className="group ml-auto flex h-9 w-9 items-center justify-center gap-2 rounded-xl border border-border/80 bg-card/65 px-3 text-sm text-muted-foreground shadow-xs transition-colors hover:border-primary/35 hover:text-foreground sm:w-72 sm:justify-start"
            >
              <Search className="size-4 shrink-0" />
              <span className="hidden flex-1 text-left sm:block">
                搜索工具或关键词…
              </span>
              <kbd className="hidden items-center gap-0.5 rounded-md border border-border/80 bg-muted px-1.5 py-0.5 font-sans text-[10px] text-muted-foreground md:flex">
                <span className="text-[11px]">⌘</span>K
              </kbd>
            </button>

            <div className="hidden items-center gap-1.5 text-[11px] text-muted-foreground xl:flex">
              <Lock className="size-3" />
              数据不上传
            </div>

            <Tooltip>
              <TooltipTrigger asChild>
                <Button
                  variant="ghost"
                  size="icon"
                  className="lg:hidden"
                  onClick={toggle}
                  aria-label="切换主题"
                >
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
          </header>

          <div className="min-h-0 flex-1">{children}</div>
        </div>
      </div>

      <Dialog open={mobileOpen} onOpenChange={setMobileOpen}>
        <DialogContent
          showClose={false}
          className="left-0 top-0 h-dvh w-[min(21rem,88vw)] max-w-none translate-x-0 translate-y-0 rounded-none border-y-0 border-l-0 p-0"
        >
          <DialogTitle className="sr-only">导航</DialogTitle>
          <div className="flex h-full flex-col">
            <div className="flex h-14 items-center justify-between border-b border-border/60 px-4">
              <Link
                href="/"
                onClick={() => setMobileOpen(false)}
                className="flex items-center gap-2"
              >
                <span className="flex size-7 items-center justify-center rounded-lg bg-gradient-to-br from-violet-500 via-primary to-sky-500 text-white">
                  <Bird className="size-4" />
                </span>
                <span className="text-sm font-semibold">Sparrow Tools</span>
              </Link>
              <DialogClose className="rounded-lg p-2 text-muted-foreground transition-colors hover:bg-accent hover:text-foreground">
                <X className="size-4" />
                <span className="sr-only">关闭导航</span>
              </DialogClose>
            </div>

            <nav className="flex-1 space-y-1 p-3" aria-label="移动端导航">
              {mobileNav
                .filter((item) => item.id !== "server" || hasServer)
                .map((item) => {
                  const Icon = item.icon;
                  const active = activeNav === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => navigate(item.id)}
                      className={cn(
                        "flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left transition-colors",
                        active
                          ? "bg-primary/10 text-primary"
                          : "text-foreground hover:bg-accent",
                      )}
                    >
                      <span
                        className={cn(
                          "flex size-9 shrink-0 items-center justify-center rounded-lg",
                          active ? "bg-primary/12" : "bg-muted",
                        )}
                      >
                        <Icon className="size-4" />
                      </span>
                      <span className="min-w-0">
                        <span className="block text-sm font-medium">
                          {item.label}
                        </span>
                        <span className="block truncate text-[11px] text-muted-foreground">
                          {item.hint}
                        </span>
                      </span>
                    </button>
                  );
                })}
            </nav>

            <div className="border-t border-border/60 p-3">
              <button
                type="button"
                onClick={() => navigate("theme")}
                className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-sm transition-colors hover:bg-accent"
              >
                <span className="flex size-9 items-center justify-center rounded-lg bg-muted">
                  {mounted && theme === "light" ? (
                    <Moon className="size-4" />
                  ) : (
                    <Sun className="size-4" />
                  )}
                </span>
                <span>
                  <span className="block font-medium">
                    当前：{theme === "light" ? "浅色" : "深色"}
                  </span>
                  <span className="block text-[11px] text-muted-foreground">
                    点击切换主题
                  </span>
                </span>
              </button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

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
