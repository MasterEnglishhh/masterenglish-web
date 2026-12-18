import type { InputHTMLAttributes, Ref } from "react";
import { cn } from "@/lib/cn";

export interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  ref?: Ref<HTMLInputElement>;
}

export function Input({ className, ref, ...props }: InputProps) {
  return (
    <input
      ref={ref}
      className={cn(
        "rounded-card-sm border-border-subtle text-ink min-h-[46px] w-full border-[1.5px] bg-white px-3.5",
        "placeholder:text-muted/80 text-base font-semibold sm:text-sm",
        "focus:border-indigo focus:shadow-[0_0_0_4px_var(--indigo-wash)] focus:outline-2 focus:outline-transparent",
        "aria-[invalid=true]:border-danger aria-[invalid=true]:focus:shadow-[0_0_0_4px_var(--danger-soft)]",
        "disabled:cursor-not-allowed disabled:opacity-60",
        className
      )}
      {...props}
    />
  );
}
