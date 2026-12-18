import { cva, type VariantProps } from "class-variance-authority";
import type { HTMLAttributes, Ref } from "react";
import { cn } from "@/lib/cn";

export const cardVariants = cva(
  "border border-[var(--glass-line)] rounded-card-lg md:rounded-card-xl shadow-[var(--glass-shadow)] text-ink",
  {
    variants: {
      variant: {
        glass:
          "bg-[var(--glass-bg-solid)] md:bg-white/62 md:backdrop-blur-md md:backdrop-saturate-[1.2]",
        solid: "bg-[var(--glass-bg-solid)]",
        soft: "bg-paper/90 border-line shadow-sm",
      },
      padding: {
        none: "",
        sm: "p-4",
        md: "p-6",
        lg: "p-7 md:p-8",
      },
    },
    defaultVariants: {
      variant: "glass",
      padding: "md",
    },
  }
);

export interface CardProps
  extends HTMLAttributes<HTMLDivElement>, VariantProps<typeof cardVariants> {
  ref?: Ref<HTMLDivElement>;
}

export function Card({
  className,
  variant,
  padding,
  ref,
  ...props
}: CardProps) {
  return (
    <div
      ref={ref}
      className={cn(cardVariants({ variant, padding }), className)}
      {...props}
    />
  );
}

export function CardHeader({
  className,
  ...props
}: HTMLAttributes<HTMLDivElement>) {
  return <div className={cn("flex flex-col gap-1.5", className)} {...props} />;
}

export function CardTitle({
  className,
  ...props
}: HTMLAttributes<HTMLHeadingElement>) {
  return (
    <h2
      className={cn("text-ink m-0 text-xl leading-snug font-black", className)}
      {...props}
    />
  );
}

export function CardDescription({
  className,
  ...props
}: HTMLAttributes<HTMLParagraphElement>) {
  return (
    <p
      className={cn("text-text-muted m-0 text-sm font-semibold", className)}
      {...props}
    />
  );
}

export function CardContent({
  className,
  ...props
}: HTMLAttributes<HTMLDivElement>) {
  return <div className={cn("mt-4", className)} {...props} />;
}

export function CardFooter({
  className,
  ...props
}: HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={cn(
        "mt-5 flex flex-wrap items-center justify-end gap-2.5",
        className
      )}
      {...props}
    />
  );
}
