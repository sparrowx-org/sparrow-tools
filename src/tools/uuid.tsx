"use client";

import { useCallback, useEffect, useState } from "react";
import { RefreshCw, Copy } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { CopyButton } from "@/components/copy-button";
import { Field, Panel, Toolbar } from "@/components/field";
import { cn } from "@/lib/utils";

type Kind = "uuid" | "random";

const CHARSETS = {
  alphanumeric: "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789",
  lowercase: "abcdefghijklmnopqrstuvwxyz0123456789",
  uppercase: "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789",
  digits: "0123456789",
  hex: "0123456789abcdef",
} as const;

type CharsetKey = keyof typeof CHARSETS;

function randomInt(max: number) {
  const limit = Math.floor(0x100000000 / max) * max;
  const buffer = new Uint32Array(1);
  let value = 0;
  do {
    crypto.getRandomValues(buffer);
    value = buffer[0];
  } while (value >= limit);
  return value % max;
}

function randomString(length: number, charset: string) {
  let result = "";
  for (let i = 0; i < length; i += 1) result += charset[randomInt(charset.length)];
  return result;
}

export default function UuidTool() {
  const [kind, setKind] = useState<Kind>("uuid");
  const [count, setCount] = useState(5);
  const [length, setLength] = useState(21);
  const [charset, setCharset] = useState<CharsetKey>("alphanumeric");
  const [uppercase, setUppercase] = useState(false);
  const [hyphens, setHyphens] = useState(true);
  const [items, setItems] = useState<string[]>([]);

  const generate = useCallback(() => {
    const total = Math.min(Math.max(count, 1), 100);
    const next = Array.from({ length: total }, () => {
      if (kind === "uuid") {
        const value = crypto.randomUUID();
        const text = uppercase ? value.toUpperCase() : value;
        return hyphens ? text : text.replace(/-/g, "");
      }
      const value = randomString(
        Math.min(Math.max(length, 4), 128),
        CHARSETS[charset],
      );
      return uppercase ? value.toUpperCase() : value;
    });
    setItems(next);
  }, [kind, count, length, charset, uppercase, hyphens]);

  useEffect(() => {
    generate();
  }, [generate]);

  const output = items.join("\n");

  return (
    <div className="space-y-4">
      <Panel className="space-y-4">
        <Toolbar className="justify-between">
          <div className="flex rounded-lg bg-muted/70 p-0.5">
            {(
              [
                ["uuid", "UUID v4"],
                ["random", "随机字符串"],
              ] as const
            ).map(([value, label]) => (
              <button
                key={value}
                type="button"
                onClick={() => setKind(value)}
                className={cn(
                  "rounded-md px-3 py-1.5 text-sm font-medium transition-all",
                  kind === value
                    ? "bg-card text-foreground shadow-sm"
                    : "text-muted-foreground",
                )}
              >
                {label}
              </button>
            ))}
          </div>
          <Button size="sm" onClick={generate}>
            <RefreshCw /> 重新生成
          </Button>
        </Toolbar>

        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <Field label="数量">
            <Input
              type="number"
              min={1}
              max={100}
              value={count}
              onChange={(event) => setCount(Number(event.target.value) || 1)}
            />
          </Field>

          {kind === "random" ? (
            <>
              <Field label="长度">
                <Input
                  type="number"
                  min={4}
                  max={128}
                  value={length}
                  onChange={(event) => setLength(Number(event.target.value) || 21)}
                />
              </Field>
              <Field label="字符集">
                <Select
                  value={charset}
                  onValueChange={(value) => setCharset(value as CharsetKey)}
                >
                  <SelectTrigger className="h-9 w-full">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="alphanumeric">字母 + 数字</SelectItem>
                    <SelectItem value="lowercase">小写 + 数字</SelectItem>
                    <SelectItem value="uppercase">大写 + 数字</SelectItem>
                    <SelectItem value="digits">仅数字</SelectItem>
                    <SelectItem value="hex">十六进制</SelectItem>
                  </SelectContent>
                </Select>
              </Field>
            </>
          ) : (
            <Field label="格式">
              <Select
                value={hyphens ? "hyphen" : "plain"}
                onValueChange={(value) => setHyphens(value === "hyphen")}
              >
                <SelectTrigger className="h-9 w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="hyphen">带连字符</SelectItem>
                  <SelectItem value="plain">无连字符</SelectItem>
                </SelectContent>
              </Select>
            </Field>
          )}

          <Field label="大小写">
            <label className="flex h-9 items-center justify-between rounded-lg border px-3">
              <span className="text-xs text-muted-foreground">转大写</span>
              <Switch checked={uppercase} onCheckedChange={setUppercase} />
            </label>
          </Field>
        </div>
      </Panel>

      <Panel className="space-y-2">
        <div className="flex items-center justify-between">
          <span className="text-xs text-muted-foreground">
            共 {items.length} 条 · 每行一条
          </span>
          <div className="flex items-center gap-1">
            <Button size="sm" variant="ghost" onClick={() => navigator.clipboard.writeText(output)}>
              <Copy /> 全部复制
            </Button>
          </div>
        </div>
        <div className="divide-y divide-border/60 overflow-hidden rounded-lg border bg-muted/20">
          {items.map((item, index) => (
            <div
              key={`${item}-${index}`}
              className="group flex items-center gap-2 px-3 py-2"
            >
              <span className="w-6 shrink-0 text-right font-mono text-[10px] text-muted-foreground/60">
                {index + 1}
              </span>
              <code className="min-w-0 flex-1 break-all font-mono text-[12.5px]">
                {item}
              </code>
              <span className="opacity-0 transition-opacity group-hover:opacity-100">
                <CopyButton value={item} size="icon-sm" />
              </span>
            </div>
          ))}
        </div>
      </Panel>
    </div>
  );
}
