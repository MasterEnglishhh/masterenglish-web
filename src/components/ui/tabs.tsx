"use client";

import * as TabsPrimitive from "@radix-ui/react-tabs";
import type { ComponentPropsWithoutRef, Ref } from "react";
import { cn } from "@/lib/cn";

export const Tabs = TabsPrimitive.Root;

export function TabsList({
  className,
  ref,
  ...props
}: ComponentPropsWithoutRef<typeof TabsPrimitive.List> & {
  ref?: Ref<HTMLDivElement>;
}) {
  return (
    <TabsPrimitive.List
      ref={ref}
      className={cn(
        "inline-flex flex-wrap items-center gap-1.5 self-start rounded-card-md border border-lavender-line bg-lavender-wash p-1.5",
        className
      )}
      {...props}
    />
  );
}

export function TabsTrigger({
  className,
  ref,
  ...props
}: ComponentPropsWithoutRef<typeof TabsPrimitive.Trigger> & {
  ref?: Ref<HTMLButtonElement>;
}) {
  return (
    <TabsPrimitive.Trigger
      ref={ref}
      className={cn(
        "min-h-11 rounded-card-sm border-0 bg-transparent px-5 py-2 text-sm font-extrabold text-ink cursor-pointer",
        "transition-[background-color,color,box-shadow] duration-200",
        "hover:bg-white/60 focus-visible:outline-2 focus-visible:outline-indigo",
        "data-[state=active]:bg-indigo data-[state=active]:text-white data-[state=active]:shadow-[0_8px_18px_-10px_rgba(90,84,232,0.75)]",
        "disabled:pointer-events-none disabled:opacity-50",
        className
      )}
      {...props}
    />
  );
}

export function TabsContent({
  className,
  ref,
  ...props
}: ComponentPropsWithoutRef<typeof TabsPrimitive.Content> & {
  ref?: Ref<HTMLDivElement>;
}) {
  return (
    <TabsPrimitive.Content
      ref={ref}
      className={cn("grid gap-5 focus-visible:outline-none", className)}
      {...props}
    />
  );
}
