"use client";

import * as React from "react";
import {
  Input as HeroInput,
  type InputProps as HeroInputProps,
} from "@heroui/react";
import { cn } from "@/lib/utils";

export interface InputProps
  extends Omit<React.InputHTMLAttributes<HTMLInputElement>, "size"> {
  fullWidth?: boolean;
  variant?: HeroInputProps["variant"];
}

const Input = React.forwardRef<HTMLInputElement, InputProps>(
  ({ className, fullWidth = true, ...props }, ref) => (
    <HeroInput
      ref={ref}
      fullWidth={fullWidth}
      className={cn("w-full", className)}
      {...props}
    />
  ),
);
Input.displayName = "Input";

export { Input };
