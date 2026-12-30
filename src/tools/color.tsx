"use client";

import { useMemo, useState } from "react";
import { Check, Palette } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { CopyButton } from "@/components/copy-button";
import { Field, Panel } from "@/components/field";
import { usePersistentState } from "@/lib/use-persistent-state";
import { cn } from "@/lib/utils";

interface Rgb {
  r: number;
  g: number;
  b: number;
}

function hexToRgb(hex: string): Rgb | null {
  let value = hex.trim().replace(/^#/, "");
  if (value.length === 3) {
    value = value
      .split("")
      .map((char) => char + char)
      .join("");
  }
  if (!/^[0-9a-fA-F]{6}$/.test(value)) return null;
  return {
    r: Number.parseInt(value.slice(0, 2), 16),
    g: Number.parseInt(value.slice(2, 4), 16),
    b: Number.parseInt(value.slice(4, 6), 16),
  };
}

function rgbToHex({ r, g, b }: Rgb) {
  return (
    "#" +
    [r, g, b]
      .map((value) => Math.round(value).toString(16).padStart(2, "0"))
      .join("")
  );
}

function rgbToHsl({ r, g, b }: Rgb) {
  const rn = r / 255;
  const gn = g / 255;
  const bn = b / 255;
  const max = Math.max(rn, gn, bn);
  const min = Math.min(rn, gn, bn);
  const delta = max - min;
  let h = 0;
  if (delta !== 0) {
    if (max === rn) h = ((gn - bn) / delta) % 6;
    else if (max === gn) h = (bn - rn) / delta + 2;
    else h = (rn - gn) / delta + 4;
    h *= 60;
    if (h < 0) h += 360;
  }
  const l = (max + min) / 2;
  const s = delta === 0 ? 0 : delta / (1 - Math.abs(2 * l - 1));
  return {
    h: Math.round(h),
    s: Math.round(s * 100),
    l: Math.round(l * 100),
  };
}

function hslToRgb(h: number, s: number, l: number): Rgb {
  const sn = s / 100;
  const ln = l / 100;
  const c = (1 - Math.abs(2 * ln - 1)) * sn;
  const x = c * (1 - Math.abs(((h / 60) % 2) - 1));
  const m = ln - c / 2;
  let rp = 0;
  let gp = 0;
  let bp = 0;
  if (h < 60) [rp, gp, bp] = [c, x, 0];
  else if (h < 120) [rp, gp, bp] = [x, c, 0];
  else if (h < 180) [rp, gp, bp] = [0, c, x];
  else if (h < 240) [rp, gp, bp] = [0, x, c];
  else if (h < 300) [rp, gp, bp] = [x, 0, c];
  else [rp, gp, bp] = [c, 0, x];
  return {
    r: Math.round((rp + m) * 255),
    g: Math.round((gp + m) * 255),
    b: Math.round((bp + m) * 255),
  };
}

function luminance({ r, g, b }: Rgb) {
  const channel = (value: number) => {
    const c = value / 255;
    return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * channel(r) + 0.7152 * channel(g) + 0.0722 * channel(b);
}

function contrast(a: Rgb, b: Rgb) {
  const la = luminance(a);
  const lb = luminance(b);
  const [light, dark] = la > lb ? [la, lb] : [lb, la];
  return (light + 0.05) / (dark + 0.05);
}

const PRESETS = [
  "#6d4aff",
  "#0ea5e9",
  "#10b981",
  "#f59e0b",
  "#ef4444",
  "#ec4899",
  "#111827",
  "#f8fafc",
];

export default function ColorTool() {
  const [hex, setHex] = usePersistentState("color:hex", "#6d4aff");
  const [hsl, setHsl] = useState<{ h: number; s: number; l: number } | null>(null);

  const rgb = useMemo(() => hexToRgb(hex), [hex]);
  const derivedHsl = useMemo(() => (rgb ? rgbToHsl(rgb) : null), [rgb]);
  const currentHsl = hsl ?? derivedHsl;

  const formats = useMemo(() => {
    if (!rgb) return null;
    const { h, s, l } = rgbToHsl(rgb);
    return {
      hex: rgbToHex(rgb).toUpperCase(),
      rgb: `rgb(${rgb.r}, ${rgb.g}, ${rgb.b})`,
      rgba: `rgba(${rgb.r}, ${rgb.g}, ${rgb.b}, 1)`,
      hsl: `hsl(${h}, ${s}%, ${l}%)`,
      hsb: (() => {
        const max = Math.max(rgb.r, rgb.g, rgb.b);
        const min = Math.min(rgb.r, rgb.g, rgb.b);
        const delta = max - min;
        const brightness = (max / 255) * 100;
        const saturation = max === 0 ? 0 : (delta / max) * 100;
        return `hsb(${h}, ${Math.round(saturation)}%, ${Math.round(brightness)}%)`;
      })(),
    };
  }, [rgb]);

  return (
    <div className="grid gap-4 lg:grid-cols-[0.9fr_1.1fr]">
      <Panel className="space-y-4">
        <div
          className="flex h-[30dvh] min-h-[200px] items-center justify-center rounded-xl border shadow-inner"
          style={{ backgroundColor: rgb ? formats?.hex : undefined }}
        >
          <span
            className="rounded-lg bg-black/20 px-3 py-1 font-mono text-sm text-white backdrop-blur"
            style={{ color: rgb && luminance(rgb) > 0.5 ? "#111" : "#fff" }}
          >
            {formats?.hex ?? "无效颜色"}
          </span>
        </div>

        <Field label="HEX">
          <div className="flex items-center gap-2">
            <input
              type="color"
              value={rgb ? formats?.hex : "#000000"}
              onChange={(event) => {
                setHex(event.target.value);
                setHsl(null);
              }}
              className="h-10 w-12 cursor-pointer rounded-lg border bg-transparent"
            />
            <Input
              value={hex}
              onChange={(event) => {
                setHex(event.target.value);
                setHsl(null);
              }}
              className="h-10 font-mono"
              placeholder="#6D4AFF"
            />
          </div>
        </Field>

        <div className="flex flex-wrap gap-2">
          {PRESETS.map((preset) => (
            <button
              key={preset}
              type="button"
              onClick={() => {
                setHex(preset);
                setHsl(null);
              }}
              className={cn(
                "flex size-8 items-center justify-center rounded-lg border transition-transform hover:scale-110",
                rgb && rgbToHex(rgb).toLowerCase() === preset && "ring-2 ring-ring",
              )}
              style={{ backgroundColor: preset }}
              aria-label={preset}
            >
              {rgb && rgbToHex(rgb).toLowerCase() === preset && (
                <Check
                  className="size-4"
                  style={{ color: luminance(hexToRgb(preset)!) > 0.5 ? "#111" : "#fff" }}
                />
              )}
            </button>
          ))}
        </div>

        {currentHsl && (
          <div className="space-y-3">
            <Field label="HSL">
              <div className="grid grid-cols-3 gap-2">
                {(
                  [
                    ["h", "色相", 360],
                    ["s", "饱和度", 100],
                    ["l", "亮度", 100],
                  ] as const
                ).map(([key, label, max]) => (
                  <label key={key} className="space-y-1">
                    <span className="text-[10.5px] text-muted-foreground">{label}</span>
                    <Input
                      type="number"
                      min={0}
                      max={max}
                      value={currentHsl[key]}
                      onChange={(event) => {
                        const next = {
                          ...currentHsl,
                          [key]: Number(event.target.value),
                        };
                        setHsl(next);
                        setHex(rgbToHex(hslToRgb(next.h, next.s, next.l)));
                      }}
                      className="h-8 font-mono text-xs"
                    />
                  </label>
                ))}
              </div>
            </Field>
          </div>
        )}

        {!rgb && <p className="text-xs text-destructive">请输入有效的 HEX 颜色，例如 #6D4AFF</p>}
      </Panel>

      <div className="space-y-4">
        <Panel className="space-y-2">
          <div className="flex items-center gap-2 text-sm font-medium">
            <Palette className="size-4 text-primary" /> 格式
          </div>
          {formats ? (
            Object.entries(formats).map(([label, value]) => (
              <div
                key={label}
                className="flex items-center justify-between gap-2 rounded-lg border bg-default/20 px-3 py-2"
              >
                <span className="w-12 shrink-0 text-[11px] uppercase text-muted-foreground">
                  {label}
                </span>
                <code className="min-w-0 flex-1 break-all font-mono text-[12.5px]">{value}</code>
                <CopyButton value={value} size="icon-sm" />
              </div>
            ))
          ) : (
            <p className="text-sm text-muted-foreground">无效颜色</p>
          )}
        </Panel>

        {rgb && (
          <Panel className="space-y-3">
            <div className="text-sm font-medium">WCAG 对比度</div>
            {[
              { name: "白色文字", fg: { r: 255, g: 255, b: 255 }, label: "#FFFFFF" },
              { name: "黑色文字", fg: { r: 0, g: 0, b: 0 }, label: "#000000" },
            ].map((item) => {
              const ratio = contrast(rgb, item.fg);
              const level = ratio >= 7 ? "AAA" : ratio >= 4.5 ? "AA" : ratio >= 3 ? "AA Large" : "不达标";
              const pass = ratio >= 4.5;
              return (
                <div
                  key={item.name}
                  className="flex items-center justify-between gap-3 rounded-lg border p-3"
                  style={{ backgroundColor: formats?.hex, color: item.label }}
                >
                  <span className="text-sm font-medium">{item.name}</span>
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-sm">{ratio.toFixed(2)}:1</span>
                    <span
                      className={cn(
                        "rounded-full px-2 py-0.5 text-[10px] font-semibold",
                        pass ? "bg-emerald-500/20" : "bg-rose-500/20",
                      )}
                    >
                      {level}
                    </span>
                  </div>
                </div>
              );
            })}
            <p className="text-[11px] text-muted-foreground">
              WCAG AA 要求正文对比度 ≥ 4.5:1，大号文字 ≥ 3:1；AAA 要求 ≥ 7:1。
            </p>
          </Panel>
        )}

        {rgb && (
          <Panel className="grid grid-cols-3 gap-2">
            {(["r", "g", "b"] as const).map((channel) => (
              <Field key={channel} label={channel.toUpperCase()}>
                <Input
                  type="number"
                  min={0}
                  max={255}
                  value={rgb[channel]}
                  onChange={(event) => {
                    const next = {
                      ...rgb,
                      [channel]: Math.max(0, Math.min(255, Number(event.target.value) || 0)),
                    };
                    setHex(rgbToHex(next));
                    setHsl(null);
                  }}
                  className="h-8 font-mono text-xs"
                />
              </Field>
            ))}
          </Panel>
        )}

        <div className="flex flex-wrap gap-1.5">
          <Badge variant="outline">HEX</Badge>
          <Badge variant="outline">RGB</Badge>
          <Badge variant="outline">HSL</Badge>
          <Badge variant="outline">WCAG</Badge>
        </div>
      </div>
    </div>
  );
}
