"use client";

import { usePathname } from "next/navigation";
import { Brand } from "@/components/brand";
import { AccountActions } from "@/features/auth";
import { getAdminSectionLabel } from "../data/navigation";

export function AdminTopbar() {
  const pathname = usePathname();
  return (
    <header className="admin-topbar glass-card">
      <div className="admin-topbar-brand">
        <Brand />
      </div>
      <div className="admin-topbar-breadcrumb">
        <span aria-hidden="true">✳</span>
        <span>{getAdminSectionLabel(pathname)}</span>
      </div>
      <AccountActions />
    </header>
  );
}
