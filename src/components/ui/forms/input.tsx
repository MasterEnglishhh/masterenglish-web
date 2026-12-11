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
        "w-full min-h-[46px] px-3.5 rounded-card-sm border-[1.5px] border-border-subtle bg-white text-ink",
        "font-semibold text-base sm:text-sm placeholder:text-muted/80",
        "focus:border-indigo focus:outline-2 focus:outline-transparent focus:shadow-[0_0_0_4px_var(--indigo-wash)]",
        "aria-[invalid=true]:border-danger aria-[invalid=true]:focus:shadow-[0_0_0_4px_var(--danger-soft)]",
        "disabled:cursor-not-allowed disabled:opacity-60",
        className
      )}
      {...props}
    />
  );
}
