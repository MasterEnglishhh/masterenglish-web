"use client";

import * as SwitchPrimitive from "@radix-ui/react-switch";
import type { ComponentPropsWithoutRef, ReactNode, Ref } from "react";
import { cn } from "@/lib/cn";

export interface SwitchProps
  extends ComponentPropsWithoutRef<typeof SwitchPrimitive.Root> {
  ref?: Ref<HTMLButtonElement>;
  thumbContent?: ReactNode;
}

export function Switch({
  className,
  thumbContent,
  ref,
  ...props
}: SwitchProps) {
  return (
    <SwitchPrimitive.Root
      ref={ref}
      className={cn(
        "group relative inline-flex h-11 w-14 flex-none cursor-pointer items-center justify-center border-0 bg-transparent p-0",
        "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo",
        "disabled:cursor-wait disabled:opacity-65",
        className
      )}
      {...props}
    >
      <span
        className={cn(
          "relative block h-[30px] w-[54px] rounded-pill bg-[#cfd2dc] transition-colors duration-250 motion-reduce:transition-none",
          "group-data-[state=checked]:bg-indigo"
        )}
      >
        <SwitchPrimitive.Thumb
          className={cn(
            "absolute left-[3px] top-[3px] grid h-6 w-6 place-items-center rounded-full bg-white text-[#8d90a0]",
            "shadow-[0_2px_6px_rgba(32,34,59,0.25)] transition-transform duration-200 ease-[var(--spring)] motion-reduce:transition-none",
            "group-data-[state=checked]:translate-x-6 group-data-[state=checked]:text-indigo"
          )}
        >
          {thumbContent}
        </SwitchPrimitive.Thumb>
      </span>
    </SwitchPrimitive.Root>
  );
}
