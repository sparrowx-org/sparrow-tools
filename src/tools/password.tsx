"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { Copy, RefreshCw, ShieldCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { Badge } from "@/components/ui/badge";
import { Field, Panel } from "@/components/field";
import { cn } from "@/lib/utils";

const UPPER = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";
const LOWER = "abcdefghijklmnopqrstuvwxyz";
const DIGITS = "0123456789";
const SYMBOLS = "!@#$%^&*()-_=+[]{};:,.<>?/|~";
const AMBIGUOUS = /[0O1lI|`'"]/g;

function randomInt(max: number) {
  if (max <= 0) return 0;
  const limit = Math.floor(0x100000000 / max) * max;
  const buffer = new Uint32Array(1);
  let value = 0;
  do {
    crypto.getRandomValues(buffer);
    value = buffer[0];
  } while (value >= limit);
  return value % max;
}

export default function PasswordTool() {
  const [length, setLength] = useState(20);
  const [options, setOptions] = useState({
    upper: true,
    lower: true,
    digits: true,
    symbols: true,
    excludeAmbiguous: false,
  });
  const [password, setPassword] = useState("");

  const classes = useMemo(() => {
    const list: string[] = [];
    if (options.upper) list.push(UPPER);
    if (options.lower) list.push(LOWER);
    if (options.digits) list.push(DIGITS);
    if (options.symbols) list.push(SYMBOLS);
    return list.map((item) =>
      options.excludeAmbiguous ? item.replace(AMBIGUOUS, "") : item,
    );
  }, [options]);

  const generate = useCallback(() => {
    if (classes.length === 0) {
      setPassword("");
      return;
    }
    const pool = classes.join("");
    const chars: string[] = [];
    const minLength = Math.max(length, classes.length);
    for (const group of classes) chars.push(group[randomInt(group.length)]);
    while (chars.length < minLength) chars.push(pool[randomInt(pool.length)]);
    for (let i = chars.length - 1; i > 0; i -= 1) {
      const j = randomInt(i + 1);
      [chars[i], chars[j]] = [chars[j], chars[i]];
    }
    setPassword(chars.slice(0, Math.max(length, classes.length)).join(""));
  }, [classes, length]);

  useEffect(() => {
    generate();
  }, [generate]);

  const entropy = useMemo(() => {
    const pool = classes.join("").length;
    return pool === 0 ? 0 : Math.round(length * Math.log2(pool));
  }, [classes, length]);

  const strength = useMemo(() => {
    if (entropy >= 128) return { label: "极强", variant: "success" as const, width: 100 };
    if (entropy >= 80) return { label: "强", variant: "success" as const, width: 78 };
    if (entropy >= 50) return { label: "中等", variant: "warning" as const, width: 52 };
    return { label: "偏弱", variant: "destructive" as const, width: 28 };
  }, [entropy]);

  async function copy() {
    await navigator.clipboard.writeText(password);
  }

  const toggles: { key: keyof typeof options; label: string; hint: string }[] = [
    { key: "upper", label: "大写字母", hint: "A-Z" },
    { key: "lower", label: "小写字母", hint: "a-z" },
    { key: "digits", label: "数字", hint: "0-9" },
    { key: "symbols", label: "符号", hint: "!@#$" },
  ];

  return (
    <div className="grid gap-4 lg:grid-cols-[1.1fr_0.9fr]">
      <Panel className="space-y-4">
        <div className="relative rounded-xl border bg-default/30 p-4">
          <p className="break-all pr-2 font-mono text-lg leading-relaxed tracking-wide sm:text-xl">
            {password || (
              <span className="text-sm text-muted-foreground">请至少选择一种字符类型</span>
            )}
          </p>
          <div className="mt-3 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Badge variant={strength.variant}>{strength.label}</Badge>
              <span className="text-[11px] text-muted-foreground">约 {entropy} bit 熵</span>
            </div>
            <div className="flex items-center gap-1">
              <Button size="sm" variant="ghost" onClick={copy} disabled={!password}>
                <Copy /> 复制
              </Button>
              <Button size="sm" variant="ghost" onClick={generate}>
                <RefreshCw /> 重新生成
              </Button>
            </div>
          </div>
          <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-default">
            <div
              className={cn(
                "h-full rounded-full transition-all",
                strength.variant === "destructive" && "bg-destructive",
                strength.variant === "warning" && "bg-amber-500",
                strength.variant === "success" && "bg-emerald-500",
              )}
              style={{ width: `${strength.width}%` }}
            />
          </div>
        </div>

        <Field label="密码长度" action={<span className="font-mono text-xs">{length}</span>}>
          <input
            type="range"
            min={4}
            max={64}
            value={length}
            onChange={(event) => setLength(Number(event.target.value))}
            className="w-full accent-primary"
          />
        </Field>
      </Panel>

      <Panel className="space-y-4">
        <div className="flex items-center gap-2 text-sm font-medium">
          <ShieldCheck className="size-4 text-primary" />
          字符集
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          {toggles.map((toggle) => (
            <div
              key={toggle.key}
              className="flex cursor-pointer items-center justify-between gap-2 rounded-lg border px-3 py-2"
            >
              <span>
                <span className="block text-sm">{toggle.label}</span>
                <span className="font-mono text-[11px] text-muted-foreground">
                  {toggle.hint}
                </span>
              </span>
              <Switch
                checked={options[toggle.key]}
                aria-label={toggle.label}
                onCheckedChange={(checked) =>
                  setOptions((current) => ({ ...current, [toggle.key]: checked }))
                }
              />
            </div>
          ))}
        </div>
        <div className="flex items-center justify-between rounded-lg border px-3 py-2">
          <span className="text-sm">
            排除易混淆字符
            <span className="ml-1 font-mono text-[11px] text-muted-foreground">0 O 1 l I</span>
          </span>
          <Switch
            checked={options.excludeAmbiguous}
            aria-label="排除易混淆字符"
            onCheckedChange={(checked) =>
              setOptions((current) => ({ ...current, excludeAmbiguous: checked }))
            }
          />
        </div>
        <p className="text-xs leading-relaxed text-muted-foreground">
          使用浏览器加密安全随机源 <code className="font-mono">crypto.getRandomValues</code>{" "}
          生成，并保证每种选中的字符至少出现一次。密码不会离开本页。
        </p>
      </Panel>
    </div>
  );
}
