import { cn } from "@/lib/utils";
import { CopyButton } from "@/components/copy-button";

export function CodeBlock({
  value,
  label,
  className,
  empty = "结果会显示在这里",
  tone = "default",
}: {
  value: string;
  label?: string;
  className?: string;
  empty?: string;
  tone?: "default" | "success" | "error";
}) {
  return (
    <div
      className={cn(
        "group relative rounded-lg border bg-default/30",
        tone === "error" && "border-destructive/40 bg-destructive/5",
        tone === "success" && "border-emerald-500/30 bg-emerald-500/5",
        className,
      )}
    >
      <div className="absolute right-1.5 top-1.5 z-10 opacity-0 transition-opacity group-hover:opacity-100 focus-within:opacity-100">
        <CopyButton value={value} size="icon-sm" label={label ?? "复制结果"} />
      </div>
      <pre className="max-h-80 overflow-auto whitespace-pre-wrap break-words p-3 pr-10 font-mono text-[12.5px] leading-relaxed">
        {value ? (
          value
        ) : (
          <span className="text-muted-foreground/60">{empty}</span>
        )}
      </pre>
    </div>
  );
}
