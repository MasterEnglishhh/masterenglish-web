import { cva, type VariantProps } from "class-variance-authority";
import type { ButtonHTMLAttributes, Ref } from "react";
import { cn } from "@/lib/cn";

export const buttonVariants = cva(
  [
    "inline-flex items-center justify-center rounded-pill border font-extrabold leading-none whitespace-nowrap",
    "cursor-pointer select-none no-underline",
    "transition-[transform,background-color,box-shadow,border-color,opacity] duration-200 ease-[var(--spring)]",
    "hover:-translate-y-0.5 active:translate-y-0 active:scale-[0.98]",
    "disabled:pointer-events-none disabled:opacity-55 disabled:transform-none",
    "[&_svg]:shrink-0 [&_svg]:transition-transform [&_svg]:duration-200 hover:[&_svg]:translate-x-1",
    "motion-reduce:transition-none motion-reduce:hover:translate-y-0 motion-reduce:hover:[&_svg]:translate-x-0",
  ],
  {
    variants: {
      variant: {
        primary:
          "border-transparent bg-indigo text-white shadow-[0_12px_26px_-10px_rgba(90,84,232,0.75)] hover:bg-indigo-hover",
        secondary:
          "border-border-subtle bg-white text-ink hover:border-indigo/40 hover:bg-white",
        lime:
          "border-transparent bg-lime text-ink shadow-[0_10px_22px_-12px_rgba(120,150,30,0.7)] hover:brightness-95",
        ghost:
          "border-border-subtle bg-[var(--glass-bg)] text-ink hover:border-indigo/40 hover:bg-white",
        outline:
          "border-border-subtle bg-transparent text-ink hover:border-indigo/40 hover:bg-white/75",
        danger:
          "border-[rgba(192,57,43,0.25)] bg-danger-soft text-danger hover:bg-[#ffd2cc]",
        link:
          "border-transparent bg-transparent text-indigo underline-offset-4 hover:underline hover:translate-y-0 hover:[&_svg]:translate-x-0.5",
      },
      size: {
        sm: "min-h-9 [@media(pointer:coarse)]:min-h-11 px-4 text-[13px] gap-1.5",
        md: "min-h-11 px-[22px] text-sm gap-2",
        lg: "min-h-[52px] max-[600px]:min-h-[54px] px-[26px] text-[15px] gap-3 max-[600px]:gap-[17px]",
        icon: "min-h-11 min-w-11 p-0 hover:[&_svg]:translate-x-0",
      },
    },
    defaultVariants: {
      variant: "primary",
      size: "md",
    },
  }
);

export interface ButtonProps
  extends ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {
  ref?: Ref<HTMLButtonElement>;
}

export function Button({
  className,
  variant,
  size,
  type = "button",
  ref,
  ...props
}: ButtonProps) {
  return (
    <button
      ref={ref}
      type={type}
      className={cn(buttonVariants({ variant, size }), className)}
      {...props}
    />
  );
}
