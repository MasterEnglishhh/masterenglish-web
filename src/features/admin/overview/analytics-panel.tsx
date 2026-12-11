"use client";

import { Skeleton } from "@/components/ui/skeleton";
import { ContentBreakdownCard, UsersBreakdownCard } from "./content-users-cards";
import { DailyTrendCard } from "./daily-trend-card";
import type { AdminOverviewAnalytics } from "./overview.model";
import { PracticeBreakdownCard } from "./practice-breakdown-card";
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
      className="glass-card admin-card admin-analytics-section"
      aria-label="Phân tích hệ thống"
    >
      <div className="admin-card-head">
        <div>
          <span className="admin-kicker">PHÂN TÍCH HỆ THỐNG</span>
          <h2>
            Biểu đồ &amp; Phân bổ <em>vận hành</em>
          </h2>
        </div>

        <div
          className="admin-period-switch"
          role="group"
          aria-label="Khung thời gian phân tích"
        >
          {PERIOD_OPTIONS.map((option) => (
            <button
              key={option}
              type="button"
              className={`admin-period-btn ${days === option ? "active" : ""}`}
              aria-pressed={days === option}
              disabled={isLoading}
              onClick={() => onDaysChange(option)}
            >
              {option} ngày
            </button>
          ))}
        </div>
      </div>

      {isLoading && !analytics ? (
        <div className="admin-analytics-grid" aria-hidden="true">
          {Array.from({ length: 4 }).map((_, index) => (
            <div key={index} className="admin-analytics-card">
              <Skeleton />
              <Skeleton />
              <Skeleton />
            </div>
          ))}
        </div>
      ) : !analytics ? (
        <p className="admin-description">Chưa có dữ liệu phân tích để hiển thị.</p>
      ) : (
        <div className="admin-analytics-grid">
          <DailyTrendCard analytics={analytics} />
          <PracticeBreakdownCard analytics={analytics} />
          <ContentBreakdownCard analytics={analytics} />
          <UsersBreakdownCard analytics={analytics} />
        </div>
      )}
    </section>
  );
}
