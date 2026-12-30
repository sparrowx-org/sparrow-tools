"use client";

import { useEffect, useState } from "react";
import { md5 } from "js-md5";
import { ArrowDownUp } from "lucide-react";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { CopyButton } from "@/components/copy-button";
import { Field, Panel } from "@/components/field";
import { usePersistentState } from "@/lib/use-persistent-state";

const ALGORITHMS = ["MD5", "SHA-1", "SHA-256", "SHA-512"] as const;
type Algorithm = (typeof ALGORITHMS)[number];

async function digest(algorithm: Algorithm, data: Uint8Array): Promise<string> {
  if (algorithm === "MD5") {
    return md5(data);
  }
  const buffer = await crypto.subtle.digest(algorithm, data.buffer as ArrayBuffer);
  return [...new Uint8Array(buffer)]
    .map((byte) => byte.toString(16).padStart(2, "0"))
    .join("");
}

export default function HashTool() {
  const [text, setText] = usePersistentState(
    "hash:text",
    "The quick brown fox jumps over the lazy dog",
  );
  const [uppercase, setUppercase] = useState(false);
  const [results, setResults] = useState<Record<Algorithm, string>>({
    MD5: "",
    "SHA-1": "",
    "SHA-256": "",
    "SHA-512": "",
  });
  const [error, setError] = useState("");

  useEffect(() => {
    let cancelled = false;
    async function run() {
      if (!text) {
        setResults({ MD5: "", "SHA-1": "", "SHA-256": "", "SHA-512": "" });
        setError("");
        return;
      }
      try {
        const data = new TextEncoder().encode(text);
        const entries = await Promise.all(
          ALGORITHMS.map(async (algorithm) => [algorithm, await digest(algorithm, data)] as const),
        );
        if (!cancelled) {
          setResults(Object.fromEntries(entries) as Record<Algorithm, string>);
          setError("");
        }
      } catch {
        if (!cancelled) {
          setError("当前环境不支持 Web Crypto 摘要计算，请使用 HTTPS 或 localhost 访问。");
        }
      }
    }
    run();
    return () => {
      cancelled = true;
    };
  }, [text]);

  const bytes = new TextEncoder().encode(text).length;

  return (
    <div className="space-y-4">
      <Panel className="space-y-4">
        <Field
          label="输入文本"
          action={
            <div className="flex items-center gap-3">
              <span className="text-[11px] text-muted-foreground">{bytes} 字节</span>
              <div className="flex items-center gap-1.5">
                <Switch
                  checked={uppercase}
                  onCheckedChange={setUppercase}
                  aria-label="大写"
                />
                <span className="text-xs text-muted-foreground">大写</span>
              </div>
            </div>
          }
        >
          <Textarea
            value={text}
            onChange={(event) => setText(event.target.value)}
            className="h-[32dvh] min-h-[180px] resize-none"
            placeholder="输入需要计算哈希的文本"
          />
        </Field>
        <div className="flex flex-wrap gap-2">
          <Button size="sm" variant="outline" onClick={() => setText("")}>
            清空
          </Button>
          <Button
            size="sm"
            variant="outline"
            onClick={() => navigator.clipboard.writeText(results["SHA-256"])}
            disabled={!results["SHA-256"]}
          >
            <ArrowDownUp /> 复制 SHA-256
          </Button>
        </div>
      </Panel>

      {error && <p className="text-sm text-destructive">{error}</p>}

      <div className="space-y-2">
        {ALGORITHMS.map((algorithm) => {
          const value = uppercase ? results[algorithm].toUpperCase() : results[algorithm];
          return (
            <Panel key={algorithm} className="space-y-2 p-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Badge variant="outline" className="font-mono">
                    {algorithm}
                  </Badge>
                  <span className="text-[11px] text-muted-foreground">
                    {algorithm === "MD5"
                      ? "128 bit"
                      : algorithm === "SHA-1"
                        ? "160 bit"
                        : algorithm === "SHA-256"
                          ? "256 bit"
                          : "512 bit"}
                  </span>
                </div>
                <CopyButton value={value} />
              </div>
              <pre className="overflow-auto whitespace-pre-wrap break-all rounded-md bg-default/40 px-3 py-2 font-mono text-[12.5px] leading-relaxed">
                {value || <span className="text-muted-foreground/60">—</span>}
              </pre>
            </Panel>
          );
        })}
      </div>

      <p className="text-xs text-muted-foreground">
        MD5 与 SHA-1 已不适用于安全场景，仅建议用于校验或兼容旧系统。所有计算都在本地完成。
      </p>
    </div>
  );
}
