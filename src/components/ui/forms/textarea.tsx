import type { Ref, TextareaHTMLAttributes } from "react";
import { cn } from "@/lib/cn";

export interface TextareaProps extends TextareaHTMLAttributes<HTMLTextAreaElement> {
  ref?: Ref<HTMLTextAreaElement>;
}

export function Textarea({ className, ref, ...props }: TextareaProps) {
  return (
    <textarea
      ref={ref}
      className={cn(
        "rounded-card-sm border-border-subtle text-ink min-h-[96px] w-full border-[1.5px] bg-white px-3.5 py-2.5",
        "placeholder:text-muted/80 text-base leading-relaxed font-semibold sm:text-sm",
        "focus:border-indigo focus:shadow-[0_0_0_4px_var(--indigo-wash)] focus:outline-2 focus:outline-transparent",
        "aria-[invalid=true]:border-danger aria-[invalid=true]:focus:shadow-[0_0_0_4px_var(--danger-soft)]",
        "disabled:cursor-not-allowed disabled:opacity-60",
        className
      )}
      {...props}
    />
  );
}
