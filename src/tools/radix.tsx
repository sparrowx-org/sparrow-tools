"use client";

import { useMemo, useState } from "react";
import { Binary, Copy } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { CopyButton } from "@/components/copy-button";
import { Field, Panel } from "@/components/field";

type Base = 2 | 8 | 10 | 16;

const BASES: { base: Base; label: string; hint: string; prefix: string }[] = [
  { base: 2, label: "二进制", hint: "0-1", prefix: "0b" },
  { base: 8, label: "八进制", hint: "0-7", prefix: "0o" },
  { base: 10, label: "十进制", hint: "0-9", prefix: "" },
  { base: 16, label: "十六进制", hint: "0-9 a-f", prefix: "0x" },
];

const DIGITS: Record<Base, RegExp> = {
  2: /^[01]+$/,
  8: /^[0-7]+$/,
  10: /^[0-9]+$/,
  16: /^[0-9a-f]+$/i,
};

function initialValues(value: bigint) {
  return {
    2: value.toString(2),
    8: value.toString(8),
    10: value.toString(10),
    16: value.toString(16).toUpperCase(),
  } as Record<Base, string>;
}

export default function RadixTool() {
  const [values, setValues] = useState<Record<Base, string>>(() =>
    initialValues(255n),
  );
  const [error, setError] = useState("");

  const decimal = useMemo(() => {
    try {
      const raw = values[10].replace(/[\s,_]/g, "");
      return raw ? BigInt(raw) : null;
    } catch {
      return null;
    }
  }, [values]);

  function update(base: Base, raw: string) {
    const cleaned = raw
      .trim()
      .replace(/^0[bBoOxX]/, "")
      .replace(/[\s,_]/g, "");
    const next = { ...values, [base]: raw };

    if (!cleaned) {
      setValues({ ...next, 2: "", 8: "", 10: "", 16: "" });
      setError("");
      return;
    }
    if (!DIGITS[base].test(base === 16 ? cleaned.toLowerCase() : cleaned)) {
      setValues(next);
      setError(`不是有效的${BASES.find((item) => item.base === base)?.label}数字`);
      return;
    }
    try {
      const value = BigInt(`${BASES.find((item) => item.base === base)?.prefix}${base === 16 ? cleaned.toLowerCase() : cleaned}`);
      setValues({ ...initialValues(value), [base]: raw });
      setError("");
    } catch {
      setValues(next);
      setError("数值超出可转换范围");
    }
  }

  const grouped = useMemo(() => {
    if (!decimal) return { binary: "", hex: "" };
    const binary = decimal.toString(2);
    return {
      binary: binary.replace(/(.{4})(?=.)/g, "$1 "),
      hex: decimal.toString(16).toUpperCase(),
    };
  }, [decimal]);

  return (
    <div className="space-y-4">
      <Panel className="space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2 text-sm font-medium">
            <Binary className="size-4 text-primary" /> 进制互转
          </div>
          <Button
            size="sm"
            variant="ghost"
            onClick={() => {
              setValues(initialValues(255n));
              setError("");
            }}
          >
            重置
          </Button>
        </div>

        <div className="space-y-3">
          {BASES.map((item) => (
            <Field
              key={item.base}
              label={`${item.label}（${item.hint}）`}
              action={
                <span className="flex items-center gap-2">
                  <span className="font-mono text-[10.5px] text-muted-foreground">
                    {item.prefix || "—"}
                  </span>
                  <CopyButton value={values[item.base]} size="icon-sm" />
                </span>
              }
            >
              <Input
                value={values[item.base]}
                onChange={(event) => update(item.base, event.target.value)}
                className="h-10 font-mono text-[13px]"
                placeholder={`输入${item.label}数值`}
                spellCheck={false}
              />
            </Field>
          ))}
        </div>

        {error && <p className="text-xs text-destructive">{error}</p>}

        {decimal !== null && (
          <div className="flex flex-wrap items-center gap-2 rounded-lg border bg-default/20 px-3 py-2 text-[11px] text-muted-foreground">
            <Badge variant="outline">{decimal.toString(2).length} bit</Badge>
            <span>二进制分组：</span>
            <code className="font-mono text-foreground">{grouped.binary || "0"}</code>
          </div>
        )}
      </Panel>

      <Panel className="space-y-3">
        <Field
          label="常用结果"
          action={
            <Button
              size="sm"
              variant="ghost"
              onClick={() =>
                navigator.clipboard.writeText(
                  `dec: ${values[10]}\nhex: 0x${values[16]}\nbin: 0b${values[2]}\noct: 0o${values[8]}`,
                )
              }
            >
              <Copy /> 全部复制
            </Button>
          }
        >
          <pre className="overflow-auto rounded-lg border bg-default/30 p-3 font-mono text-[12.5px] leading-relaxed">
            {`十进制  ${values[10] || "—"}
十六进制 0x${values[16] || "—"}
二进制   0b${values[2] || "—"}
八进制   0o${values[8] || "—"}`}
          </pre>
        </Field>
        <p className="text-[11px] text-muted-foreground">
          使用 BigInt 计算，支持超出 64 位的大整数。可带 0x / 0b / 0o 前缀输入，空格、下划线与逗号会被忽略。
        </p>
      </Panel>
    </div>
  );
}
