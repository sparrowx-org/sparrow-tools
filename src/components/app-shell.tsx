"use client";

import { useCallback, useEffect, useState, type ReactNode } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  History,
  LayoutGrid,
  Menu,
  Monitor,
  Moon,
  Search,
  Server,
  Sun,
} from "lucide-react";
import {
  Button,
  Modal,
  Toast,
  Tooltip,
} from "@heroui/react";
import { CommandMenu } from "@/components/command-menu";
import { useTheme } from "@/lib/use-theme";
import { tools } from "@/lib/tools";
import { cn } from "@/lib/utils";

type NavId = "home" | "client" | "server" | "recent";
type ActionId = NavId | "search";

const mobileNav: {
  id: NavId;
  label: string;
  hint: string;
  icon: typeof LayoutGrid;
}[] = [
  { id: "home", label: "全部工具", hint: "浏览所有 Sparrow 工具", icon: LayoutGrid },
  { id: "client", label: "客户端工具", hint: "在浏览器内运行", icon: Monitor },
  { id: "server", label: "服务端工具", hint: "需要服务端插件支持", icon: Server },
  { id: "recent", label: "最近使用", hint: "快速回到常用工具", icon: History },
];

const desktopNav = mobileNav.filter(
  (item) => item.id !== "server" || tools.some((tool) => tool.runtime === "server"),
);
const logoSrc = `${process.env.NEXT_PUBLIC_BASE_PATH ?? ""}/logo.svg`;

function isEditable(target: EventTarget | null) {
  if (!(target instanceof HTMLElement)) return false;
  return (
    target.isContentEditable ||
    ["INPUT", "TEXTAREA", "SELECT"].includes(target.tagName)
  );
}

