"use client";

import * as React from "react";
import { Tabs as HeroTabs } from "@heroui/react";
import { cn } from "@/lib/utils";

export interface TabOption<T extends string = string> {
  value: T;
  label: React.ReactNode;
  icon?: React.ReactNode;
  "aria-label"?: string;
}

export interface TabsProps<T extends string = string> {
  options: readonly TabOption<T>[];
  value: T | null;
  onValueChange: (value: T) => void;
  "aria-label": string;
  orientation?: "horizontal" | "vertical";
  size?: "sm" | "md" | "lg";
  variant?: "primary" | "secondary";
  className?: string;
}

export function Tabs<T extends string = string>({
  options,
  value,
  onValueChange,
  "aria-label": ariaLabel,
  orientation = "horizontal",
  variant = "secondary",
  className,
}: TabsProps<T>) {
  return (
    <HeroTabs
      className={cn("w-fit shrink-0 whitespace-nowrap", className)}
      selectedKey={value ?? undefined}
      onSelectionChange={(key) => {
        if (key != null) onValueChange(String(key) as T);
      }}
      orientation={orientation}
      variant={variant}
    >
      <HeroTabs.ListContainer>
        <HeroTabs.List aria-label={ariaLabel}>
          {options.map((option) => (
            <HeroTabs.Tab
              key={option.value}
              id={option.value}
              aria-label={option["aria-label"]}
              className="whitespace-nowrap"
            >
              {option.icon}
              {option.label}
              <HeroTabs.Indicator />
            </HeroTabs.Tab>
          ))}
        </HeroTabs.List>
      </HeroTabs.ListContainer>
    </HeroTabs>
  );
}
