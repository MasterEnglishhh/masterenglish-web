"use client";

import { Activity } from "lucide-react";
import { formatShortDate } from "../shared/labels.model";
import type { AdminOverviewAnalytics } from "./overview.model";

export function DailyTrendCard({ analytics }: { analytics: AdminOverviewAnalytics }) {
  const registrations = analytics.users.dailyRegistrations;
  const attemptByDate = new Map(
    analytics.practice.dailyAttempts.map((d) => [d.date, d.submittedCount])
  );
  const points = registrations.map((d) => ({
    date: d.date,
    users: d.count,
    attempts: attemptByDate.get(d.date) ?? 0,
  }));
  const maxVal = Math.max(1, ...points.map((p) => Math.max(p.users, p.attempts)));
  const totalAttemptsInPeriod = points.reduce((acc, p) => acc + p.attempts, 0);
  const labelStep = points.length > 16 ? 5 : points.length > 9 ? 2 : 1;

  return (
    <article className="admin-analytics-card">
      <div className="admin-analytics-card-head">
        <div>
          <h3>Xu hướng theo ngày ({analytics.periodDays} ngày)</h3>
          <p className="admin-analytics-sub">
            {analytics.users.newUsersInPeriod} đăng ký mới · {totalAttemptsInPeriod} lượt nộp bài
          </p>
        </div>
        <span className="admin-analytics-icon">
          <Activity size={18} aria-hidden="true" />
        </span>
      </div>

      <div className="admin-legend" aria-hidden="true">
        <span className="admin-legend-item">
          <i className="admin-legend-dot is-indigo" /> Đăng ký mới
        </span>
        <span className="admin-legend-item">
          <i className="admin-legend-dot is-mint" /> Lượt nộp bài
        </span>
      </div>

      {points.length === 0 ? (
        <p className="admin-analytics-empty">Chưa có dữ liệu theo ngày.</p>
      ) : (
        <div
          className="admin-chart-bars"
          role="img"
          aria-label={`Biểu đồ ${analytics.periodDays} ngày gần đây: ${analytics.users.newUsersInPeriod} người dùng mới và ${totalAttemptsInPeriod} lượt nộp bài`}
        >
          {points.map((point, index) => {
            const userHeight =
              point.users > 0 ? Math.max(8, Math.round((point.users / maxVal) * 100)) : 3;
            const attemptHeight =
              point.attempts > 0 ? Math.max(8, Math.round((point.attempts / maxVal) * 100)) : 3;
            const showLabel =
              index === 0 || index === points.length - 1 || index % labelStep === 0;
            return (
              <div
                key={point.date}
                className="admin-chart-col"
                title={`${formatShortDate(point.date)}: ${point.users} đăng ký, ${point.attempts} lượt nộp bài`}
              >
                <div className="admin-chart-pair">
                  <span
                    className={`admin-chart-bar is-indigo ${point.users === 0 ? "is-zero" : ""}`}
                    style={{ height: `${userHeight}%` }}
                  />
                  <span
                    className={`admin-chart-bar is-mint ${point.attempts === 0 ? "is-zero" : ""}`}
                    style={{ height: `${attemptHeight}%` }}
                  />
                </div>
                <span className="admin-chart-label">
                  {showLabel ? formatShortDate(point.date) : ""}
                </span>
              </div>
            );
          })}
        </div>
      )}
    </article>
  );
}
