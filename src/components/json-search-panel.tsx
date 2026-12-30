"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  ChevronDown,
  ChevronRight,
  ChevronUp,
  CaseSensitive,
  WholeWord,
  Regex,
  X,
  Replace,
  ReplaceAll,
} from "lucide-react";
import type { EditorView } from "@codemirror/view";
import {
  SearchQuery,
  setSearchQuery,
  findNext,
  findPrevious,
  replaceNext,
  replaceAll,
  closeSearchPanel,
} from "@codemirror/search";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

interface SearchPanelProps {
  view: EditorView | null;
  open: boolean;
  onClose: () => void;
  /** 数值变化时展开替换行（对应 ⌘H） */
  replaceRequest?: number;
}

/** VS Code 风格的查找 / 替换面板（悬浮在编辑器右上角） */
export function VsCodeSearchPanel({
  view,
  open,
  onClose,
  replaceRequest = 0,
}: SearchPanelProps) {
  const [showReplace, setShowReplace] = useState(false);
  const [query, setQuery] = useState("");
  const [replace, setReplace] = useState("");
  const [caseSensitive, setCaseSensitive] = useState(false);
  const [wholeWord, setWholeWord] = useState(false);
  const [regexp, setRegexp] = useState(false);
  const [matchCount, setMatchCount] = useState<{ current: number; total: number } | null>(
    null,
  );
  const searchRef = useRef<HTMLInputElement>(null);

  // ⌘H 打开时自动展开替换行
  useEffect(() => {
    if (replaceRequest > 0) setShowReplace(true);
  }, [replaceRequest]);

  // 面板打开后自动聚焦输入框
  useEffect(() => {
    if (!open) return;
    const timer = window.setTimeout(() => {
      searchRef.current?.focus();
      searchRef.current?.select();
    }, 20);
    return () => window.clearTimeout(timer);
  }, [open]);

  // 把查询同步给 CodeMirror
  useEffect(() => {
    if (!view) return;
    view.dispatch({
      effects: setSearchQuery.of(
        new SearchQuery({ search: query, replace, caseSensitive, wholeWord, regexp }),
      ),
    });
  }, [view, query, replace, caseSensitive, wholeWord, regexp]);

  // 统计匹配数
  useEffect(() => {
    if (!view || !query || !open) {
      setMatchCount(null);
      return;
    }
    const searchQuery = new SearchQuery({
      search: query,
      caseSensitive,
      wholeWord,
      regexp,
    });
    if (!searchQuery.valid) {
      setMatchCount({ current: 0, total: 0 });
      return;
    }
    let total = 0;
    const positions: number[] = [];
    const cursor = searchQuery.getCursor(view.state.doc);
    let result = cursor.next();
    while (!result.done) {
      total += 1;
      positions.push(result.value.from);
      result = cursor.next();
      if (total > 5000) break;
    }
    const head = view.state.selection.main.from;
    const current =
      positions.filter((position) => position < head).length %
      Math.max(positions.length, 1);
    setMatchCount({ current: total === 0 ? 0 : current + 1, total });
  }, [view, query, open, caseSensitive, wholeWord, regexp]);

  const run = useCallback(
    (command: (view: EditorView) => boolean) => {
      if (!view) return;
      command(view);
      view.focus();
    },
    [view],
  );

  const close = useCallback(() => {
    if (view) closeSearchPanel(view);
    onClose();
    view?.focus();
  }, [view, onClose]);

  if (!open || !view) return null;

  return (
    <div className="pointer-events-none absolute right-4 top-3 z-30 flex justify-end">
      <div className="pointer-events-auto w-[420px] max-w-[calc(100%-2rem)] rounded-lg border border-border bg-popover p-2 shadow-xl">
        {/* 查找行 */}
        <div className="flex items-center gap-1">
          <Button
            variant="ghost"
            size="icon-sm"
            onClick={() => setShowReplace((value) => !value)}
            aria-label="切换替换"
            title="切换替换"
            className="shrink-0 text-muted-foreground"
          >
            <ChevronRight
              className={cn("transition-transform", showReplace && "rotate-90")}
            />
          </Button>

          <div className="flex h-8 min-w-0 flex-1 items-center gap-0.5 rounded-md border border-input bg-background px-2 focus-within:border-ring focus-within:ring-2 focus-within:ring-ring/25">
            <input
              ref={searchRef}
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === "Enter") {
                  event.preventDefault();
                  if ((event.metaKey || event.ctrlKey) && showReplace) {
                    run(replaceAll);
                  } else {
                    run(event.shiftKey ? findPrevious : findNext);
                  }
                }
                if (event.key === "Escape") {
                  event.preventDefault();
                  close();
                }
              }}
              placeholder="查找"
              className="min-w-0 flex-1 bg-transparent text-[13px] outline-none placeholder:text-muted-foreground/70"
              spellCheck={false}
            />
            {matchCount && (
              <span
                className={cn(
                  "shrink-0 font-mono text-[11px]",
                  matchCount.total === 0 ? "text-destructive" : "text-muted-foreground",
                )}
              >
                {matchCount.total === 0
                  ? "无结果"
                  : `${matchCount.current}/${matchCount.total}`}
              </span>
            )}
            <ToggleButton
              active={caseSensitive}
              onClick={() => setCaseSensitive((value) => !value)}
              title="区分大小写"
            >
              <CaseSensitive />
            </ToggleButton>
            <ToggleButton
              active={wholeWord}
              onClick={() => setWholeWord((value) => !value)}
              title="全字匹配"
            >
              <WholeWord />
            </ToggleButton>
            <ToggleButton
              active={regexp}
              onClick={() => setRegexp((value) => !value)}
              title="使用正则表达式"
            >
              <Regex />
            </ToggleButton>
          </div>

          <Button
            variant="ghost"
            size="icon-sm"
            onClick={() => run(findPrevious)}
            aria-label="上一个匹配"
            title="上一个 (⇧↵)"
            className="shrink-0"
          >
            <ChevronUp />
          </Button>
          <Button
            variant="ghost"
            size="icon-sm"
            onClick={() => run(findNext)}
            aria-label="下一个匹配"
            title="下一个 (↵)"
            className="shrink-0"
          >
            <ChevronDown />
          </Button>
          <Button
            variant="ghost"
            size="icon-sm"
            onClick={close}
            aria-label="关闭"
            title="关闭 (Esc)"
            className="shrink-0"
          >
            <X />
          </Button>
        </div>

        {/* 替换行 */}
        {showReplace && (
          <div className="mt-1.5 flex items-center gap-1 pl-8">
            <div className="flex h-8 min-w-0 flex-1 items-center rounded-md border border-input bg-background px-2 focus-within:border-ring focus-within:ring-2 focus-within:ring-ring/25">
              <input
                value={replace}
                onChange={(event) => setReplace(event.target.value)}
                onKeyDown={(event) => {
                  if (event.key === "Enter") {
                    event.preventDefault();
                    run(event.metaKey || event.ctrlKey ? replaceAll : replaceNext);
                  }
                  if (event.key === "Escape") {
                    event.preventDefault();
                    close();
                  }
                }}
                placeholder="替换为（\n 表示换行）"
                className="min-w-0 flex-1 bg-transparent text-[13px] outline-none placeholder:text-muted-foreground/70"
                spellCheck={false}
              />
            </div>
            <Button
              variant="ghost"
              size="icon-sm"
              onClick={() => run(replaceNext)}
              aria-label="替换"
              title="替换"
              className="shrink-0"
            >
              <Replace />
            </Button>
            <Button
              variant="ghost"
              size="icon-sm"
              onClick={() => run(replaceAll)}
              aria-label="全部替换"
              title="全部替换 (⌘↵)"
              className="shrink-0"
            >
              <ReplaceAll />
            </Button>
          </div>
        )}

        {showReplace && (
          <p className="mt-1.5 pl-8 text-[10.5px] text-muted-foreground/75">
            支持 <code className="font-mono">\n</code> 换行、
            <code className="font-mono">\t</code> 制表符；正则模式下可用{" "}
            <code className="font-mono">$1</code> 引用分组。
          </p>
        )}
      </div>
    </div>
  );
}

function ToggleButton({
  active,
  onClick,
  title,
  children,
}: {
  active: boolean;
  onClick: () => void;
  title: string;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      title={title}
      aria-pressed={active}
      className={cn(
        "flex size-5 shrink-0 items-center justify-center rounded transition-colors [&_svg]:size-3.5",
        active
          ? "bg-primary/15 text-primary ring-1 ring-primary/30"
          : "text-muted-foreground/70 hover:bg-accent-soft hover:text-foreground",
      )}
    >
      {children}
    </button>
  );
}
