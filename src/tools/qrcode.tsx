"use client";

import { useEffect, useRef, useState } from "react";
import * as QRCode from "qrcode";
import { Download } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Field, Panel } from "@/components/field";
import { usePersistentState } from "@/lib/use-persistent-state";

type Level = "L" | "M" | "Q" | "H";

const preset = "https://github.com/";

export default function QrCodeTool() {
  const [text, setText] = usePersistentState("qrcode:text", preset);
  const [size, setSize] = useState(280);
  const [level, setLevel] = useState<Level>("M");
  const [dark, setDark] = useState("#111111");
  const [light, setLight] = useState("#ffffff");
  const [error, setError] = useState("");
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    if (!text) {
      const context = canvas.getContext("2d");
      context?.clearRect(0, 0, canvas.width, canvas.height);
      setError("");
      return;
    }
    let cancelled = false;
    QRCode.toCanvas(canvas, text, {
      width: size,
      margin: 2,
      errorCorrectionLevel: level,
      color: { dark, light },
    })
      .then(() => {
        if (!cancelled) setError("");
      })
      .catch((reason: unknown) => {
        if (!cancelled) {
          setError(reason instanceof Error ? reason.message : "内容过长，无法生成二维码");
        }
      });
    return () => {
      cancelled = true;
    };
  }, [text, size, level, dark, light]);

  function download() {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const link = document.createElement("a");
    link.download = "qrcode.png";
    link.href = canvas.toDataURL("image/png");
    link.click();
  }

  return (
    <div className="grid gap-4 lg:grid-cols-[1.1fr_0.9fr]">
      <Panel className="space-y-4">
        <Field label="内容" action={<span className="text-[11px] text-muted-foreground">{text.length} 字符</span>}>
          <Textarea
            value={text}
            onChange={(event) => setText(event.target.value)}
            className="h-40 resize-none"
            placeholder="输入链接或任意文本"
          />
        </Field>

        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="尺寸">
            <Select
              label={<span className="sr-only">尺寸</span>}
              value={String(size)}
              onValueChange={(value) => value && setSize(Number(value))}
              options={[
                { value: "200", label: "200 × 200" },
                { value: "280", label: "280 × 280" },
                { value: "360", label: "360 × 360" },
                { value: "480", label: "480 × 480" },
              ]}
            />
          </Field>
          <Field label="纠错级别">
            <Select
              label={<span className="sr-only">纠错级别</span>}
              value={level}
              onValueChange={(value) => value && setLevel(value as Level)}
              options={[
                { value: "L", label: "L · 7%" },
                { value: "M", label: "M · 15%" },
                { value: "Q", label: "Q · 25%" },
                { value: "H", label: "H · 30%" },
              ]}
            />
          </Field>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <Field label="前景色">
            <div className="flex items-center gap-2">
              <input
                type="color"
                value={dark}
                onChange={(event) => setDark(event.target.value)}
                className="h-9 w-10 cursor-pointer rounded border bg-transparent"
              />
              <Input
                value={dark}
                onChange={(event) => setDark(event.target.value)}
                className="h-9 font-mono text-xs"
              />
            </div>
          </Field>
          <Field label="背景色">
            <div className="flex items-center gap-2">
              <input
                type="color"
                value={light}
                onChange={(event) => setLight(event.target.value)}
                className="h-9 w-10 cursor-pointer rounded border bg-transparent"
              />
              <Input
                value={light}
                onChange={(event) => setLight(event.target.value)}
                className="h-9 font-mono text-xs"
              />
            </div>
          </Field>
        </div>
      </Panel>

      <Panel className="flex flex-col items-center justify-center gap-4">
        <div className="rounded-xl border bg-white p-3 shadow-sm">
          <canvas
            ref={canvasRef}
            className="max-w-full"
            aria-label="二维码预览"
          />
        </div>
        {error && <p className="text-center text-xs text-destructive">{error}</p>}
        <Button size="sm" variant="outline" onClick={download} disabled={Boolean(error) || !text}>
          <Download /> 下载 PNG
        </Button>
      </Panel>
    </div>
  );
}
