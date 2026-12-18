"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Brand } from "@/components/shared/brand";
import { AccountActions, useAuthSession } from "@/features/auth";
import {
  getAdminArea,
  getAdminAreaMeta,
  getAdminSectionLabel,
} from "./navigation.model";

export function AdminTopbar() {
  const pathname = usePathname();
  const { user } = useAuthSession();
  const isSystemAdmin = Boolean(user?.roles?.includes("SYSTEM_ADMIN"));
  const isContentAdmin = Boolean(user?.roles?.includes("CONTENT_ADMIN"));
  const area = getAdminArea(pathname);
  const meta = getAdminAreaMeta(pathname, isSystemAdmin, isContentAdmin);
  const sectionLabel = getAdminSectionLabel(pathname);
  const showAreaCrumb =
    (area === "content" || area === "users") && pathname !== meta.homeHref;

  return (
    <header className="glass-card rounded-pill sticky top-2.5 z-[var(--z-sticky)] mx-4 mt-2.5 flex items-center justify-between gap-4 py-1.5 pr-2 pl-[18px] min-[900px]:mx-8 min-[900px]:mt-4 max-[479px]:[&:has(.workspace-switcher)_.brand-logo-word]:hidden">
      <div className="block min-[900px]:hidden">
        <Brand />
      </div>
      <div className="text-indigo-deep flex min-w-0 items-center gap-2 text-xs font-extrabold tracking-[0.1em]">
        <span aria-hidden="true">✳</span>
        {showAreaCrumb ? (
          <>
            <Link
              href={meta.homeHref}
              className="text-indigo-deep decoration-indigo/35 hover:text-indigo truncate underline underline-offset-4"
            >
              {meta.kicker}
            </Link>
            <span aria-hidden="true">/</span>
            <span className="truncate">{sectionLabel}</span>
          </>
        ) : (
          <span className="truncate">{sectionLabel}</span>
        )}
      </div>
      <AccountActions />
    </header>
  );
}
