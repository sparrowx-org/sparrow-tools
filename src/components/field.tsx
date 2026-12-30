import type { ReactNode } from "react";
import { Card } from "@/components/ui/card";
import { cn } from "@/lib/utils";
import { Label } from "@/components/ui/label";

export function Field({
  label,
  hint,
  children,
  className,
  action,
  fill = false,
}: {
  label: string;
  hint?: ReactNode;
  children: ReactNode;
  className?: string;
  action?: ReactNode;
  /** 撑满父级剩余高度，children 需要自行加 h-full / min-h-0 */
  fill?: boolean;
}) {
  return (
    <div className={cn("space-y-2", fill && "flex min-h-0 flex-col [&>*]:min-h-0", className)}>
      {/* 标题行固定高度，保证同一行内多个面板的内容顶部对齐。 */}
      <div className="flex h-8 shrink-0 items-center justify-between gap-3">
        <Label className="text-xs">{label}</Label>
        <div className="flex h-8 items-center gap-1.5">
          {action ?? (hint ? <span className="text-[11px] text-muted-foreground/80">{hint}</span> : null)}
        </div>
      </div>
      {children}
    </div>
  );
}

export function Panel({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}) {
  const hasPadding = /(^|\s)!?p[xytrbl]?-/.test(className ?? "");
  return (
    <Card
      className={cn(
        "rounded-[22px]",
        !hasPadding && "p-3 sm:p-4",
        className,
      )}
    >
      {children}
    </Card>
  );
}

export function Toolbar({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("flex flex-wrap items-center gap-2", className)}>
      {children}
    </div>
  );
}
