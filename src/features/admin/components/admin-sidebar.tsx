"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useRef } from "react";
import {
  ArrowLeft,
  ArrowLeftRight,
  Bell,
  BookOpenCheck,
  Image,
  LayoutDashboard,
  Sliders,
  Upload,
  Users,
} from "lucide-react";
import { Brand } from "@/components/shared/brand";
import { Mascot } from "@/components/shared/mascot";
import { useAuthSession } from "@/features/auth";
import { useSlidingIndicator } from "@/hooks/use-sliding-indicator";
import {
  getAdminAreaMeta,
  getAdminAreaNavItems,
  getAdminAreaSwitch,
  isAdminRouteActive,
} from "../data/navigation";

const iconMap = {
  LayoutDashboard,
  Users,
  BookOpenCheck,
  Sliders,
  Bell,
  Upload,
  Image,
};

/** Thanh bên cổng quản trị: điều hướng và nhãn theo khu vực (Quản trị nội dung vs Quản trị người dùng). */
export function AdminSidebar() {
  const pathname = usePathname();
  const { user } = useAuthSession();
  const isSystemAdmin = Boolean(user?.roles?.includes("SYSTEM_ADMIN"));
  const isContentAdmin = Boolean(user?.roles?.includes("CONTENT_ADMIN"));
  const navRef = useRef<HTMLElement>(null);
  const indicatorRef = useRef<HTMLSpanElement>(null);
  useSlidingIndicator(navRef, indicatorRef, pathname);

  const navItems = getAdminAreaNavItems(pathname, isSystemAdmin, isContentAdmin);
  const meta = getAdminAreaMeta(pathname, isSystemAdmin, isContentAdmin);
  const areaSwitch = getAdminAreaSwitch(pathname, isSystemAdmin, isContentAdmin);
  const onAccount = isAdminRouteActive(pathname, "/admin/account");
  const backHref = onAccount
    ? meta.homeHref
    : user?.roles?.includes("LEARNER")
      ? "/learn"
      : "/";
  const backLabel = onAccount
    ? `Về ${meta.label}`
    : user?.roles?.includes("LEARNER")
      ? "Không gian học tập"
      : "Trang chủ";

  return (
    <aside
      className="admin-sidebar glass-card"
      aria-label="Điều hướng quản trị"
    >
      <div className="admin-sidebar-brand">
        <Brand />
        <span className="admin-brand-badge">{meta.badge}</span>
      </div>

      <span className="admin-sidebar-caption">{meta.kicker}</span>

      <nav ref={navRef} className="admin-nav">
        <span
          ref={indicatorRef}
          className="slide-indicator"
          data-slot="slide-indicator"
          aria-hidden="true"
        />
        {navItems.map((item) => {
          const Icon =
            iconMap[item.iconName as keyof typeof iconMap] || LayoutDashboard;
          const isActive = isAdminRouteActive(pathname, item.href);
          return (
            <Link
              key={item.href}
              href={item.href}
              className={`admin-nav-item ${isActive ? "active" : ""}`}
              aria-current={isActive ? "page" : undefined}
            >
              <Icon size={18} strokeWidth={2} aria-hidden="true" />
              <span>{item.label}</span>
              {isActive && (
                <span className="admin-nav-dot" aria-hidden="true" />
              )}
            </Link>
          );
        })}
      </nav>

      {areaSwitch && (
        <Link href={areaSwitch.href} className="btn-ghost btn-sm admin-area-switch">
          <ArrowLeftRight size={15} aria-hidden="true" />
          <span>{areaSwitch.label}</span>
        </Link>
      )}

      <div className="admin-sidebar-bottom">
        <div className="admin-role-card">
          <Mascot
            expression="happy"
            idSuffix="-admin"
            className="side-mascot"
          />
          <strong>{meta.roleTitle}</strong>
          <p>{meta.roleDescription}</p>
        </div>
        <Link href={backHref} className="admin-back-link">
          <ArrowLeft size={14} aria-hidden="true" /> {backLabel}
        </Link>
      </div>
    </aside>
  );
}
