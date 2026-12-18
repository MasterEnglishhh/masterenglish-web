"use client";

import { useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useAuthSession } from "@/features/auth";
import { ErrorState } from "@/components/shared/feedback/error-state";
import { Button, buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/cn";
import { isUuid } from "@/lib/http/api-validation";
import { AdminDeliveries } from "./admin-deliveries";
import { AdminHistory } from "./admin-history";
import { AdminQuota } from "./quota-policy";
import { ReminderRules } from "./reminder-rules";

export function AdminNotifications() {
  const { user, isLoading, error, refreshSession } = useAuthSession();
  if (isLoading)
    return <p role="status">Đang kiểm tra quyền quản trị thông báo...</p>;
  if (error) return <ErrorState message={error} onRetry={refreshSession} />;
  if (!user?.roles.includes("SYSTEM_ADMIN")) {
    const backHref = user?.roles.includes("CONTENT_ADMIN")
      ? "/admin/content"
      : "/learn";
    const backLabel = user?.roles.includes("CONTENT_ADMIN")
      ? "Về Quản trị nội dung"
      : "Về trang học";
    return (
      <div className="glass-card rounded-card-lg grid gap-3 p-6" role="alert">
        <h1 className="font-display text-ink m-0 text-2xl font-black">
          Quản trị thông báo
        </h1>
        <p className="text-text-muted m-0 font-semibold">
          Chỉ tài khoản có quyền SYSTEM_ADMIN được truy cập chức năng này.
        </p>
        <div>
          <Link
            href={backHref}
            className={buttonVariants({ variant: "primary", size: "sm" })}
          >
            {backLabel}
          </Link>
        </div>
      </div>
    );
  }
  return <AdminContent key={user.id} />;
}

function AdminContent() {
  const requested = useSearchParams().get("userId");
  const userId = requested && isUuid(requested) ? requested : undefined;
  const [view, setView] = useState<
    "deliveries" | "rules" | "history" | "quota"
  >(userId ? "history" : "deliveries");
  return (
    <div className="min-w-0">
      <Link
        href="/admin/users"
        className="rounded-pill text-text-muted hover:bg-lavender hover:text-indigo-deep inline-flex min-h-11 items-center gap-1.5 px-3.5 text-sm font-extrabold transition-colors"
      >
        ← Về Quản trị người dùng
      </Link>
      <header className="mb-7">
        <span className="text-indigo-deep mb-2 block text-xs font-extrabold tracking-[0.14em] uppercase">
          GIÁM SÁT & NHẮC HỌC
        </span>
        <h1 className="font-display text-ink mt-0 mb-2.5 text-[clamp(1.75rem,3.4vw,2.5rem)] leading-[1.15] font-black">
          Quản trị <em className="text-indigo italic">thông báo</em>
        </h1>
        <p className="text-text-muted m-0 max-w-[62ch] font-semibold">
          Theo dõi các lần gửi, điều chỉnh quy tắc và tra cứu lịch sử nhắc học.
        </p>
      </header>
      <nav
        className="mb-6 flex flex-wrap gap-2.5"
        aria-label="Các mục quản trị thông báo"
      >
        <Button
          variant="ghost"
          className={cn(
            view === "deliveries" &&
              "border-indigo bg-lavender-wash text-indigo-deep"
          )}
          aria-pressed={view === "deliveries"}
          onClick={() => setView("deliveries")}
        >
          Các lần gửi
        </Button>
        <Button
          variant="ghost"
          className={cn(
            view === "rules" &&
              "border-indigo bg-lavender-wash text-indigo-deep"
          )}
          aria-pressed={view === "rules"}
          onClick={() => setView("rules")}
        >
          Quy tắc
        </Button>
        <Button
          variant="ghost"
          className={cn(
            view === "history" &&
              "border-indigo bg-lavender-wash text-indigo-deep"
          )}
          aria-pressed={view === "history"}
          onClick={() => setView("history")}
        >
          Lịch sử nhắc học
        </Button>
        <Button
          variant="ghost"
          className={cn(
            view === "quota" &&
              "border-indigo bg-lavender-wash text-indigo-deep"
          )}
          aria-pressed={view === "quota"}
          onClick={() => setView("quota")}
        >
          Hạn mức
        </Button>
      </nav>
      {view === "deliveries" ? (
        <AdminDeliveries />
      ) : view === "rules" ? (
        <ReminderRules />
      ) : view === "quota" ? (
        <AdminQuota />
      ) : (
        <AdminHistory initialUserId={userId} />
      )}
    </div>
  );
}
