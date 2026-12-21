import * as React from "react";
import { Slot } from "@radix-ui/react-slot";

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: "default" | "primary" | "outline" | "secondary" | "ghost" | "destructive" | "link";
  size?: "small" | "sm" | "default" | "md" | "lg" | "large" | "icon";
  asChild?: boolean;
}

const VARIANT_CLASSES: Record<NonNullable<ButtonProps["variant"]>, string> = {
  default: "bg-primary text-primary-foreground hover:bg-primary/90",
  primary: "bg-primary text-primary-foreground hover:bg-primary/90",
  outline: "border border-input bg-background text-foreground hover:bg-accent hover:text-accent-foreground",
  secondary: "bg-secondary text-secondary-foreground hover:bg-secondary/80",
  ghost: "hover:bg-accent hover:text-accent-foreground",
  destructive: "bg-destructive text-destructive-foreground hover:bg-destructive/90",
  link: "text-primary underline-offset-4 hover:underline",
};

const SIZE_CLASSES: Record<NonNullable<ButtonProps["size"]>, string> = {
  small: "h-8 rounded-md px-3 text-xs",
  sm: "h-8 rounded-md px-3 text-xs",
  default: "h-9 px-4 py-2 text-sm",
  md: "h-9 px-4 py-2 text-sm",
  lg: "h-10 rounded-md px-6 text-sm",
  large: "h-10 rounded-md px-6 text-sm",
  icon: "h-9 w-9",
};

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className = "", variant = "default", size = "default", asChild = false, ...props }, ref) => {
    const Comp = asChild ? Slot : "button";
    const classes = [
      "inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-md font-medium transition-colors",
      "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2",
      "disabled:pointer-events-none disabled:opacity-50",
      VARIANT_CLASSES[variant] ?? VARIANT_CLASSES.default,
      SIZE_CLASSES[size] ?? SIZE_CLASSES.default,
      className,
    ]
      .filter(Boolean)
      .join(" ");

    return <Comp ref={ref} className={classes} {...props} />;
  },
);
Button.displayName = "Button";
