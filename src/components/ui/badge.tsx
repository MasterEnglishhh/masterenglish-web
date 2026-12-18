import { cva, type VariantProps } from "class-variance-authority";
import type { HTMLAttributes } from "react";
import { cn } from "@/lib/cn";

export const badgeVariants = cva(
  "inline-flex items-center gap-1 rounded-pill border font-extrabold leading-none whitespace-nowrap",
  {
    variants: {
      variant: {
        neutral: "border-border-subtle bg-white/80 text-ink",
        indigo: "border-lavender-line bg-lavender-wash text-indigo-deep",
        success: "border-mint bg-mint/70 text-success-ink",
        warning: "border-amber-300/70 bg-warning-soft text-warning-ink",
        danger: "border-[rgba(192,57,43,0.25)] bg-danger-soft text-danger-ink",
        lime: "border-transparent bg-lime text-ink",
      },
      size: {
        sm: "px-2.5 py-1 text-[11px] tracking-[0.04em]",
        md: "px-3 py-1.5 text-xs tracking-[0.04em]",
      },
    },
    defaultVariants: {
      variant: "neutral",
      size: "sm",
    },
  }
);

export interface BadgeProps
  extends HTMLAttributes<HTMLSpanElement>, VariantProps<typeof badgeVariants> {}

export function Badge({ className, variant, size, ...props }: BadgeProps) {
  return (
    <span
      className={cn(badgeVariants({ variant, size }), className)}
      {...props}
    />
  );
}
