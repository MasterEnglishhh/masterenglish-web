"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useRef } from "react";
import { useSlidingIndicator } from "@/hooks/use-sliding-indicator";
import { useAuthSession } from "@/features/auth";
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
    <nav ref={navRef} className="admin-mobile-nav" aria-label="Điều hướng quản trị">
      <span ref={indicatorRef} className="slide-indicator" data-slot="slide-indicator" aria-hidden="true" />
      {navItems.map((item) => {
        const active = isAdminRouteActive(pathname, item.href);
        return (
          <Link
            key={item.href}
            href={item.href}
            className={active ? "active" : ""}
            aria-current={active ? "page" : undefined}
          >
            {item.label}
          </Link>
        );
      })}
      {areaSwitch && (
        <Link href={areaSwitch.href} className="admin-mobile-switch">
          ⇄ {areaSwitch.shortLabel}
        </Link>
      )}
    </nav>
  );
}
