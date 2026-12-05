"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { createLatestRequestTracker } from "@/lib/latest-request";
import { fetchAdminKpis, fetchRecentActivities } from "../lib/admin-client";
import type { AdminKPI, RecentActivity } from "../types/admin";

export function useAdminOverview(options?: { enabled?: boolean }) {
  const enabled = options?.enabled ?? true;
  const [kpis, setKpis] = useState<AdminKPI[]>([]);
  const [activities, setActivities] = useState<RecentActivity[]>([]);
  const [resolvedToken, setResolvedToken] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [reloadToken, setReloadToken] = useState(0);
  const tracker = useRef(createLatestRequestTracker());

  useEffect(() => {
    if (!enabled) return;
    const requests = tracker.current;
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
        if (kpisRes.success) nextKpis = kpisRes.data;
        else message = kpisRes.error.message;
        if (actRes.success) nextActivities = actRes.data;
        else message ??= actRes.error.message;
      } catch {
        message = "Không thể tải dữ liệu tổng quan.";
      }
      if (!requests.isCurrent(ticket)) return;
      if (nextKpis) setKpis(nextKpis);
      if (nextActivities) setActivities(nextActivities);
      setError(message);
      setResolvedToken(reloadToken);
    })();
    return () => requests.invalidate();
  }, [enabled, reloadToken]);

  const refreshOverview = useCallback(() => {
    setError(null);
    setResolvedToken(null);
    setReloadToken((value) => value + 1);
  }, []);

  const isLoading = enabled && resolvedToken !== reloadToken;

  return {
    kpis,
    activities,
    isLoading,
    error,
    refreshOverview,
  };
}
