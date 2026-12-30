"use client";

import { useEffect, useMemo, useState } from "react";
import CodeMirror from "@uiw/react-codemirror";
import { json } from "@codemirror/lang-json";
import { linter, lintGutter } from "@codemirror/lint";
import { EditorView } from "@codemirror/view";
import type { Extension } from "@codemirror/state";
import { openSearchPanel, search, searchPanelOpen } from "@codemirror/search";
import { cn } from "@/lib/utils";
import { useIsDark } from "@/lib/use-is-dark";
import { VsCodeSearchPanel } from "@/components/json-search-panel";

const fontOverrides = EditorView.theme({
  "&": {
    fontFamily:
      '"JetBrains Mono", ui-monospace, SFMono-Regular, "SF Mono", Menlo, Consolas, monospace',
    fontSize: "12.8px",
    backgroundColor: "transparent",
  },
  ".cm-content": { padding: "14px 0", caretColor: "var(--primary)" },
  ".cm-gutters": {
    backgroundColor: "transparent",
    borderRight: "1px solid var(--border)",
    color: "var(--muted-foreground)",
  },
  ".cm-activeLine": {
    backgroundColor: "color-mix(in oklch, var(--primary) 7%, transparent)",
  },
  ".cm-activeLineGutter": {
    backgroundColor: "color-mix(in oklch, var(--primary) 7%, transparent)",
  },
  "&.cm-focused": { outline: "none" },
  ".cm-selectionBackground, ::selection": {
    backgroundColor: "color-mix(in oklch, var(--primary) 24%, transparent) !important",
  },
  ".cm-scroller": { overflow: "auto", lineHeight: "1.65" },
  ".cm-foldPlaceholder": {
    backgroundColor: "var(--muted)",
    border: "1px solid var(--border)",
    color: "var(--muted-foreground)",
    borderRadius: "4px",
  },
});

const lightTheme = EditorView.theme(
  {
    ".cm-tooltip": {
      backgroundColor: "var(--popover)",
      border: "1px solid var(--border)",
      color: "var(--popover-foreground)",
    },
  },
  { dark: false },
);

function jsonLinter() {
  return linter((view) => {
    const text = view.state.doc.toString();
    if (!text.trim()) return [];
    try {
      JSON.parse(text);
      return [];
    } catch (error) {
      const message = error instanceof Error ? error.message : "JSON 语法错误";
      const position = /position (\d+)/.exec(message);
      const from = position ? Math.min(Number(position[1]), text.length) : 0;
      return [{ from, to: Math.min(from + 1, text.length), severity: "error", message }];
    }
  });
}

interface JsonEditorProps {
  value: string;
  onChange: (value: string) => void;
  className?: string;
  readOnly?: boolean;
}

/** 编辑器始终撑满父容器，父容器负责给定高度 */
export function JsonEditor({
  value,
  onChange,
  className,
  readOnly = false,
}: JsonEditorProps) {
  const dark = useIsDark();
  const [cursor, setCursor] = useState({ line: 1, column: 1 });
  const [view, setView] = useState<EditorView | null>(null);
  const [searchOpen, setSearchOpen] = useState(false);
  const [replaceRequest, setReplaceRequest] = useState(0);

  // 在页面任意位置按 ⌘F 查找、⌘H 替换（与 VS Code 一致）
  useEffect(() => {
    if (!view) return;
    const onKeyDown = (event: KeyboardEvent) => {
      const mod = event.metaKey || event.ctrlKey;
      if (!mod) return;
      const key = event.key.toLowerCase();
      if (key === "f") {
        event.preventDefault();
        view.focus();
        openSearchPanel(view);
      } else if (key === "h") {
        event.preventDefault();
        view.focus();
        openSearchPanel(view);
        setReplaceRequest((value) => value + 1);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [view]);

  const extensions = useMemo<Extension[]>(
    () => [
      json(),
      jsonLinter(),
      lintGutter(),
      EditorView.lineWrapping,
      fontOverrides,
      lightTheme,
      // 保留查找命令与状态，但隐藏 CodeMirror 自带面板，改用自定义 VS Code 风格面板
      search({ top: true, createPanel: () => ({ dom: document.createElement("span") }) }),
      EditorView.updateListener.of((update) => {
        const open = searchPanelOpen(update.state);
        setSearchOpen((current) => (current === open ? current : open));
      }),
    ],
    [],
  );

  return (
    <div className={cn("json-editor flex min-h-0 flex-1 flex-col", className)}>
      {/* 用绝对定位让编辑器严格等于容器高度，避免内容撑高后被裁掉而没有滚动条 */}
      <div className="relative min-h-0 flex-1 overflow-hidden">
        <CodeMirror
          className="absolute inset-0"
          value={value}
          theme={dark ? "dark" : "light"}
          extensions={extensions}
          editable={!readOnly}
          readOnly={readOnly}
          onChange={onChange}
          onCreateEditor={(instance) => setView(instance)}
          onUpdate={(update) => {
            setView(update.view);
            const head = update.state.selection.main.head;
            const line = update.state.doc.lineAt(head);
            const next = { line: line.number, column: head - line.from + 1 };
            setCursor((current) =>
              current.line === next.line && current.column === next.column
                ? current
                : next,
            );
          }}
          basicSetup={{
            lineNumbers: true,
            foldGutter: true,
            highlightActiveLine: true,
            highlightActiveLineGutter: true,
            bracketMatching: true,
            closeBrackets: true,
            autocompletion: true,
            highlightSelectionMatches: true,
            searchKeymap: true,
            history: true,
            drawSelection: true,
          }}
        />
        <VsCodeSearchPanel
          view={view}
          open={searchOpen}
          onClose={() => setSearchOpen(false)}
          replaceRequest={replaceRequest}
        />
      </div>
      <div className="flex shrink-0 items-center justify-between border-t border-border/60 bg-default/20 px-3 py-1 font-mono text-[10.5px] text-muted-foreground">
        <span>
          行 {cursor.line}，列 {cursor.column}
        </span>
        <span>{readOnly ? "只读" : "JSON"}</span>
      </div>
    </div>
  );
}
