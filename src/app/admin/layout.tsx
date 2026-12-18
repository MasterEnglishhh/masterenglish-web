import type { Metadata } from "next";
import { Suspense, type ReactNode } from "react";
import { AdminLayoutShell, RequireAdmin } from "@/features/admin";

export const metadata: Metadata = {
  title: "Quản trị hệ thống",
  description:
    "Cổng quản trị người dùng, nội dung học tập và hạ tầng MasterEnglish",
  robots: { index: false, follow: false },
};

export default function AdminLayout({ children }: { children: ReactNode }) {
  return (
    <Suspense
      fallback={
        <main className="session-status" role="status">
          Đang khởi tạo cổng quản trị...
        </main>
      }
    >
      <RequireAdmin>
        <AdminLayoutShell>{children}</AdminLayoutShell>
      </RequireAdmin>
    </Suspense>
  );
}
