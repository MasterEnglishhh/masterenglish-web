"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { RotateCw } from "lucide-react";
import { ErrorState } from "@/components/shared/feedback/error-state";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { useAuthSession } from "@/features/auth";
import { ActivityStream } from "./activity-stream";
import { AnalyticsPanel } from "./analytics-panel";
import { KpiCard } from "./cards/kpi-card";
import { QuickActions } from "./quick-actions";
import { useAdminOverview } from "./use-admin-overview";

export function AdminOverview() {
  const { user, isLoading: sessionLoading } = useAuthSession();
  const router = useRouter();
  const roles = user?.roles ?? [];
  const isContentAdmin = roles.includes("CONTENT_ADMIN");
  const isSystemAdmin = roles.includes("SYSTEM_ADMIN");
  const isDualAdmin = isContentAdmin && isSystemAdmin;
  const shouldRedirectSingleRole =
    !sessionLoading &&
    Boolean(user) &&
    !isDualAdmin &&
    (isContentAdmin || isSystemAdmin);

  useEffect(() => {
    if (!shouldRedirectSingleRole) return;
    router.replace(isContentAdmin ? "/admin/content" : "/admin/users");
  }, [isContentAdmin, router, shouldRedirectSingleRole]);

  const {
    kpis,
    activities,
    analytics,
    days,
    setDays,
    isLoading,
    isAnalyticsLoading,
    error,
    refreshOverview,
  } = useAdminOverview({ enabled: isDualAdmin });

  if (sessionLoading || shouldRedirectSingleRole) {
    return (
      <div role="status" className="glass-card rounded-card-lg mb-7 px-6 py-5">
        <p className="text-text-muted m-0 font-semibold">
          Đang chuyển tới khu vực quản trị phù hợp...
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-7">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <span className="text-indigo-deep mb-2 block text-xs font-extrabold tracking-[0.14em] uppercase">
            TỔNG QUAN HỆ THỐNG
          </span>
          <h1 className="font-display text-ink m-0 mb-2.5 text-[clamp(1.75rem,3.4vw,2.5rem)] leading-[1.15] font-black text-balance">
            Bảng điều khiển{" "}
            <em className="text-indigo">Quản trị &amp; Vận hành</em>
          </h1>
          <p className="text-text-muted m-0 max-w-[62ch] font-semibold">
            Theo dõi người học, tiến độ thẩm định học liệu, lượt luyện tập và
            hoạt động quản trị gần đây.
          </p>
        </div>
        <Button
          variant="ghost"
          size="sm"
          onClick={refreshOverview}
          disabled={isLoading}
        >
          <RotateCw
            size={14}
            className={isLoading ? "animate-spin" : ""}
            aria-hidden="true"
          />
          Làm mới dữ liệu
        </Button>
      </div>

      {error && (
        <ErrorState
          variant="inline"
          message={error}
          onRetry={refreshOverview}
        />
      )}

      <div className="grid grid-cols-[repeat(auto-fit,minmax(240px,1fr))] gap-4">
        {isLoading && kpis.length === 0
          ? Array.from({ length: 4 }).map((_, i) => (
              <div
                key={i}
                className="glass-card rounded-card-lg flex flex-col gap-3 p-5"
                aria-hidden="true"
              >
                <Skeleton className="h-4 w-24" />
                <Skeleton className="h-8 w-20" />
                <Skeleton className="h-4 w-32" />
              </div>
            ))
          : kpis.map((kpi) => <KpiCard key={kpi.id} kpi={kpi} />)}
      </div>

      <AnalyticsPanel
        analytics={analytics}
        days={days}
        onDaysChange={setDays}
        isLoading={isAnalyticsLoading}
      />

      <QuickActions />

      <ActivityStream activities={activities} />
    </div>
  );
}
