"use client";

import * as React from "react";
import {
  TextArea as HeroTextArea,
  type TextAreaProps as HeroTextAreaProps,
} from "@heroui/react";
import { cn } from "@/lib/utils";

export interface TextareaProps
  extends Omit<React.TextareaHTMLAttributes<HTMLTextAreaElement>, "size"> {
  fullWidth?: boolean;
  variant?: HeroTextAreaProps["variant"];
}

const Textarea = React.forwardRef<HTMLTextAreaElement, TextareaProps>(
  ({ className, fullWidth = true, ...props }, ref) => (
    <HeroTextArea
      ref={ref}
      fullWidth={fullWidth}
      className={cn("w-full", className)}
      {...props}
    />
  ),
);
Textarea.displayName = "Textarea";

export { Textarea };
