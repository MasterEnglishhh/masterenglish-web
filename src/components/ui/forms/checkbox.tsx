"use client";

import * as CheckboxPrimitive from "@radix-ui/react-checkbox";
import { Check } from "lucide-react";
import type { ComponentPropsWithoutRef, Ref } from "react";
import { cn } from "@/lib/cn";

export interface CheckboxProps extends ComponentPropsWithoutRef<
  typeof CheckboxPrimitive.Root
> {
  ref?: Ref<HTMLButtonElement>;
}

export function Checkbox({ className, ref, ...props }: CheckboxProps) {
  return (
    <CheckboxPrimitive.Root
      ref={ref}
      className={cn(
        "peer border-border-subtle inline-flex h-5 w-5 shrink-0 cursor-pointer items-center justify-center rounded-md border bg-white transition-colors",
        "focus-visible:outline-indigo focus-visible:outline-2 focus-visible:outline-offset-2",
        "data-[state=checked]:border-indigo data-[state=checked]:bg-indigo data-[state=checked]:text-white",
        "disabled:cursor-not-allowed disabled:opacity-55",
        className
      )}
      {...props}
    >
      <CheckboxPrimitive.Indicator className="flex items-center justify-center text-current">
        <Check size={13} strokeWidth={3} aria-hidden="true" />
      </CheckboxPrimitive.Indicator>
    </CheckboxPrimitive.Root>
  );
}
