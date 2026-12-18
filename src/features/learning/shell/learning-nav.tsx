"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useRef } from "react";
import { useSlidingIndicator } from "@/hooks/use-sliding-indicator";
import { cn } from "@/lib/cn";
import { learningNavigation } from "./navigation";

/** Thanh điều hướng khu học. Khối nền mục đang chọn trượt (dọc ở thanh bên, ngang ở thanh cuộn của điện thoại). */
export function LearningNav({
  layout = "sidebar",
}: {
  layout?: "sidebar" | "mobile";
}) {
  const pathname = usePathname();
  const navRef = useRef<HTMLElement>(null);
  const indicatorRef = useRef<HTMLSpanElement>(null);
  useSlidingIndicator(navRef, indicatorRef, pathname, { scrollIntoView: true });

  return (
    <nav
      ref={navRef}
      className={cn(
        "group/nav relative",
        layout === "mobile"
          ? "flex w-max gap-2"
          : "grid gap-1 group-data-[sidebar=collapsed]/shell:justify-items-center"
      )}
      aria-label="Điều hướng học tập"
    >
      <span
        ref={indicatorRef}
        className="slide-indicator rounded-pill bg-indigo shadow-[0_10px_22px_-10px_var(--indigo-glow)]"
        data-slot="slide-indicator"
        aria-hidden="true"
      />
      {learningNavigation.map((item) => {
        const active = pathname === item.href;
        return (
          <Link
            key={item.href}
            href={item.href}
            className={cn(
              "rounded-pill relative z-[1] inline-flex min-h-11 items-center gap-2.5 font-bold no-underline transition-colors",
              layout === "mobile"
                ? "border border-[var(--glass-line)] bg-[var(--glass-bg-strong)] px-4 pl-2 text-sm whitespace-nowrap"
                : "px-3 text-sm group-data-[sidebar=collapsed]/shell:size-11 group-data-[sidebar=collapsed]/shell:justify-center group-data-[sidebar=collapsed]/shell:px-0",
              active
                ? "active bg-indigo border-transparent text-white shadow-[0_10px_22px_-10px_var(--indigo-glow)] group-data-[slide=on]/nav:border-transparent group-data-[slide=on]/nav:bg-transparent group-data-[slide=on]/nav:text-white group-data-[slide=on]/nav:shadow-none"
                : "text-ink hover:bg-white/75"
            )}
            aria-current={active ? "page" : undefined}
            title={item.label}
          >
            <span
              className="grid size-7 shrink-0 place-items-center text-sm"
              aria-hidden="true"
            >
              {item.icon}
            </span>
            <span
              className={cn(
                layout === "sidebar" &&
                  "group-data-[sidebar=collapsed]/shell:hidden"
              )}
            >
              {item.label}
            </span>
          </Link>
        );
      })}
    </nav>
  );
}
