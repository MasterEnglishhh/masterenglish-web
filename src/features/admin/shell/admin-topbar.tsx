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
    <header className="admin-topbar glass-card">
      <div className="admin-topbar-brand">
        <Brand />
      </div>
      <div className="admin-topbar-breadcrumb">
        <span aria-hidden="true">✳</span>
        {showAreaCrumb ? (
          <>
            <Link href={meta.homeHref} className="admin-breadcrumb-area">
              {meta.kicker}
            </Link>
            <span aria-hidden="true">/</span>
            <span>{sectionLabel}</span>
          </>
        ) : (
          <span>{sectionLabel}</span>
        )}
      </div>
      <AccountActions />
    </header>
  );
}
