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
        "w-full min-h-[96px] px-3.5 py-2.5 rounded-card-sm border-[1.5px] border-border-subtle bg-white text-ink",
        "font-semibold text-base sm:text-sm leading-relaxed placeholder:text-muted/80",
        "focus:border-indigo focus:outline-2 focus:outline-transparent focus:shadow-[0_0_0_4px_var(--indigo-wash)]",
        "aria-[invalid=true]:border-danger aria-[invalid=true]:focus:shadow-[0_0_0_4px_var(--danger-soft)]",
        "disabled:cursor-not-allowed disabled:opacity-60",
        className
      )}
      {...props}
    />
  );
}