function activeNavFromLocation(pathname: string): NavId | null {
  if (pathname !== "/") return null;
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
  const [activeNav, setActiveNav] = useState<NavId | null>("home");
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
    (id: ActionId) => {
      if (id === "search") {
        setMobileOpen(false);
        setCommandOpen(true);
        return;
      }
      setActiveNav(id);
      setMobileOpen(false);
      if (id === "home") router.push("/");
      else if (id === "recent") router.push("/?view=recent");
      else router.push(`/?runtime=${id}`);
    },
    [router],
  );

  return (
    <>
      <div className="flex h-dvh w-full overflow-hidden bg-background">
        <aside className="relative z-30 hidden w-[76px] shrink-0 flex-col items-center border-r border-border bg-surface/60 py-4 lg:flex">
          <Link
            href="/"
            aria-label="Sparrow Tools 首页"
            className="flex size-11 items-center justify-center rounded-2xl bg-accent text-accent-foreground shadow-sm transition-transform hover:scale-105"
          >
            <img
              src={logoSrc}
              alt=""
              className="size-6 brightness-0 invert"
            />
          </Link>

          <nav aria-label="主导航" className="mt-7 flex flex-col items-center gap-2">
            {desktopNav.map((item) => {
              const Icon = item.icon;
              const active = activeNav === item.id;
              return (
                <Tooltip key={item.id} delay={0}>
                  <Button
                    isIconOnly
                    variant="ghost"
                    size="md"
                    aria-label={item.label}
                    aria-current={active ? "page" : undefined}
                    onPress={() => navigate(item.id)}
                    className={cn(
                      "size-10 rounded-xl",
                      active
                        ? "bg-accent-soft text-accent"
                        : "text-muted hover:bg-default hover:text-foreground",
                    )}
                  >
                    <Icon className="size-[18px]" />
                  </Button>
                  <Tooltip.Content placement="right">{item.label}</Tooltip.Content>
                </Tooltip>
              );
            })}
          </nav>

          <div className="mt-auto flex flex-col items-center gap-2">
            <Tooltip delay={0}>
              <Button
                isIconOnly
                variant="ghost"
                size="md"
                aria-label="搜索工具"
                onPress={() => setCommandOpen(true)}
                className="size-10 rounded-xl text-muted hover:bg-default hover:text-foreground"
              >
                <Search className="size-[18px]" />
              </Button>
              <Tooltip.Content placement="right">搜索工具</Tooltip.Content>
            </Tooltip>

            <Tooltip delay={0}>
              <Button
                isIconOnly
                variant="ghost"
                size="md"
                aria-label="切换主题"
                onPress={() =>
                  setPreference(theme === "dark" ? "light" : "dark")
                }
                className="size-10 rounded-xl text-muted hover:bg-default hover:text-foreground"
              >
                {mounted && theme === "light" ? (
                  <Moon className="size-[18px]" />
                ) : (
                  <Sun className="size-[18px]" />
                )}
              </Button>
              <Tooltip.Content placement="right">切换主题</Tooltip.Content>
            </Tooltip>
          </div>
        </aside>

        <div className="min-h-0 min-w-0 flex-1">{children}</div>

        <div className="fixed bottom-4 left-4 z-40 flex items-center gap-2 lg:hidden">
          <Button
            isIconOnly
            variant="secondary"
            size="lg"
            className="size-11 rounded-2xl shadow-lg"
            aria-label="打开导航"
            onPress={() => setMobileOpen(true)}
          >
            <Menu className="size-5" />
          </Button>
          <Button
            isIconOnly
            variant="secondary"
            size="lg"
            className="size-11 rounded-2xl shadow-lg"
            aria-label="搜索工具"
            onPress={() => setCommandOpen(true)}
          >
            <Search className="size-5" />
          </Button>
        </div>
      </div>

      <Modal.Backdrop
        isOpen={mobileOpen}
        onOpenChange={setMobileOpen}
        className="lg:hidden"
      >
        <Modal.Container>
          <Modal.Dialog className="sm:max-w-[22rem]">
            <Modal.CloseTrigger aria-label="关闭导航" />
            <Modal.Header>
              <span className="flex size-9 items-center justify-center rounded-xl bg-accent text-accent-foreground">
                <img
                  src={logoSrc}
                  alt=""
                  className="size-5 brightness-0 invert"
                />
              </span>
              <Modal.Heading>导航</Modal.Heading>
            </Modal.Header>
            <Modal.Body className="flex flex-col gap-2">
              {mobileNav
                .filter(
                  (item) =>
                    item.id !== "server" ||
                    desktopNav.some((entry) => entry.id === "server"),
                )
                .map((item) => {
                  const Icon = item.icon;
                  const active = activeNav === item.id;
                  return (
                    <Button
                      key={item.id}
                      variant={active ? "secondary" : "ghost"}
                      fullWidth
                      className={cn(
                        "h-auto justify-start gap-3 px-3 py-2.5",
                        active && "bg-accent-soft text-accent",
                      )}
                      onPress={() => navigate(item.id)}
                    >
                      <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-default">
                        <Icon className="size-4" />
                      </span>
                      <span className="min-w-0 text-left">
                        <span className="block text-sm font-medium">{item.label}</span>
                        <span className="block truncate text-[11px] opacity-60">
                          {item.hint}
                        </span>
                      </span>
                    </Button>
                  );
                })}
            </Modal.Body>
            <Modal.Footer className="flex-col">
              <Button
                variant="tertiary"
                fullWidth
                className="justify-start gap-3"
                onPress={() =>
                  setPreference(theme === "dark" ? "light" : "dark")
                }
              >
                <span className="flex size-9 items-center justify-center rounded-xl bg-default">
                  {mounted && theme === "light" ? (
                    <Moon className="size-4" />
                  ) : (
                    <Sun className="size-4" />
                  )}
                </span>
                <span className="text-left">
                  <span className="block text-sm font-medium">
                    当前：{theme === "light" ? "浅色" : "深色"}
                  </span>
                  <span className="block text-[11px] opacity-60">点击切换主题</span>
                </span>
              </Button>
            </Modal.Footer>
          </Modal.Dialog>
        </Modal.Container>
      </Modal.Backdrop>

      <CommandMenu
        open={commandOpen}
        onOpenChange={setCommandOpen}
        onToggleTheme={toggle}
        themePreference={preference}
        onSelectTheme={setPreference}
      />
      <Toast.Provider placement="top" />
    </>
  );
}
