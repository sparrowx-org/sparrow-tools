"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Check, Command as CommandIcon, Monitor, Moon, Sun } from "lucide-react";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
  CommandSeparator,
} from "@/components/ui/command";
import { searchTools, tools, type Tool } from "@/lib/tools";
import { getRecentTools, pushRecentTool } from "@/lib/recent";
import { cn } from "@/lib/utils";
import type { ThemePreference } from "@/lib/use-theme";

function ToolRow({ tool, onPick }: { tool: Tool; onPick: (id: string) => void }) {
  const Icon = tool.icon;
  return (
    <CommandItem
      value={`${tool.name} ${tool.tagline} ${tool.category} ${tool.keywords.join(" ")}`}
      onSelect={() => onPick(tool.id)}
      className="gap-3 py-2.5"
    >
      <span
        className={cn(
          "flex size-8 shrink-0 items-center justify-center rounded-md bg-gradient-to-br text-white",
          tool.accent,
        )}
      >
        <Icon className="size-4" />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block truncate text-sm font-medium">{tool.name}</span>
        <span className="block truncate text-xs text-muted-foreground">
          {tool.tagline}
        </span>
      </span>
      <span className="shrink-0 text-[10px] text-muted-foreground/70">
        {tool.category} · {tool.runtime === "server" ? "服务端" : "客户端"}
      </span>
    </CommandItem>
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

  useEffect(() => {
    if (open) {
      setQuery("");
      setRecent(getRecentTools());
    }
  }, [open]);

  const results = useMemo(() => searchTools(query), [query]);
  const recentTools = recent
    .map((id) => tools.find((tool) => tool.id === id))
    .filter((tool): tool is Tool => Boolean(tool));
  const showRecent = !query && recentTools.length > 0;

  function pick(id: string) {
    pushRecentTool(id);
    onOpenChange(false);
    router.push(`/tool/${id}`);
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        showClose={false}
        className="top-[16%] max-w-xl translate-y-0 gap-0 overflow-hidden p-0"
      >
        <DialogTitle className="sr-only">搜索工具</DialogTitle>
        <Command shouldFilter={false} loop>
          <CommandInput
            value={query}
            onValueChange={setQuery}
            placeholder="搜索工具，例如 JSON、哈希、时间戳…"
          />
          <CommandList>
            <CommandEmpty>没有找到匹配的工具</CommandEmpty>

            {showRecent && (
              <>
                <CommandGroup heading="最近使用">
                  {recentTools.map((tool) => (
                    <ToolRow key={`recent-${tool.id}`} tool={tool} onPick={pick} />
                  ))}
                </CommandGroup>
                <CommandSeparator />
              </>
            )}

            <CommandGroup heading={query ? "搜索结果" : "全部工具"}>
              {results.map((tool) => (
                <ToolRow key={tool.id} tool={tool} onPick={pick} />
              ))}
            </CommandGroup>

            {!query && (
              <>
                <CommandSeparator />
                <CommandGroup heading="快捷操作">
                  {(
                    [
                      ["system", "跟随系统主题", Monitor],
                      ["light", "浅色主题", Sun],
                      ["dark", "深色主题", Moon],
                    ] as const
                  ).map(([value, label, Icon]) => (
                    <CommandItem
                      key={value}
                      value={`主题 ${label} theme ${value}`}
                      onSelect={() => {
                        if (onSelectTheme) onSelectTheme(value);
                        else onToggleTheme();
                        onOpenChange(false);
                      }}
                      className="gap-3 py-2.5"
                    >
                      <span className="flex size-8 items-center justify-center rounded-md bg-muted">
                        <Icon className="size-4" />
                      </span>
                      <span className="flex-1 text-sm">{label}</span>
                      {themePreference === value && (
                        <Check className="size-4 text-primary" />
                      )}
                    </CommandItem>
                  ))}
                  <CommandItem
                    value="首页 全部工具 home"
                    onSelect={() => {
                      onOpenChange(false);
                      router.push("/");
                    }}
                    className="gap-3 py-2.5"
                  >
                    <span className="flex size-8 items-center justify-center rounded-md bg-muted">
                      <CommandIcon className="size-4" />
                    </span>
                    <span className="text-sm">回到首页</span>
                  </CommandItem>
                </CommandGroup>
              </>
            )}
          </CommandList>

          <div className="flex items-center justify-between border-t border-border/70 px-3 py-2 text-[11px] text-muted-foreground">
            <span className="flex items-center gap-1.5">
              <kbd className="rounded border bg-muted px-1.5 py-0.5 font-sans text-[10px]">
                ↑↓
              </kbd>
              选择
              <kbd className="ml-1 rounded border bg-muted px-1.5 py-0.5 font-sans text-[10px]">
                ↵
              </kbd>
              打开
            </span>
            <span className="flex items-center gap-1.5">
              <kbd className="rounded border bg-muted px-1.5 py-0.5 font-sans text-[10px]">
                esc
              </kbd>
              关闭
            </span>
          </div>
        </Command>
      </DialogContent>
    </Dialog>
  );
}
