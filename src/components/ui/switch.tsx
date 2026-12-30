"use client";

import * as React from "react";
import { Switch as HeroSwitch } from "@heroui/react";

export interface SwitchProps {
  checked?: boolean;
  onCheckedChange?: (checked: boolean) => void;
  disabled?: boolean;
  className?: string;
  id?: string;
  size?: "sm" | "md" | "lg";
  "aria-label"?: string;
}

const Switch = React.forwardRef<HTMLDivElement, SwitchProps>(
  (
    {
      checked = false,
      onCheckedChange,
      disabled,
      className,
      id,
      size = "sm",
      "aria-label": ariaLabel,
    },
    ref,
  ) => (
    <HeroSwitch
      ref={ref}
      id={id}
      isSelected={checked}
      onChange={onCheckedChange}
      isDisabled={disabled}
      size={size}
      className={className}
      aria-label={ariaLabel}
    >
      <HeroSwitch.Content>
        <HeroSwitch.Control>
          <HeroSwitch.Thumb />
        </HeroSwitch.Control>
      </HeroSwitch.Content>
    </HeroSwitch>
  ),
);
Switch.displayName = "Switch";

export { Switch };
