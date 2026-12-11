import { requestJson } from "@/lib/http/http";
import { toApiResult, type ApiResult } from "@/lib/http/result";
import {
  adminKpiListSchema,
  adminOverviewAnalyticsSchema,
  recentActivityListSchema,
  type AdminKPI,
  type AdminOverviewAnalytics,
  type RecentActivity,
} from "./overview.model";

const OVERVIEW_RESULT_OPTIONS = {
  fallback5xxMessage: "Dịch vụ quản trị đang gián đoạn. Vui lòng thử lại sau.",
};

export async function fetchAdminKpis(): Promise<ApiResult<AdminKPI[]>> {
  const outcome = await requestJson<AdminKPI[]>("/api/v1/admin/overview/kpis", {
    validate: (data) => adminKpiListSchema.safeParse(data).success,
  });
  return toApiResult(outcome, OVERVIEW_RESULT_OPTIONS);
}

export async function fetchRecentActivities(
  limit = 10
): Promise<ApiResult<RecentActivity[]>> {
  const outcome = await requestJson<RecentActivity[]>(
    `/api/v1/admin/overview/activities?limit=${limit}`,
    {
      validate: (data) => recentActivityListSchema.safeParse(data).success,
    }
  );
  return toApiResult(outcome, OVERVIEW_RESULT_OPTIONS);
}

export async function fetchAdminOverviewAnalytics(
  days = 14
): Promise<ApiResult<AdminOverviewAnalytics>> {
  const outcome = await requestJson<AdminOverviewAnalytics>(
    `/api/v1/admin/overview/analytics?days=${encodeURIComponent(String(days))}`,
    {
      validate: (data) => adminOverviewAnalyticsSchema.safeParse(data).success,
    }
  );
  return toApiResult(outcome, OVERVIEW_RESULT_OPTIONS);
}
