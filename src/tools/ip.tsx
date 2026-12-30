"use client";

import { useState } from "react";
import {
  AlertTriangle,
  Check,
  Copy,
  Globe,
  Loader2,
  Lock,
  Network,
  Radar,
  RefreshCw,
  ShieldQuestion,
  Wifi,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { CopyButton } from "@/components/copy-button";
import { Field, Panel } from "@/components/field";
import { cn } from "@/lib/utils";
import { usePersistentState } from "@/lib/use-persistent-state";

type Kind = "private" | "cgnat" | "link-local" | "loopback" | "public";

interface LocalAddress {
  ip: string;
  family: "IPv4" | "IPv6";
  kind: Kind;
  label: string;
  hotspot: boolean;
}

const HOTSPOT_RANGES = [
  "192.168.43.",
  "192.168.44.",
  "192.168.42.",
  "192.168.137.",
  "172.20.10.",
];

function classify(ip: string): LocalAddress {
  const family = ip.includes(":") ? "IPv6" : "IPv4";
  let kind: Kind = "public";
  let label = "公网地址";

  if (family === "IPv4") {
    if (/^127\./.test(ip)) {
      kind = "loopback";
      label = "回环地址";
    } else if (/^169\.254\./.test(ip)) {
      kind = "link-local";
      label = "链路本地";
    } else if (/^10\./.test(ip) || /^192\.168\./.test(ip) || /^172\.(1[6-9]|2\d|3[0-1])\./.test(ip)) {
      kind = "private";
      label = "私有地址";
    } else if (/^100\.(6[4-9]|[7-9]\d|1[01]\d|12[0-7])\./.test(ip)) {
      kind = "cgnat";
      label = "运营商 NAT";
    } else {
      label = "公网地址";
    }
  } else {
    if (ip === "::1") {
      kind = "loopback";
      label = "回环地址";
    } else if (/^fe[89ab][0-9a-f]:/i.test(ip)) {
      kind = "link-local";
      label = "链路本地";
    } else if (/^f[cd][0-9a-f]{2}:/i.test(ip)) {
      kind = "private";
      label = "IPv6 私有";
    } else {
      label = "公网地址";
    }
  }

  const hotspot =
    family === "IPv4" &&
    (HOTSPOT_RANGES.some((prefix) => ip.startsWith(prefix)) || ip.endsWith(".1"));

  return { ip, family, kind, label, hotspot };
}

function extractCandidateIp(candidate: string): string | null {
  const parts = candidate.split(" ");
  const ip = parts[4];
  const type = parts[7];
  if (!ip || type !== "host") return null;
  if (ip.endsWith(".local")) return null;
  return ip;
}

async function gatherLocalIps(): Promise<string[]> {
  const pc = new RTCPeerConnection({ iceServers: [] });
  const ips = new Set<string>();
  pc.onicecandidate = (event) => {
    if (!event.candidate) return;
    const ip = extractCandidateIp(event.candidate.candidate);
    if (ip) ips.add(ip);
  };
  pc.createDataChannel("probe");
  const offer = await pc.createOffer();
  await pc.setLocalDescription(offer);
  await new Promise((resolve) => setTimeout(resolve, 3000));
  pc.close();
  return [...ips];
}

function fetchWithTimeout(url: string, ms: number) {
  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), ms);
  return fetch(url, {
    signal: controller.signal,
    headers: { Accept: "application/json" },
  }).finally(() => window.clearTimeout(timer));
}

const PUBLIC_IP_ENDPOINTS: { url: string; pick: (data: unknown) => string }[] = [
  {
    url: "https://api64.ipify.org?format=json",
    pick: (data) => (data as { ip?: string }).ip ?? "",
  },
  { url: "https://api.ipify.org?format=json", pick: (data) => (data as { ip?: string }).ip ?? "" },
  { url: "https://ipinfo.io/json", pick: (data) => (data as { ip?: string }).ip ?? "" },
];

async function fetchPublicIp(): Promise<string> {
  let lastError = "";
  for (const endpoint of PUBLIC_IP_ENDPOINTS) {
    try {
      const response = await fetchWithTimeout(endpoint.url, 5000);
      if (!response.ok) {
        lastError = `HTTP ${response.status}`;
        continue;
      }
      const ip = endpoint.pick(await response.json());
      if (ip) return ip;
    } catch (error) {
      lastError = error instanceof Error ? error.message : String(error);
    }
  }
  throw new Error(lastError || "公网 IP 查询失败");
}

const KIND_VARIANT: Record<Kind, "default" | "success" | "warning" | "outline" | "secondary"> = {
  private: "default",
  cgnat: "warning",
  "link-local": "outline",
  loopback: "secondary",
  public: "success",
};

