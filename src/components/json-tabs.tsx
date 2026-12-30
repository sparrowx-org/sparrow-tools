"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { FileJson, Plus, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";

export interface JsonDoc {
  id: string;
  name: string;
  content: string;
}

const STORE_KEY = "json:docs";
const ACTIVE_KEY = "json:active-doc";

function newId() {
  return Math.random().toString(36).slice(2, 10);
}

const SAMPLE = `{
  "name": "Sparrow Tools",
  "version": "0.1.0",
  "private": true,
  "features": ["json", "hash", "timestamp"],
  "author": { "name": "Sparrow", "url": "https://example.com" },
  "stars": 128,
  "active": true,
  "deprecated": null
}`;

function loadDocs(): JsonDoc[] {
  try {
    const raw = window.localStorage.getItem(`sparrow:${STORE_KEY}`);
    if (raw) {
      const parsed = JSON.parse(raw) as JsonDoc[];
      if (Array.isArray(parsed) && parsed.length > 0) return parsed;
    }
    // 兼容旧版本的单文档存储
    const legacy = window.localStorage.getItem("sparrow:json:input");
    if (legacy) {
      const content = JSON.parse(legacy) as string;
      if (typeof content === "string" && content) {
        return [{ id: newId(), name: "data.json", content }];
      }
    }
  } catch {
    /* ignore */
  }
  return [{ id: newId(), name: "data.json", content: SAMPLE }];
}

export function useJsonDocs() {
  const [docs, setDocs] = useState<JsonDoc[]>(loadDocs);
  const [activeId, setActiveId] = useState<string>(() => {
    try {
      const saved = window.localStorage.getItem(`sparrow:${ACTIVE_KEY}`);
      if (saved && loadDocs().some((doc) => doc.id === saved)) return saved;
    } catch {
      /* ignore */
    }
    return "";
  });

  const activeIdResolved = useMemo(() => {
    if (docs.some((doc) => doc.id === activeId)) return activeId;
    return docs[0]?.id ?? "";
  }, [docs, activeId]);

  useEffect(() => {
    try {
      window.localStorage.setItem(`sparrow:${STORE_KEY}`, JSON.stringify(docs));
    } catch {
      /* ignore */
    }
  }, [docs]);

  useEffect(() => {
    try {
      window.localStorage.setItem(`sparrow:${ACTIVE_KEY}`, activeIdResolved);
    } catch {
      /* ignore */
    }
  }, [activeIdResolved]);

  const active = useMemo(
    () => docs.find((doc) => doc.id === activeIdResolved) ?? docs[0],
    [docs, activeIdResolved],
  );

  const setContent = useCallback(
    (content: string) => {
      setDocs((current) =>
        current.map((doc) =>
          doc.id === activeIdResolved ? { ...doc, content } : doc,
        ),
      );
    },
    [activeIdResolved],
  );

  const setName = useCallback(
    (name: string) => {
      setDocs((current) =>
        current.map((doc) =>
          doc.id === activeIdResolved ? { ...doc, name } : doc,
        ),
      );
    },
    [activeIdResolved],
  );

  const addDoc = useCallback(() => {
    const id = newId();
    setDocs((current) => {
      const index = current.findIndex((doc) => doc.id === activeIdResolved);
      const next = [...current];
      next.splice(index + 1, 0, { id, name: `未命名-${current.length + 1}.json`, content: "" });
      return next;
    });
    setActiveId(id);
  }, [activeIdResolved]);

  const closeDoc = useCallback(
    (id: string) => {
      if (docs.length <= 1) {
        setDocs((current) =>
          current.map((doc) => (doc.id === id ? { ...doc, content: "" } : doc)),
        );
        return;
      }
      const index = docs.findIndex((doc) => doc.id === id);
      const next = docs.filter((doc) => doc.id !== id);
      if (id === activeIdResolved) {
        const fallback = next[Math.min(index, next.length - 1)];
        if (fallback) setActiveId(fallback.id);
      }
      setDocs(next);
    },
    [docs, activeIdResolved],
  );

  return {
    docs,
    active,
    activeId: activeIdResolved,
    setActiveId,
    setContent,
    setName,
    addDoc,
    closeDoc,
  };
}

export function DocTabBar({
  docs,
  activeId,
  onSelect,
  onClose,
  onAdd,
  onRename,
}: {
  docs: JsonDoc[];
  activeId: string;
  onSelect: (id: string) => void;
  onClose: (id: string) => void;
  onAdd: () => void;
  onRename: (name: string) => void;
}) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (editing) {
      inputRef.current?.focus();
      inputRef.current?.select();
    }
  }, [editing]);

  function startRename(name: string) {
    setDraft(name);
    setEditing(true);
  }

  function commitRename() {
    const value = draft.trim();
    if (value) onRename(value);
    setEditing(false);
  }

  return (
    <div className="flex shrink-0 items-center gap-1 border-b border-border/70 bg-default/40">
      <div
        ref={scrollRef}
        role="tablist"
        aria-label="文档标签"
        className="flex min-w-0 flex-1 items-center overflow-x-auto"
      >
        {docs.map((doc) => {
          const isActive = doc.id === activeId;
          return (
            <div
              key={doc.id}
              role="tab"
              aria-selected={isActive}
              tabIndex={0}
              onClick={() => onSelect(doc.id)}
              onDoubleClick={() => isActive && startRename(doc.name)}
              onKeyDown={(event) => {
                if (event.key === "Enter" || event.key === " ") {
                  event.preventDefault();
                  onSelect(doc.id);
                }
              }}
              className={cn(
                "group relative flex h-9 shrink-0 cursor-pointer select-none items-center gap-1.5 border-r border-border/60 px-3 text-[12.5px] transition-colors",
                isActive
                  ? "bg-background text-foreground"
                  : "text-muted-foreground hover:bg-background/50 hover:text-foreground",
              )}
            >
              {isActive && (
                <span className="absolute inset-x-0 top-0 h-[2px] bg-primary" />
              )}
              <FileJson
                className={cn(
                  "size-3.5 shrink-0",
                  isActive ? "text-primary" : "text-muted-foreground/70",
                )}
              />
              {isActive && editing ? (
                <input
                  ref={inputRef}
                  value={draft}
                  onChange={(event) => setDraft(event.target.value)}
                  onBlur={commitRename}
                  onKeyDown={(event) => {
                    if (event.key === "Enter") commitRename();
                    if (event.key === "Escape") setEditing(false);
                    event.stopPropagation();
                  }}
                  onClick={(event) => event.stopPropagation()}
                  className="h-5 w-28 rounded border border-ring bg-background px-1 text-[12.5px] outline-none"
                />
              ) : (
                <span className="max-w-[160px] truncate" title="双击可重命名">
                  {doc.name}
                </span>
              )}
              <button
                type="button"
                aria-label="关闭标签"
                onClick={(event) => {
                  event.stopPropagation();
                  onClose(doc.id);
                }}
                className="ml-1 flex size-4 items-center justify-center rounded opacity-0 transition-opacity hover:bg-accent-soft group-hover:opacity-100 focus:opacity-100 data-[active=true]:opacity-100"
                data-active={isActive}
              >
                <X className="size-3" />
              </button>
            </div>
          );
        })}
      </div>

      <Button
        variant="ghost"
        size="icon-sm"
        onClick={onAdd}
        aria-label="新建文档"
        title="新建文档"
        className="mr-1 shrink-0 text-muted-foreground"
      >
        <Plus />
      </Button>
    </div>
  );
}
