"use client";

import { useMemo } from "react";
import { AlertTriangle, Clock, ShieldAlert } from "lucide-react";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { CopyButton } from "@/components/copy-button";
import { Field, Panel } from "@/components/field";
import { usePersistentState } from "@/lib/use-persistent-state";

function base64UrlEncode(value: string): string {
  const bytes = new TextEncoder().encode(value);
  let binary = "";
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

const SAMPLE = [
  base64UrlEncode(JSON.stringify({ alg: "HS256", typ: "JWT" })),
  base64UrlEncode(
    JSON.stringify({
      sub: "1234567890",
      name: "Sparrow",
      role: "admin",
      iat: 1516239022,
      exp: 4102444800,
    }),
  ),
  "local-demo-signature",
].join(".");

function base64UrlDecode(value: string): string {
  const normalized = value.replace(/-/g, "+").replace(/_/g, "/");
  const padded = normalized.padEnd(Math.ceil(normalized.length / 4) * 4, "=");
  const binary = atob(padded);
  const bytes = Uint8Array.from(binary, (char) => char.charCodeAt(0));
  return new TextDecoder().decode(bytes);
}

interface Decoded {
  header: unknown;
  payload: unknown;
  signature: string;
  error: string;
}

const CLAIM_LABELS: Record<string, string> = {
  iss: "签发者",
  sub: "主题",
  aud: "受众",
  exp: "过期时间",
  nbf: "生效时间",
  iat: "签发时间",
  jti: "JWT ID",
};

const TIME_CLAIMS = ["exp", "nbf", "iat"] as const;

export default function JwtTool() {
  const [token, setToken] = usePersistentState("jwt:token", SAMPLE);

  const decoded = useMemo<Decoded>(() => {
    const empty: Decoded = { header: null, payload: null, signature: "", error: "" };
    const value = token.trim();
    if (!value) return empty;
    const parts = value.split(".");
    if (parts.length < 2) {
      return { ...empty, error: "JWT 至少应包含 Header 和 Payload 两段" };
    }
    try {
      const header = JSON.parse(base64UrlDecode(parts[0]));
      const payload = JSON.parse(base64UrlDecode(parts[1]));
      return { header, payload, signature: parts[2] ?? "", error: "" };
    } catch (error) {
      return {
        ...empty,
        error: error instanceof Error ? error.message : "无法解码 JWT",
      };
    }
  }, [token]);

  const payloadObject =
    decoded.payload && typeof decoded.payload === "object"
      ? (decoded.payload as Record<string, unknown>)
      : null;

  const now = Math.floor(Date.now() / 1000);
  const exp = typeof payloadObject?.exp === "number" ? payloadObject.exp : null;
  const expired = exp !== null && exp < now;
  const notBefore =
    typeof payloadObject?.nbf === "number" ? payloadObject.nbf : null;
  const notYetValid = notBefore !== null && notBefore > now;

  return (
    <div className="space-y-4">
      <Field
        label="JWT Token"
        action={
          <div className="flex items-center gap-1">
            <Button size="sm" variant="ghost" onClick={() => setToken(SAMPLE)}>
              载入示例
            </Button>
            <Button size="sm" variant="ghost" onClick={() => setToken("")}>
              清空
            </Button>
          </div>
        }
      >
        <Textarea
          value={token}
          onChange={(event) => setToken(event.target.value)}
          className="h-[24dvh] min-h-[150px] resize-none break-all"
          placeholder="粘贴 JWT Token"
        />
      </Field>

      <div className="flex items-start gap-2 rounded-lg border border-amber-500/30 bg-amber-500/5 p-3 text-xs text-amber-700 dark:text-amber-400">
        <ShieldAlert className="mt-0.5 size-4 shrink-0" />
        <p>
          这里只做本地 Base64 解码，<strong>不会验证签名</strong>，也不能证明 Token
          可信。请勿在不可信环境粘贴生产密钥。
        </p>
      </div>

      {decoded.error ? (
        <div className="flex items-start gap-2 rounded-lg border border-destructive/40 bg-destructive/5 p-4 text-sm text-destructive">
          <AlertTriangle className="mt-0.5 size-4 shrink-0" />
          <span>{decoded.error}</span>
        </div>
      ) : (
        <>
          {payloadObject && (
            <Panel className="space-y-3">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-sm font-medium">声明检查</span>
                {exp !== null && (
                  <Badge variant={expired ? "destructive" : "success"}>
                    <Clock className="size-3" />
                    {expired ? "已过期" : "未过期"}
                  </Badge>
                )}
                {notYetValid && (
                  <Badge variant="warning">尚未生效</Badge>
                )}
              </div>
              <div className="grid gap-2 sm:grid-cols-2">
                {Object.entries(payloadObject).map(([key, value]) => {
                  const isTime = TIME_CLAIMS.includes(
                    key as (typeof TIME_CLAIMS)[number],
                  );
                  const date =
                    isTime && typeof value === "number"
                      ? new Date(value * 1000).toLocaleString("zh-CN")
                      : null;
                  return (
                    <div
                      key={key}
                      className="flex items-start justify-between gap-3 rounded-lg border bg-default/20 px-3 py-2"
                    >
                      <div className="min-w-0">
                        <div className="font-mono text-[11px] text-muted-foreground">
                          {key}
                          {CLAIM_LABELS[key] ? ` · ${CLAIM_LABELS[key]}` : ""}
                        </div>
                        <div className="mt-0.5 break-all font-mono text-[12px]">
                          {typeof value === "string" ? value : JSON.stringify(value)}
                        </div>
                      </div>
                      {date && (
                        <span className="shrink-0 text-right text-[10.5px] text-muted-foreground">
                          {date}
                        </span>
                      )}
                    </div>
                  );
                })}
              </div>
            </Panel>
          )}

          <div className="grid gap-4 lg:grid-cols-2">
            <Field
              label="Header"
              action={
                <CopyButton value={JSON.stringify(decoded.header, null, 2)} size="xs" />
              }
            >
              <pre className="h-[34dvh] min-h-[240px] overflow-auto rounded-lg border bg-default/30 p-3 font-mono text-[12.5px] leading-relaxed">
                {JSON.stringify(decoded.header, null, 2)}
              </pre>
            </Field>
            <Field
              label="Payload"
              action={
                <CopyButton value={JSON.stringify(decoded.payload, null, 2)} size="xs" />
              }
            >
              <pre className="h-[34dvh] min-h-[240px] overflow-auto rounded-lg border bg-default/30 p-3 font-mono text-[12.5px] leading-relaxed">
                {JSON.stringify(decoded.payload, null, 2)}
              </pre>
            </Field>
          </div>

          {decoded.signature && (
            <Field
              label="Signature（未验证）"
              action={<CopyButton value={decoded.signature} size="xs" />}
            >
              <pre className="overflow-auto rounded-lg border bg-default/20 p-3 font-mono text-[12px] break-all">
                {decoded.signature}
              </pre>
            </Field>
          )}
        </>
      )}
    </div>
  );
}
