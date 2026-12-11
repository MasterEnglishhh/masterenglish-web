"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useRef } from "react";
import { useAuthSession } from "@/features/auth";
import { useSlidingIndicator } from "@/hooks/use-sliding-indicator";
import { cn } from "@/lib/cn";
import {
  getAdminAreaNavItems,
  getAdminAreaSwitch,
  isAdminRouteActive,
} from "./navigation.model";

/** Điều hướng quản trị trên màn hẹp theo khu vực hiện tại, kèm lối chuyển khu vực khi đủ quyền. */
export function AdminMobileNav() {
  const pathname = usePathname();
  const { user } = useAuthSession();
  const isSystemAdmin = user?.roles.includes("SYSTEM_ADMIN") ?? false;
  const isContentAdmin = user?.roles.includes("CONTENT_ADMIN") ?? false;
  const navItems = getAdminAreaNavItems(pathname, isSystemAdmin, isContentAdmin);
  const areaSwitch = getAdminAreaSwitch(pathname, isSystemAdmin, isContentAdmin);
  const navRef = useRef<HTMLElement>(null);
  const indicatorRef = useRef<HTMLSpanElement>(null);
  useSlidingIndicator(navRef, indicatorRef, pathname, { scrollIntoView: true });

  return (
    <nav
      ref={navRef}
      className="relative flex gap-2 overflow-x-auto px-4 pt-3 pb-1 [scrollbar-width:none] min-[900px]:hidden"
      aria-label="Điều hướng quản trị"
    >
      <span
        ref={indicatorRef}
        className="slide-indicator rounded-pill bg-indigo shadow-[0_10px_22px_-10px_var(--indigo-glow)]"
        data-slot="slide-indicator"
        aria-hidden="true"
      />
      {navItems.map((item) => {
        const active = isAdminRouteActive(pathname, item.href);
        return (
          <Link
            key={item.href}
            href={item.href}
            className={cn(
              "relative z-[1] inline-flex min-h-11 flex-none items-center rounded-pill border px-[18px] text-sm font-extrabold whitespace-nowrap transition-colors duration-200",
              active
                ? "active border-transparent bg-indigo text-white [[data-slide=on]_&]:bg-transparent"
                : "border-[var(--glass-line)] bg-white/75 text-ink hover:bg-lavender/50",
            )}
            aria-current={active ? "page" : undefined}
          >
            {item.label}
          </Link>
        );
      })}
      {areaSwitch && (
        <Link
          href={areaSwitch.href}
          className="relative z-[1] inline-flex min-h-11 flex-none items-center rounded-pill border border-dashed border-[rgba(90,84,232,0.45)] bg-white/75 px-[18px] text-sm font-extrabold whitespace-nowrap text-indigo-deep hover:bg-lavender/45"
        >
          ⇄ {areaSwitch.shortLabel}
        </Link>
      )}
    </nav>
  );
}
