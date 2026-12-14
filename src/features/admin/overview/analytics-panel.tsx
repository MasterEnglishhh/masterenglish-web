"use client";

import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import {
  ContentBreakdownCard,
  UsersBreakdownCard,
} from "./cards/content-users-cards";
import { DailyTrendCard } from "./cards/daily-trend-card";
import type { AdminOverviewAnalytics } from "./overview.model";
import { PracticeBreakdownCard } from "./cards/practice-breakdown-card";
import type { OverviewAnalyticsDays } from "./use-admin-overview";

const PERIOD_OPTIONS: readonly OverviewAnalyticsDays[] = [7, 14, 30];

interface AnalyticsPanelProps {
  analytics: AdminOverviewAnalytics | null;
  days: OverviewAnalyticsDays;
  onDaysChange: (days: OverviewAnalyticsDays) => void;
  isLoading: boolean;
}

export function AnalyticsPanel({
  analytics,
  days,
  onDaysChange,
  isLoading,
}: AnalyticsPanelProps) {
  return (
    <section
      className="glass-card rounded-card-lg px-6 py-5"
      aria-label="Phân tích hệ thống"
    >
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <span className="text-indigo-deep mb-1 block text-xs font-extrabold tracking-[0.14em] uppercase">
            PHÂN TÍCH HỆ THỐNG
          </span>
          <h2 className="font-display text-ink m-0 text-lg font-black">
            Biểu đồ &amp; Phân bổ <em className="text-indigo">vận hành</em>
          </h2>
        </div>

        <div
          className="rounded-pill inline-flex flex-wrap gap-1.5 border border-[var(--glass-line)] bg-white/75 p-1"
          role="group"
          aria-label="Khung thời gian phân tích"
        >
          {PERIOD_OPTIONS.map((option) => (
            <Button
              key={option}
              variant={days === option ? "primary" : "ghost"}
              size="sm"
              aria-pressed={days === option}
              disabled={isLoading}
              onClick={() => onDaysChange(option)}
            >
              {option} ngày
            </Button>
          ))}
        </div>
      </div>

      {isLoading && !analytics ? (
        <div
          className="grid grid-cols-1 gap-[18px] min-[960px]:grid-cols-2"
          aria-hidden="true"
        >
          {Array.from({ length: 4 }).map((_, index) => (
            <div
              key={index}
              className="rounded-card-md flex flex-col gap-3 border border-[var(--glass-line)] bg-white/80 p-4"
            >
              <Skeleton className="h-5 w-40" />
              <Skeleton className="h-24 w-full" />
              <Skeleton className="h-4 w-28" />
            </div>
          ))}
        </div>
      ) : !analytics ? (
        <p className="text-text-muted m-0 font-semibold">
          Chưa có dữ liệu phân tích để hiển thị.
        </p>
      ) : (
        <div className="grid grid-cols-1 gap-[18px] min-[960px]:grid-cols-2">
          <DailyTrendCard analytics={analytics} />
          <PracticeBreakdownCard analytics={analytics} />
          <ContentBreakdownCard analytics={analytics} />
          <UsersBreakdownCard analytics={analytics} />
        </div>
      )}
    </section>
  );
}
