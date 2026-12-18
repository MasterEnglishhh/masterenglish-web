"use client";

import Link from "next/link";
import type { ReactNode } from "react";
import { AdminContentTransition } from "./admin-content-transition";
import { AdminMobileNav } from "./navigation/admin-mobile-nav";
import { AdminSidebar } from "./navigation/admin-sidebar";
import { AdminTopbar } from "./navigation/admin-topbar";

/** Khung cổng quản trị: nền pastel, thanh bên kính (màn rộng), thanh đầu, điều hướng ngang (màn hẹp) và chân trang. */
export function AdminLayoutShell({ children }: { children: ReactNode }) {
  return (
    <div className="app-pastel-bg text-ink block min-h-screen min-[900px]:grid min-[900px]:grid-cols-[264px_minmax(0,1fr)]">
      <AdminSidebar />
      <div className="flex min-h-screen min-w-0 flex-col">
        <AdminTopbar />

        <AdminMobileNav />

        <main className="mx-auto w-[min(calc(100%-32px),1340px)] flex-1 pt-7 pb-14 min-[900px]:w-[min(calc(100%-64px),1340px)]">
          <AdminContentTransition>{children}</AdminContentTransition>
        </main>

        <footer className="text-text-muted flex flex-wrap items-center justify-between gap-x-5 gap-y-2 px-[clamp(16px,4vw,56px)] pt-5 pb-7 text-[13px] font-semibold">
          <span>© 2026 MasterEnglish · Cổng quản trị</span>
          <nav aria-label="Liên kết cuối trang quản trị" className="flex gap-1">
            <Link
              href="/"
              className="rounded-pill text-indigo-deep hover:bg-lavender inline-flex min-h-11 items-center px-3 font-extrabold transition-colors"
            >
              Trang chủ
            </Link>
          </nav>
        </footer>
      </div>
    </div>
  );
}
