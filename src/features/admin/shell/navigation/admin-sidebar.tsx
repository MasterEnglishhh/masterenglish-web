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
  Mic,
  Sliders,
  Upload,
  Users,
} from "lucide-react";
import { Brand } from "@/components/shared/brand";
import { Mascot } from "@/components/shared/mascot";
import { buttonVariants } from "@/components/ui/button";
import { useAuthSession } from "@/features/auth";
import { useSlidingIndicator } from "@/hooks/use-sliding-indicator";
import { cn } from "@/lib/cn";
import {
  getAdminAreaMeta,
  getAdminAreaNavItems,
  getAdminAreaSwitch,
  isAdminRouteActive,
} from "./navigation.model";

const iconMap = {
  LayoutDashboard,
  Users,
  BookOpenCheck,
  Sliders,
  Bell,
  Upload,
  Image,
  Mic,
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

  const navItems = getAdminAreaNavItems(
    pathname,
    isSystemAdmin,
    isContentAdmin
  );
  const meta = getAdminAreaMeta(pathname, isSystemAdmin, isContentAdmin);
  const areaSwitch = getAdminAreaSwitch(
    pathname,
    isSystemAdmin,
    isContentAdmin
  );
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
      className="glass-card hidden min-[900px]:sticky min-[900px]:top-4 min-[900px]:z-10 min-[900px]:my-4 min-[900px]:ml-4 min-[900px]:flex min-[900px]:h-[calc(100vh-32px)] min-[900px]:flex-col min-[900px]:gap-3.5 min-[900px]:overflow-y-auto min-[900px]:px-3.5 min-[900px]:py-5"
      aria-label="Điều hướng quản trị"
    >
      <div className="grid gap-2 px-2">
        <Brand />
        <span className="rounded-pill bg-lime text-ink justify-self-start px-2.5 py-0.5 text-xs font-extrabold tracking-[0.1em]">
          {meta.badge}
        </span>
      </div>

      <span className="text-text-muted px-3.5 text-xs font-extrabold tracking-[0.12em]">
        {meta.kicker}
      </span>

      <nav ref={navRef} className="relative grid gap-1">
        <span
          ref={indicatorRef}
          className="slide-indicator rounded-pill bg-indigo shadow-[0_10px_22px_-10px_var(--indigo-glow)]"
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
              className={cn(
                "rounded-pill relative z-[1] flex min-h-[46px] items-center gap-3 px-4 text-sm font-extrabold transition-[background,color,transform] duration-200",
                isActive
                  ? "active bg-indigo text-white shadow-[0_10px_22px_-10px_var(--indigo-glow)] [[data-slide=on]_&]:bg-transparent [[data-slide=on]_&]:shadow-none"
                  : "text-ink hover:translate-x-[3px] hover:bg-[rgba(222,219,253,0.6)]"
              )}
              aria-current={isActive ? "page" : undefined}
            >
              <Icon size={18} strokeWidth={2} aria-hidden="true" />
              <span>{item.label}</span>
              {isActive && (
                <span
                  className="bg-lime ml-auto h-[7px] w-[7px] rounded-full"
                  aria-hidden="true"
                />
              )}
            </Link>
          );
        })}
      </nav>

      {areaSwitch && (
        <Link
          href={areaSwitch.href}
          className={buttonVariants({
            variant: "ghost",
            size: "sm",
            className: "justify-start",
          })}
        >
          <ArrowLeftRight size={15} aria-hidden="true" />
          <span>{areaSwitch.label}</span>
        </Link>
      )}

      <div className="mt-auto grid gap-2.5">
        <div className="grid gap-1 rounded-[22px] bg-[linear-gradient(160deg,rgba(222,219,253,0.85),rgba(199,242,220,0.75))] px-4 py-3.5">
          <Mascot expression="happy" idSuffix="-admin" className="w-[46px]" />
          <strong className="text-ink text-[13px] font-black">
            {meta.roleTitle}
          </strong>
          <p className="text-text-muted m-0 text-[13px] leading-normal font-semibold">
            {meta.roleDescription}
          </p>
        </div>
        <Link
          href={backHref}
          className="rounded-pill text-text-muted hover:bg-lavender hover:text-indigo-deep inline-flex min-h-11 items-center gap-1.5 px-3.5 text-sm font-extrabold transition-colors"
        >
          <ArrowLeft size={14} aria-hidden="true" /> {backLabel}
        </Link>
      </div>
    </aside>
  );
}
