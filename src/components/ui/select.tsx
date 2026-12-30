"use client";

import * as React from "react";
import {
  Label as HeroLabel,
  ListBox,
  Select as HeroSelect,
} from "@heroui/react";
import { cn } from "@/lib/utils";

export interface SelectOption {
  value: string;
  label: React.ReactNode;
  disabled?: boolean;
}

export interface SelectProps {
  label: React.ReactNode;
  options: readonly SelectOption[];
  value?: string | null;
  onValueChange?: (value: string | null) => void;
  placeholder?: string;
  disabled?: boolean;
  name?: string;
  className?: string;
}

export function Select({
  label,
  options,
  value,
  onValueChange,
  placeholder,
  disabled,
  name,
  className,
}: SelectProps) {
  return (
    <HeroSelect
      className={cn("w-full", className)}
      fullWidth
      selectedKey={value ?? null}
      onSelectionChange={(key) =>
        onValueChange?.(key == null ? null : String(key))
      }
      placeholder={placeholder}
      isDisabled={disabled}
      name={name}
    >
      <HeroLabel>{label}</HeroLabel>
      <HeroSelect.Trigger>
        <HeroSelect.Value />
        <HeroSelect.Indicator />
      </HeroSelect.Trigger>
      <HeroSelect.Popover>
        <ListBox>
          {options.map((option) => (
            <ListBox.Item
              key={option.value}
              id={option.value}
              textValue={typeof option.label === "string" ? option.label : option.value}
              isDisabled={option.disabled}
            >
              {option.label}
              <ListBox.ItemIndicator />
            </ListBox.Item>
          ))}
        </ListBox>
      </HeroSelect.Popover>
    </HeroSelect>
  );
}