export default function IpTool() {
  const [withMedia, setWithMedia] = useState(false);
  const [port, setPort] = usePersistentState("ip:port", "10808");
  const [scanning, setScanning] = useState(false);
  const [addresses, setAddresses] = useState<LocalAddress[]>([]);
  const [publicIp, setPublicIp] = useState("");
  const [errors, setErrors] = useState<string[]>([]);
  const [scanned, setScanned] = useState(false);

  async function detect() {
    setScanning(true);
    setErrors([]);
    setAddresses([]);
    setPublicIp("");
    const issues: string[] = [];

    let stream: MediaStream | null = null;
    if (withMedia) {
      if (!navigator.mediaDevices?.getUserMedia) {
        issues.push("当前环境不支持媒体权限请求（需要 HTTPS 或 localhost）。");
      } else {
        try {
          stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        } catch {
          issues.push(
            "麦克风权限被拒绝，将退回到不带权限的检测（可能只能拿到 .local 掩码）。",
          );
        }
      }
    }

    const localPromise = (async () => {
      try {
        const ips = await gatherLocalIps();
        setAddresses(
          ips
            .map(classify)
            .filter((item) => item.kind !== "loopback")
            .sort((a, b) => {
              if (a.hotspot !== b.hotspot) return a.hotspot ? -1 : 1;
              if (a.family !== b.family) return a.family === "IPv4" ? -1 : 1;
              return a.ip.localeCompare(b.ip);
            }),
        );
      } catch (error) {
        issues.push(
          `WebRTC 检测失败：${error instanceof Error ? error.message : String(error)}`,
        );
      }
    })();

    const publicPromise = fetchPublicIp()
      .then((ip) => setPublicIp(ip))
      .catch((error) => issues.push(`公网 IP：${error.message}`));

    await Promise.all([localPromise, publicPromise]);
    stream?.getTracks().forEach((track) => track.stop());
    setErrors(issues);
    setScanning(false);
    setScanned(true);
  }

  const primary =
    addresses.find((item) => item.hotspot && item.family === "IPv4") ??
    addresses.find((item) => item.kind === "private" && item.family === "IPv4") ??
    addresses.find((item) => item.family === "IPv4");

  const primaryValue = primary ? (port ? `${primary.ip}:${port}` : primary.ip) : "";

  return (
    <div className="space-y-4">
      <Panel className="space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="space-y-1">
            <div className="flex items-center gap-2 text-sm font-medium">
              <Radar className="size-4 text-primary" />
              检测本机网络地址
            </div>
            <p className="max-w-2xl text-xs leading-relaxed text-muted-foreground">
              通过 WebRTC 读取浏览器能看到的本地地址。手机开热点时，本机地址通常就是其他设备要填写的热点 IP。
            </p>
          </div>
          <Button onClick={detect} disabled={scanning}>
            {scanning ? <Loader2 className="animate-spin" /> : <RefreshCw />}
            {scanning ? "检测中…" : "开始检测"}
          </Button>
        </div>

        <label className="flex cursor-pointer items-start gap-2 rounded-lg border border-border/60 bg-default/20 px-3 py-2.5">
          <input
            type="checkbox"
            checked={withMedia}
            onChange={(event) => setWithMedia(event.target.checked)}
            className="mt-0.5 size-4 accent-primary"
          />
          <span className="space-y-0.5">
            <span className="block text-xs font-medium">请求麦克风权限（推荐，能提高成功率）</span>
            <span className="block text-[11px] leading-relaxed text-muted-foreground">
              现代浏览器默认把局域网 IP 隐藏成 <code className="font-mono">xxxx.local</code>，授权媒体权限后会返回真实地址。
              权限只用于绕过这一层掩码，不会录音、不会上传，检测结束立即释放。
            </span>
          </span>
        </label>

        <div className="flex flex-wrap items-end gap-3">
          <Field label="端口（可选）" className="w-36">
            <Input
              value={port}
              onChange={(event) => setPort(event.target.value.replace(/[^\d]/g, ""))}
              placeholder="10808"
              className="h-9 font-mono"
            />
          </Field>
          <p className="pb-2 text-[11px] text-muted-foreground">
            v2ray / Clash 的 SOCKS5 默认端口一般是 10808，局域网共享时填「IP:端口」。
          </p>
        </div>
      </Panel>

      {errors.length > 0 && (
        <div className="space-y-1 rounded-lg border border-amber-500/30 bg-amber-500/5 p-3 text-xs text-amber-700 dark:text-amber-400">
          {errors.map((error) => (
            <p key={error} className="flex items-start gap-1.5">
              <AlertTriangle className="mt-0.5 size-3.5 shrink-0" />
              {error}
            </p>
          ))}
        </div>
      )}

      <div className="grid gap-4 lg:grid-cols-[1fr_1fr]">
        <Panel className="space-y-3">
          <div className="flex items-center gap-2 text-sm font-medium">
            <Wifi className="size-4 text-primary" />
            局域网 IP
            {primary?.hotspot && <Badge variant="success">可能是热点 IP</Badge>}
          </div>

          {addresses.length === 0 ? (
            <div className="space-y-3">
              <div className="rounded-lg border border-dashed px-4 py-8 text-center text-xs text-muted-foreground">
                {scanning
                  ? "正在收集网络候选地址…"
                  : scanned
                    ? "未获取到局域网 IP：浏览器可能已隐藏，勾选上方权限后重试。"
                    : "点击「开始检测」后显示本机地址"}
              </div>
              {scanned && (
                <div className="space-y-2 rounded-lg border border-border/60 bg-default/20 p-3">
                  <p className="text-[11px] text-muted-foreground">
                    常见热点网关（兜底，可直接复制）
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {[
                      { label: "Android", ip: "192.168.43.1" },
                      { label: "iPhone", ip: "172.20.10.1" },
                      { label: "Windows", ip: "192.168.137.1" },
                    ].map((item) => (
                      <button
                        key={item.ip}
                        type="button"
                        onClick={() => navigator.clipboard.writeText(item.ip)}
                        className="inline-flex items-center gap-1.5 rounded-md border border-border/70 bg-background px-2 py-1 text-[11px] text-muted-foreground transition-colors hover:border-primary/40 hover:text-foreground"
                      >
                        <span>{item.label}</span>
                        <code className="font-mono text-foreground">{item.ip}</code>
                        <Copy className="size-3" />
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          ) : (
            <div className="space-y-2">
              {addresses.map((address) => (
                <div
                  key={address.ip}
                  className={cn(
                    "flex items-center justify-between gap-3 rounded-lg border px-3 py-2",
                    address.hotspot
                      ? "border-emerald-500/40 bg-emerald-500/5"
                      : "border-border/60 bg-default/20",
                  )}
                >
                  <div className="min-w-0">
                    <code className="block break-all font-mono text-[13px]">{address.ip}</code>
                    <div className="mt-1 flex flex-wrap items-center gap-1.5">
                      <Badge variant={KIND_VARIANT[address.kind]}>{address.label}</Badge>
                      <span className="text-[10.5px] text-muted-foreground">{address.family}</span>
                      {address.hotspot && (
                        <Badge variant="success" className="gap-1">
                          <Check className="size-3" /> 热点候选
                        </Badge>
                      )}
                    </div>
                  </div>
                  <CopyButton value={address.ip} size="icon-sm" />
                </div>
              ))}
            </div>
          )}

          {primary && (
            <Field
              label="可直接使用"
              action={
                <CopyButton value={primaryValue} label="复制 IP:端口" size="xs" />
              }
            >
              <div className="flex h-10 items-center rounded-lg border bg-default/30 px-3 font-mono text-[13px]">
                {primaryValue}
              </div>
            </Field>
          )}
        </Panel>

        <Panel className="space-y-3">
          <div className="flex items-center gap-2 text-sm font-medium">
            <Globe className="size-4 text-primary" />
            公网 IP
          </div>
          {publicIp ? (
            <div className="flex items-center justify-between gap-3 rounded-lg border border-border/60 bg-default/20 px-3 py-3">
              <code className="break-all font-mono text-[13px]">{publicIp}</code>
              <CopyButton value={publicIp} size="icon-sm" />
            </div>
          ) : (
            <div className="rounded-lg border border-dashed px-4 py-10 text-center text-xs text-muted-foreground">
              {scanning
                ? "正在查询公网 IP…"
                : scanned
                  ? "未获取到公网 IP（可能被网络或拦截插件阻止）"
                  : "点击「开始检测」后显示公网出口 IP"}
            </div>
          )}
          <p className="text-[11px] leading-relaxed text-muted-foreground">
            公网 IP 通过调用第三方接口（ipify / ipinfo）获取，只发起一次查询请求，不携带本地数据。
          </p>

          <div className="rounded-lg border border-border/60 bg-default/20 p-3 text-[11px] leading-relaxed text-muted-foreground">
            <p className="mb-1 flex items-center gap-1 font-medium text-foreground">
              <ShieldQuestion className="size-3.5" />
              为什么有时拿不到？
            </p>
            <ul className="list-disc space-y-0.5 pl-4">
              <li>浏览器隐私策略会隐藏局域网 IP，尤其是未授权媒体权限时。</li>
              <li>iOS Safari 可能只返回 `.local` 或 IPv6，失败时可用常见网关兜底。</li>
              <li>常见热点网关：Android <code className="font-mono">192.168.43.1</code>，iPhone <code className="font-mono">172.20.10.1</code>。</li>
            </ul>
          </div>
        </Panel>
      </div>

      <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-[11px] text-muted-foreground">
        <span className="inline-flex items-center gap-1">
          <Lock className="size-3" /> 本地检测，不上传任何地址
        </span>
        <span className="inline-flex items-center gap-1">
          <Network className="size-3" /> 仅包含浏览器暴露的 host ICE 候选
        </span>
        <span className="inline-flex items-center gap-1">
          <Copy className="size-3" /> 支持一键复制 IP:端口
        </span>
      </div>
    </div>
  );
}
