import * as React from "react";
import { Chip as HeroChip } from "@heroui/react";
import { cn } from "@/lib/utils";

type BadgeVariant =
  | "default"
  | "secondary"
  | "outline"
  | "success"
  | "warning"
  | "destructive";

export interface BadgeProps
  extends Omit<React.HTMLAttributes<HTMLSpanElement>, "color"> {
  variant?: BadgeVariant;
}

const looks: Record<
  BadgeVariant,
  {
    color: "accent" | "default" | "success" | "warning" | "danger";
    variant: "primary" | "secondary" | "tertiary" | "soft";
  }
> = {
  default: { color: "accent", variant: "soft" },
  secondary: { color: "default", variant: "secondary" },
  outline: { color: "default", variant: "tertiary" },
  success: { color: "success", variant: "soft" },
  warning: { color: "warning", variant: "soft" },
  destructive: { color: "danger", variant: "soft" },
};

export function Badge({
  className,
  variant = "default",
  children,
  ...props
}: BadgeProps) {
  return (
    <HeroChip
      size="sm"
      {...looks[variant]}
      className={cn("h-5 px-2 text-[11px]", className)}
      {...props}
    >
      <HeroChip.Label className="inline-flex items-center gap-1">
        {children}
      </HeroChip.Label>
    </HeroChip>
  );
}
