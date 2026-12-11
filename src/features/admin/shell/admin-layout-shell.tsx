"use client";

import Link from "next/link";
import type { ReactNode } from "react";
import { AdminContentTransition } from "./admin-content-transition";
import { AdminMobileNav } from "./admin-mobile-nav";
import { AdminSidebar } from "./admin-sidebar";
import { AdminTopbar } from "./admin-topbar";

/** Khung cổng quản trị: nền pastel, thanh bên kính (màn rộng), thanh đầu, điều hướng ngang (màn hẹp) và chân trang. */
export function AdminLayoutShell({ children }: { children: ReactNode }) {
  return (
    <div className="block min-h-screen app-pastel-bg text-ink min-[900px]:grid min-[900px]:grid-cols-[264px_minmax(0,1fr)]">
      <AdminSidebar />
      <div className="flex min-h-screen min-w-0 flex-col">
        <AdminTopbar />

        <AdminMobileNav />

        <main className="mx-auto w-[min(calc(100%-32px),1340px)] flex-1 pt-7 pb-14 min-[900px]:w-[min(calc(100%-64px),1340px)]">
          <AdminContentTransition>{children}</AdminContentTransition>
        </main>

        <footer className="flex flex-wrap items-center justify-between gap-x-5 gap-y-2 px-[clamp(16px,4vw,56px)] pt-5 pb-7 text-[13px] font-semibold text-text-muted">
          <span>© 2026 MasterEnglish · Cổng quản trị</span>
          <nav aria-label="Liên kết cuối trang quản trị" className="flex gap-1">
            <Link
              href="/"
              className="inline-flex min-h-11 items-center rounded-pill px-3 font-extrabold text-indigo-deep transition-colors hover:bg-lavender"
            >
              Trang chủ
            </Link>
          </nav>
        </footer>
      </div>
    </div>
  );
}
