"use client";

import { useEffect, useMemo, useState, type KeyboardEvent, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import {
  Check,
  Command as CommandIcon,
  Monitor,
  Moon,
  Search,
  Sun,
} from "lucide-react";
import { Modal, SearchField } from "@heroui/react";
import { searchTools, tools, type Tool } from "@/lib/tools";
import { getRecentTools, pushRecentTool } from "@/lib/recent";
import { cn } from "@/lib/utils";
import type { ThemePreference } from "@/lib/use-theme";

const itemClass =
  "flex w-full cursor-pointer items-center gap-3 rounded-xl px-3 py-2.5 text-left outline-none transition-colors hover:bg-default data-[active=true]:bg-default";
const groupLabelClass =
  "px-3 py-1.5 text-[10px] font-semibold uppercase tracking-wider text-muted";

interface Row {
  key: string;
  onSelect: () => void;
  content: ReactNode;
}

interface Group {
  key: string;
  label: string;
  rows: Row[];
}

function ToolRow(tool: Tool) {
  const Icon = tool.icon;
  return (
    <>
      <span
        className={cn(
          "flex size-8 shrink-0 items-center justify-center rounded-lg bg-gradient-to-br text-white shadow-sm",
          tool.accent,
        )}
      >
        <Icon className="size-4" />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block truncate text-sm font-medium">{tool.name}</span>
        <span className="block truncate text-xs text-muted">{tool.tagline}</span>
      </span>
      <span className="shrink-0 text-[10px] text-muted">
        {tool.category} · {tool.runtime === "server" ? "服务端" : "客户端"}
      </span>
    </>
  );
}

interface CommandMenuProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onToggleTheme: () => void;
  themePreference?: ThemePreference;
  onSelectTheme?: (preference: ThemePreference) => void;
}

