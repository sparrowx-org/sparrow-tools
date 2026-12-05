import type { ReactNode } from "react";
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
      <div className="flex min-h-5 shrink-0 items-center justify-between gap-3">
        <Label className="text-xs">{label}</Label>
        {action ?? (hint ? <span className="text-[11px] text-muted-foreground/80">{hint}</span> : null)}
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
  return (
    <div
      className={cn(
        "rounded-lg border border-border/80 bg-card p-3 sm:p-4",
        className,
      )}
    >
      {children}
    </div>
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
