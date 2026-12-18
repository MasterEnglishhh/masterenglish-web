"use client";

import * as DropdownMenuPrimitive from "@radix-ui/react-dropdown-menu";
import type { ComponentPropsWithoutRef, Ref } from "react";
import { cn } from "@/lib/cn";

export const DropdownMenu = DropdownMenuPrimitive.Root;
export const DropdownMenuTrigger = DropdownMenuPrimitive.Trigger;

export interface DropdownMenuContentProps extends ComponentPropsWithoutRef<
  typeof DropdownMenuPrimitive.Content
> {
  ref?: Ref<HTMLDivElement>;
}

export function DropdownMenuContent({
  className,
  align = "end",
  sideOffset = 10,
  ref,
  ...props
}: DropdownMenuContentProps) {
  return (
    <DropdownMenuPrimitive.Portal>
      <DropdownMenuPrimitive.Content
        ref={ref}
        align={align}
        sideOffset={sideOffset}
        className={cn(
          "rounded-card-lg text-ink z-[60] grid max-w-[min(280px,calc(100vw-32px))] min-w-[240px] gap-0.5 border border-[var(--glass-line)] bg-white p-2.5 shadow-[var(--glass-shadow)] outline-none",
          "motion-reduce:animate-none",
          className
        )}
        {...props}
      />
    </DropdownMenuPrimitive.Portal>
  );
}

export interface DropdownMenuItemProps extends ComponentPropsWithoutRef<
  typeof DropdownMenuPrimitive.Item
> {
  ref?: Ref<HTMLDivElement>;
}

export function DropdownMenuItem({
  className,
  ref,
  ...props
}: DropdownMenuItemProps) {
  return (
    <DropdownMenuPrimitive.Item
      ref={ref}
      className={cn(
        "text-ink flex min-h-11 w-full cursor-pointer items-center rounded-[14px] px-3 text-left text-sm font-bold no-underline transition-colors outline-none select-none",
        "hover:bg-lavender focus:bg-lavender",
        "data-[disabled]:pointer-events-none data-[disabled]:opacity-60",
        className
      )}
      {...props}
    />
  );
}

export function DropdownMenuSeparator({
  className,
  ...props
}: ComponentPropsWithoutRef<typeof DropdownMenuPrimitive.Separator>) {
  return (
    <DropdownMenuPrimitive.Separator
      className={cn("bg-line my-1.5 h-px", className)}
      {...props}
    />
  );
}
