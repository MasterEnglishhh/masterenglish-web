"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { createLatestRequestTracker } from "@/lib/http/latest-request";
import {
  fetchAdminKpis,
  fetchAdminOverviewAnalytics,
  fetchRecentActivities,
} from "./overview.api";
import type {
  AdminKPI,
  AdminOverviewAnalytics,
  RecentActivity,
} from "./overview.model";

export type OverviewAnalyticsDays = 7 | 14 | 30;

export function useAdminOverview(options?: { enabled?: boolean }) {
  const enabled = options?.enabled ?? true;
  const [kpis, setKpis] = useState<AdminKPI[]>([]);
  const [activities, setActivities] = useState<RecentActivity[]>([]);
  const [analytics, setAnalytics] = useState<AdminOverviewAnalytics | null>(
    null
  );
  const [days, setDaysState] = useState<OverviewAnalyticsDays>(14);
  const [resolvedCoreToken, setResolvedCoreToken] = useState<number | null>(
    null
  );
  const [resolvedAnalyticsKey, setResolvedAnalyticsKey] = useState<
    string | null
  >(null);
  const [error, setError] = useState<string | null>(null);
  const [reloadToken, setReloadToken] = useState(0);
  const coreTracker = useRef(createLatestRequestTracker());
  const analyticsTracker = useRef(createLatestRequestTracker());
  const analyticsKey = `${days}:${reloadToken}`;

  useEffect(() => {
    if (!enabled) return;
    const requests = coreTracker.current;
    const ticket = requests.begin();
    void (async () => {
      let message: string | null = null;
      let nextKpis: AdminKPI[] | null = null;
      let nextActivities: RecentActivity[] | null = null;
      try {
        const [kpisRes, actRes] = await Promise.all([
          fetchAdminKpis(),
          fetchRecentActivities(10),
        ]);
        if (kpisRes.ok) nextKpis = kpisRes.data;
        else message = kpisRes.error.message;
        if (actRes.ok) nextActivities = actRes.data;
        else message ??= actRes.error.message;
      } catch {
        message = "Không thể tải dữ liệu tổng quan.";
      }
      if (!requests.isCurrent(ticket)) return;
      if (nextKpis) setKpis(nextKpis);
      if (nextActivities) setActivities(nextActivities);
      if (message) setError(message);
      setResolvedCoreToken(reloadToken);
    })();
    return () => requests.invalidate();
  }, [enabled, reloadToken]);

  useEffect(() => {
    if (!enabled) return;
    const requests = analyticsTracker.current;
    const ticket = requests.begin();
    void (async () => {
      let message: string | null = null;
      let nextAnalytics: AdminOverviewAnalytics | null = null;
      try {
        const analyticsRes = await fetchAdminOverviewAnalytics(days);
        if (analyticsRes.ok) nextAnalytics = analyticsRes.data;
        else message = analyticsRes.error.message;
      } catch {
        message = "Không thể tải dữ liệu phân tích.";
      }
      if (!requests.isCurrent(ticket)) return;
      if (nextAnalytics) setAnalytics(nextAnalytics);
      if (message) setError(message);
      setResolvedAnalyticsKey(analyticsKey);
    })();
    return () => requests.invalidate();
  }, [analyticsKey, days, enabled]);

  const setDays = useCallback(
    (nextDays: OverviewAnalyticsDays) => {
      if (nextDays === days) return;
      setError(null);
      setResolvedAnalyticsKey(null);
      setDaysState(nextDays);
    },
    [days]
  );

  const refreshOverview = useCallback(() => {
    setError(null);
    setResolvedCoreToken(null);
    setResolvedAnalyticsKey(null);
    setReloadToken((value) => value + 1);
  }, []);

  const isLoading = enabled && resolvedCoreToken !== reloadToken;
  const isAnalyticsLoading = enabled && resolvedAnalyticsKey !== analyticsKey;

  return {
    kpis,
    activities,
    analytics,
    days,
    setDays,
    isLoading,
    isAnalyticsLoading,
    error,
    refreshOverview,
  };
}
