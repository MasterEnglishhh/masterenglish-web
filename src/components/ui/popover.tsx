"use client";

import * as PopoverPrimitive from "@radix-ui/react-popover";
import type { ComponentPropsWithoutRef, Ref } from "react";
import { cn } from "@/lib/cn";

export const Popover = PopoverPrimitive.Root;
export const PopoverTrigger = PopoverPrimitive.Trigger;
export const PopoverAnchor = PopoverPrimitive.Anchor;

export interface PopoverContentProps
  extends ComponentPropsWithoutRef<typeof PopoverPrimitive.Content> {
  ref?: Ref<HTMLDivElement>;
}

export function PopoverContent({
  className,
  align = "start",
  sideOffset = 6,
  ref,
  ...props
}: PopoverContentProps) {
  return (
    <PopoverPrimitive.Portal>
      <PopoverPrimitive.Content
        ref={ref}
        align={align}
        sideOffset={sideOffset}
        className={cn(
          "z-50 w-72 rounded-card-md border border-[var(--glass-line)] bg-white p-4 text-ink shadow-xl outline-none",
          className
        )}
        {...props}
      />
    </PopoverPrimitive.Portal>
  );
}
