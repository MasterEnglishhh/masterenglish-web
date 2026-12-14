"use client";

import Link from "next/link";
import type { ReactNode } from "react";
import { ErrorState } from "@/components/shared/feedback/error-state";
import { Mascot } from "@/components/shared/mascot";
import { buttonVariants } from "@/components/ui/button";
import { useAuthSession } from "@/features/auth";

const DENIED_CARD_CLASS =
  "glass-card grid w-[min(100%,560px)] justify-items-center gap-2.5 p-[clamp(24px,5vw,40px)] text-center";
const TITLE_CLASS =
  "mt-1.5 mb-0 font-display text-[clamp(1.625rem,3.4vw,2.125rem)] font-black leading-[1.15] text-balance text-ink";

function AdminSignIn() {
  return (
    <div className={DENIED_CARD_CLASS}>
      <h1 className={TITLE_CLASS}>
        Đăng nhập để vào <em className="text-indigo">khu vực quản trị</em>
      </h1>
      <p className="text-text-muted m-0 max-w-[62ch] font-semibold">
        Bạn cần phiên đăng nhập bằng tài khoản quản trị.
      </p>
      <div className="mt-3.5 flex w-full flex-wrap justify-center gap-3">
        <Link
          href="/login?redirect=/admin"
          className={buttonVariants({ variant: "primary" })}
        >
          Đăng nhập tài khoản Admin
        </Link>
        <Link href="/learn" className={buttonVariants({ variant: "ghost" })}>
          Về Không gian học tập
        </Link>
      </div>
    </div>
  );
}

/**
 * Chỉ tài khoản có vai trò quản trị mới thấy giao diện. Đây là kiểm soát điều hướng phía client;
 * backend vẫn xác thực và phân quyền mọi API /api/v1/admin/*.
 */
export function RequireAdmin({ children }: { children: ReactNode }) {
  const { user, isLoading, error, refreshSession } = useAuthSession();

  if (isLoading) {
    return (
      <main className="session-status app-pastel-bg" role="status">
        Đang kiểm tra quyền truy cập hệ thống...
      </main>
    );
  }

  if (error || !user) {
    return (
      <main className="app-pastel-bg grid min-h-screen place-items-center px-5 py-8">
        {error ? (
          <ErrorState
            title="Chưa xác minh được phiên đăng nhập"
            message={error}
            onRetry={refreshSession}
            idSuffix="-admin-session"
          />
        ) : (
          <AdminSignIn />
        )}
      </main>
    );
  }

  const hasAdminRole = user.roles.some(
    (role) => role === "SYSTEM_ADMIN" || role === "CONTENT_ADMIN"
  );
  if (hasAdminRole) return <>{children}</>;

  return (
    <div className="app-pastel-bg grid min-h-screen place-items-center px-5 py-8">
      <main className={DENIED_CARD_CLASS}>
        <Mascot
          expression="thinking"
          idSuffix="-denied"
          className="w-[120px]"
        />
        <span className="text-indigo-deep block text-xs font-extrabold tracking-[0.14em] uppercase">
          403 / TRUY CẬP GIỚI HẠN
        </span>
        <h1 className={TITLE_CLASS}>
          Khu vực dành cho <em className="text-indigo">Quản trị viên</em>
        </h1>
        <p className="text-text-muted m-0 max-w-[62ch] font-semibold">
          Tài khoản {user.email} cần vai trò SYSTEM_ADMIN hoặc CONTENT_ADMIN để
          truy cập khu vực này.
        </p>
        <div className="mt-3.5 flex w-full flex-wrap justify-center gap-3">
          <Link href="/learn" className={buttonVariants({ variant: "ghost" })}>
            ← Quay về Không gian học tập
          </Link>
        </div>
      </main>
    </div>
  );
}

export function RequireSystemAdmin({ children }: { children: ReactNode }) {
  const { user, isLoading, error, refreshSession } = useAuthSession();

  if (isLoading) {
    return (
      <p
        className="text-text-muted inline-flex items-center gap-1.5 text-[13px] font-semibold"
        role="status"
      >
        Đang xác thực quyền hạn...
      </p>
    );
  }

  if (error) {
    return (
      <ErrorState
        title="Chưa xác minh được phiên đăng nhập"
        message={error}
        onRetry={refreshSession}
        idSuffix="-system-admin-session"
      />
    );
  }
  if (!user) return <AdminSignIn />;
  if (user.roles.includes("SYSTEM_ADMIN")) return <>{children}</>;

  return (
    <div className="mx-auto my-6 w-[min(100%,560px)]">
      <div className={DENIED_CARD_CLASS}>
        <Mascot
          expression="thinking"
          idSuffix="-denied-sys"
          className="w-[120px]"
        />
        <span className="text-indigo-deep block text-xs font-extrabold tracking-[0.14em] uppercase">
          403 / TRUY CẬP GIỚI HẠN
        </span>
        <h2 className={TITLE_CLASS}>
          Quyền hạn <em className="text-indigo">SYSTEM_ADMIN</em>
        </h2>
        <p className="text-text-muted m-0 max-w-[62ch] font-semibold">
          Tính năng này thuộc phần quản trị hệ thống, chỉ dành cho tài khoản
          Quản trị viên tối cao. Giảng viên (CONTENT_ADMIN) có quyền biên soạn
          và thẩm định học liệu ở phần Quản trị nội dung.
        </p>
        <div className="mt-3.5 flex w-full flex-wrap justify-center gap-3">
          {user.roles.includes("CONTENT_ADMIN") ? (
            <Link
              href="/admin/content"
              className={buttonVariants({ variant: "lime" })}
            >
              ← Chuyển đến Quản trị Nội dung
            </Link>
          ) : (
            <Link
              href="/learn"
              className={buttonVariants({ variant: "ghost" })}
            >
              ← Về Không gian học tập
            </Link>
          )}
        </div>
      </div>
    </div>
  );
}
