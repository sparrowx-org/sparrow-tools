"use client";

import * as React from "react";
import {
  Button as HeroButton,
  buttonVariants,
  type ButtonProps as HeroButtonProps,
} from "@heroui/react/button";
import { cn } from "@/lib/utils";

type ButtonVariant =
  | "default"
  | "secondary"
  | "outline"
  | "ghost"
  | "destructive"
  | "link";

type ButtonSize = "default" | "sm" | "xs" | "lg" | "icon" | "icon-sm";

export interface ButtonProps
  extends Omit<React.ButtonHTMLAttributes<HTMLButtonElement>, "color" | "onClick"> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  asChild?: boolean;
  onClick?: () => void;
}

const variants: Record<ButtonVariant, HeroButtonProps["variant"]> = {
  default: "primary",
  secondary: "secondary",
  outline: "outline",
  ghost: "ghost",
  destructive: "danger",
  link: "ghost",
};

const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  (
    {
      className,
      variant = "default",
      size = "default",
      asChild = false,
      disabled,
      onClick,
      children,
      ...props
    },
    ref,
  ) => {
    const iconOnly = size === "icon" || size === "icon-sm";
    const heroSize = size === "lg" ? "lg" : size === "xs" || size === "sm" || iconOnly ? "sm" : "md";
    const heroVariant = variants[variant];
    const extra =
      size === "xs"
        ? "h-6 px-2 text-[11px]"
        : size === "icon"
          ? "size-9"
          : size === "icon-sm"
            ? "size-8"
            : variant === "link"
              ? "h-auto px-0 underline underline-offset-4"
              : undefined;
    const merged = cn(extra, className);

    if (asChild && React.isValidElement(children)) {
      const child = children as React.ReactElement<{ className?: string }>;
      return React.cloneElement(child, {
        ...props,
        className: cn(
          buttonVariants({
            variant: heroVariant,
            size: heroSize,
            isIconOnly: iconOnly,
          }),
          merged,
          child.props.className,
        ),
        ...(onClick ? { onClick } : {}),
      });
    }

    return (
      <HeroButton
        ref={ref}
        variant={heroVariant}
        size={heroSize}
        isIconOnly={iconOnly}
        isDisabled={disabled}
        onPress={onClick}
        className={merged}
        {...(props as Omit<
          HeroButtonProps,
          "variant" | "size" | "isIconOnly" | "isDisabled" | "onPress" | "className" | "children"
        >)}
      >
        {children}
      </HeroButton>
    );
  },
);
Button.displayName = "Button";

export { Button, buttonVariants };