export function CommandMenu({
  open,
  onOpenChange,
  onToggleTheme,
  themePreference = "system",
  onSelectTheme,
}: CommandMenuProps) {
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [recent, setRecent] = useState<string[]>([]);
  const [activeIndex, setActiveIndex] = useState(0);

  useEffect(() => {
    if (open) {
      setQuery("");
      setRecent(getRecentTools());
      setActiveIndex(0);
    }
  }, [open]);

  useEffect(() => {
    setActiveIndex(0);
  }, [query]);

  const results = useMemo(() => searchTools(query), [query]);
  const recentTools = recent
    .map((id) => tools.find((tool) => tool.id === id))
    .filter((tool): tool is Tool => Boolean(tool));

  function pick(id: string) {
    pushRecentTool(id);
    onOpenChange(false);
    router.push(`/tool/${id}`);
  }

  const groups = useMemo<Group[]>(() => {
    const next: Group[] = [];

    if (!query && recentTools.length > 0) {
      next.push({
        key: "recent",
        label: "最近使用",
        rows: recentTools.map((tool) => ({
          key: `recent-${tool.id}`,
          onSelect: () => pick(tool.id),
          content: ToolRow(tool),
        })),
      });
    }

    if (results.length > 0) {
      next.push({
        key: "tools",
        label: query ? "搜索结果" : "全部工具",
        rows: results.map((tool) => ({
          key: tool.id,
          onSelect: () => pick(tool.id),
          content: ToolRow(tool),
        })),
      });
    }

    if (!query) {
      next.push({
        key: "actions",
        label: "快捷操作",
        rows: [
          ...(
            [
              ["system", "跟随系统主题", Monitor],
              ["light", "浅色主题", Sun],
              ["dark", "深色主题", Moon],
            ] as const
          ).map(([value, label, Icon]) => ({
            key: `theme-${value}`,
            onSelect: () => {
              if (onSelectTheme) onSelectTheme(value);
              else onToggleTheme();
              onOpenChange(false);
            },
            content: (
              <>
                <span className="flex size-8 items-center justify-center rounded-lg bg-default">
                  <Icon className="size-4" />
                </span>
                <span className="flex-1 text-sm">{label}</span>
                {themePreference === value && (
                  <Check className="size-4 text-accent" />
                )}
              </>
            ),
          })),
          {
            key: "home",
            onSelect: () => {
              onOpenChange(false);
              router.push("/");
            },
            content: (
              <>
                <span className="flex size-8 items-center justify-center rounded-lg bg-default">
                  <CommandIcon className="size-4" />
                </span>
                <span className="text-sm">回到首页</span>
              </>
            ),
          },
        ],
      });
    }

    return next;
  }, [query, recentTools, results, themePreference, onOpenChange, onSelectTheme, onToggleTheme, router]);

  const flatRows = useMemo(() => groups.flatMap((group) => group.rows), [groups]);

  function onInputKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (event.key === "ArrowDown") {
      event.preventDefault();
      setActiveIndex((current) =>
        flatRows.length === 0 ? 0 : (current + 1) % flatRows.length,
      );
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      setActiveIndex((current) =>
        flatRows.length === 0
          ? 0
          : (current - 1 + flatRows.length) % flatRows.length,
      );
    } else if (event.key === "Enter") {
      event.preventDefault();
      flatRows[activeIndex]?.onSelect();
    }
  }

  let rowIndex = 0;

  return (
    <Modal.Backdrop isOpen={open} onOpenChange={onOpenChange}>
      <Modal.Container>
        <Modal.Dialog className="overflow-hidden p-0 sm:max-w-[36rem]">
          <Modal.Header className="sr-only">
            <Modal.Heading>搜索工具</Modal.Heading>
          </Modal.Header>
          <Modal.Body className="p-0">
            <div className="border-b border-border p-3">
              <SearchField
                value={query}
                onChange={setQuery}
                fullWidth
                variant="secondary"
                aria-label="搜索工具"
              >
                <SearchField.Group>
                  <SearchField.SearchIcon />
                  <SearchField.Input
                    autoFocus
                    placeholder="搜索工具，例如 JSON、哈希、时间戳…"
                    onKeyDown={onInputKeyDown}
                  />
                  <SearchField.ClearButton />
                </SearchField.Group>
              </SearchField>
            </div>

            <div className="max-h-[min(24rem,55dvh)] overflow-y-auto p-2">
              {groups.length === 0 ? (
                <div className="flex flex-col items-center gap-2 py-10 text-center text-sm text-muted">
                  <Search className="size-5 opacity-50" />
                  没有找到匹配的工具
                </div>
              ) : (
                groups.map((group) => (
                  <div key={group.key} className="mb-1 last:mb-0">
                    <div className={groupLabelClass}>{group.label}</div>
                    <div className="flex flex-col gap-0.5">
                      {group.rows.map((row) => {
                        const index = rowIndex++;
                        return (
                          <button
                            key={row.key}
                            type="button"
                            className={itemClass}
                            data-active={index === activeIndex}
                            onMouseEnter={() => setActiveIndex(index)}
                            onClick={row.onSelect}
                          >
                            {row.content}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                ))
              )}
            </div>
          </Modal.Body>
          <Modal.Footer className="justify-between border-t border-border px-4 py-2 text-[11px] text-muted">
            <span className="flex items-center gap-1.5">
              <kbd className="rounded border border-border px-1.5 py-0.5 font-sans text-[10px]">
                ↑↓
              </kbd>
              选择
              <kbd className="ml-1 rounded border border-border px-1.5 py-0.5 font-sans text-[10px]">
                ↵
              </kbd>
              打开
            </span>
            <span className="flex items-center gap-1.5">
              <kbd className="rounded border border-border px-1.5 py-0.5 font-sans text-[10px]">
                esc
              </kbd>
              关闭
            </span>
          </Modal.Footer>
        </Modal.Dialog>
      </Modal.Container>
    </Modal.Backdrop>
  );
}
