"use client";

import { useEffect, useMemo, useState } from "react";
import { CalendarClock, Clock3, RotateCw } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { CopyButton } from "@/components/copy-button";
import { Field, Panel } from "@/components/field";
import { usePersistentState } from "@/lib/use-persistent-state";

function relative(date: Date, now: number) {
  const diff = date.getTime() - now;
  const abs = Math.abs(diff);
  const units: [Intl.RelativeTimeFormatUnit, number][] = [
    ["year", 365 * 24 * 3600 * 1000],
    ["month", 30 * 24 * 3600 * 1000],
    ["day", 24 * 3600 * 1000],
    ["hour", 3600 * 1000],
    ["minute", 60 * 1000],
    ["second", 1000],
  ];
  const formatter = new Intl.RelativeTimeFormat("zh-CN", { numeric: "auto" });
  for (const [unit, ms] of units) {
    if (abs >= ms || unit === "second") {
      return formatter.format(Math.round(diff / ms), unit);
    }
  }
  return "现在";
}

function formatParts(date: Date) {
  const local = date.toLocaleString("zh-CN", { hour12: false });
  const utc = date.toISOString().replace("T", " ").replace(/\.\d{3}Z$/, " UTC");
  return { local, utc, iso: date.toISOString() };
}

export default function TimestampTool() {
  const [now, setNow] = useState(Date.now());
  const [tsInput, setTsInput] = usePersistentState(
    "timestamp:input",
    String(Math.floor(Date.now() / 1000)),
  );
  const [unit, setUnit] = useState<"auto" | "s" | "ms">("auto");
  const [dateInput, setDateInput] = useState(() => {
    const date = new Date();
    const offset = date.getTimezoneOffset() * 60000;
    return new Date(date.getTime() - offset).toISOString().slice(0, 19);
  });

  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, []);

  const parsed = useMemo(() => {
    const raw = tsInput.trim();
    if (!raw) return null;
    if (!/^-?\d+(\.\d+)?$/.test(raw)) {
      return { error: "请输入纯数字时间戳" } as const;
    }
    const numeric = Number(raw);
    const isMs = unit === "ms" || (unit === "auto" && Math.abs(numeric) >= 1e11);
    const ms = isMs ? numeric : numeric * 1000;
    const date = new Date(ms);
    if (Number.isNaN(date.getTime())) return { error: "时间戳超出可表示范围" } as const;
    return { date, isMs } as const;
  }, [tsInput, unit]);

  const currentSeconds = Math.floor(now / 1000);

  const dateResult = useMemo(() => {
    if (!dateInput) return null;
    const date = new Date(dateInput);
    if (Number.isNaN(date.getTime())) return null;
    return date;
  }, [dateInput]);

  return (
    <div className="space-y-4">
      <Panel className="space-y-3">
        <div className="flex items-center gap-2 text-sm font-medium">
          <Clock3 className="size-4 text-primary" /> 当前时间
        </div>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <TimestampCard label="Unix 秒" value={String(currentSeconds)} />
          <TimestampCard label="Unix 毫秒" value={String(now)} />
          <TimestampCard
            label="本地时间"
            value={new Date(now).toLocaleString("zh-CN", { hour12: false })}
            copyable={false}
          />
          <TimestampCard
            label="UTC"
            value={new Date(now).toISOString().slice(0, 19).replace("T", " ")}
            copyable={false}
          />
        </div>
      </Panel>

      <div className="grid gap-4 lg:grid-cols-2">
        <Panel className="space-y-4">
          <div className="flex items-center gap-2 text-sm font-medium">
            <RotateCw className="size-4 text-primary" /> 时间戳 → 日期
          </div>
          <Field
            label="时间戳"
            action={
              <div className="flex rounded-md border p-0.5 text-[11px]">
                {(
                  [
                    ["auto", "自动"],
                    ["s", "秒"],
                    ["ms", "毫秒"],
                  ] as const
                ).map(([value, label]) => (
                  <button
                    key={value}
                    type="button"
                    onClick={() => setUnit(value)}
                    className={
                      unit === value
                        ? "rounded bg-primary px-1.5 py-0.5 text-primary-foreground"
                        : "px-1.5 py-0.5 text-muted-foreground"
                    }
                  >
                    {label}
                  </button>
                ))}
              </div>
            }
          >
            <Input
              value={tsInput}
              onChange={(event) => setTsInput(event.target.value)}
              className="font-mono"
              placeholder="例如 1700000000"
            />
          </Field>

          <div className="flex flex-wrap gap-2">
            <Button size="sm" variant="outline" onClick={() => setTsInput(String(currentSeconds))}>
              填入当前秒
            </Button>
            <Button size="sm" variant="outline" onClick={() => setTsInput(String(now))}>
              填入当前毫秒
            </Button>
          </div>

          {parsed && "error" in parsed ? (
            <p className="text-sm text-destructive">{parsed.error}</p>
          ) : parsed ? (
            <div className="space-y-2">
              {(() => {
                const fmt = formatParts(parsed.date);
                return (
                  <>
                    <ResultRow label="本地时间" value={fmt.local} />
                    <ResultRow label="UTC" value={fmt.utc} />
                    <ResultRow label="ISO 8601" value={fmt.iso} />
                    <div className="flex items-center gap-2 pt-1">
                      <Badge variant="outline">
                        {parsed.isMs ? "按毫秒解析" : "按秒解析"}
                      </Badge>
                      <span className="text-[11px] text-muted-foreground">
                        {relative(parsed.date, now)}
                      </span>
                    </div>
                  </>
                );
              })()}
            </div>
          ) : (
            <p className="text-xs text-muted-foreground">输入时间戳后会显示转换结果</p>
          )}
        </Panel>

        <Panel className="space-y-4">
          <div className="flex items-center gap-2 text-sm font-medium">
            <CalendarClock className="size-4 text-primary" /> 日期 → 时间戳
          </div>
          <Field label="本地日期时间">
            <Input
              type="datetime-local"
              step={1}
              value={dateInput}
              onChange={(event) => setDateInput(event.target.value)}
            />
          </Field>
          <Button
            size="sm"
            variant="outline"
            onClick={() => {
              const date = new Date();
              const offset = date.getTimezoneOffset() * 60000;
              setDateInput(new Date(date.getTime() - offset).toISOString().slice(0, 19));
            }}
          >
            使用当前时间
          </Button>

          {dateResult ? (
            <div className="space-y-2">
              <ResultRow label="Unix 秒" value={String(Math.floor(dateResult.getTime() / 1000))} />
              <ResultRow label="Unix 毫秒" value={String(dateResult.getTime())} />
              <ResultRow
                label="UTC"
                value={dateResult.toISOString().replace("T", " ").replace(/\.\d{3}Z$/, " UTC")}
              />
              <span className="text-[11px] text-muted-foreground">
                {relative(dateResult, now)}
              </span>
            </div>
          ) : (
            <p className="text-xs text-muted-foreground">选择日期后会显示时间戳</p>
          )}
        </Panel>
      </div>
    </div>
  );
}

function TimestampCard({
  label,
  value,
  copyable = true,
}: {
  label: string;
  value: string;
  copyable?: boolean;
}) {
  return (
    <div className="rounded-lg border bg-default/20 p-3">
      <div className="flex items-center justify-between">
        <span className="text-[11px] text-muted-foreground">{label}</span>
        {copyable && <CopyButton value={value} size="icon-sm" />}
      </div>
      <p className="mt-1 break-all font-mono text-[13px]">{value}</p>
    </div>
  );
}

function ResultRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center justify-between gap-3 rounded-lg border bg-default/20 px-3 py-2">
      <span className="shrink-0 text-[11px] text-muted-foreground">{label}</span>
      <span className="min-w-0 break-all text-right font-mono text-[12.5px]">{value}</span>
      <CopyButton value={value} size="icon-sm" />
    </div>
  );
}
