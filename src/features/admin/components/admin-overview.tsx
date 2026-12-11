"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { RotateCw } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { useAuthSession } from "@/features/auth";
import { useAdminOverview } from "../hooks/use-admin-overview";
import { ActivityStream } from "./overview/activity-stream";
import { AnalyticsPanel } from "./overview/analytics-panel";
import { KpiCard } from "./overview/kpi-card";
import { QuickActions } from "./overview/quick-actions";

export function AdminOverview() {
  const { user, isLoading: sessionLoading } = useAuthSession();
  const router = useRouter();
  const roles = user?.roles ?? [];
  const isContentAdmin = roles.includes("CONTENT_ADMIN");
  const isSystemAdmin = roles.includes("SYSTEM_ADMIN");
  const isDualAdmin = isContentAdmin && isSystemAdmin;
  const shouldRedirectSingleRole = !sessionLoading && Boolean(user) && !isDualAdmin && (isContentAdmin || isSystemAdmin);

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
      <div role="status" className="glass-card admin-card">
        <p className="admin-description">Đang chuyển tới khu vực quản trị phù hợp...</p>
      </div>
    );
  }

  return (
    <div>
      <div className="admin-heading admin-heading-row">
        <div>
          <span className="admin-kicker">TỔNG QUAN HỆ THỐNG</span>
          <h1 className="admin-title">
            Bảng điều khiển <em>Quản trị & Vận hành</em>
          </h1>
          <p className="admin-description">
            Theo dõi người học, tiến độ thẩm định học liệu, lượt luyện tập và
            hoạt động quản trị gần đây.
          </p>
        </div>
        <button type="button" onClick={refreshOverview} disabled={isLoading} className="btn-ghost btn-sm">
          <RotateCw size={14} className={isLoading ? "animate-spin" : ""} aria-hidden="true" />
          Làm mới dữ liệu
        </button>
      </div>

      {error && (
        <div role="alert" className="admin-alert">
          {error}
        </div>
      )}

      <div className="admin-kpi-grid">
        {isLoading && kpis.length === 0
          ? Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className="admin-kpi-card" aria-hidden="true">
                <Skeleton />
                <Skeleton />
                <Skeleton />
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
