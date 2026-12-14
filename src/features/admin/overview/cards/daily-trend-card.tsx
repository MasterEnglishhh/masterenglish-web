"use client";

import { Activity } from "lucide-react";
import { cn } from "@/lib/cn";
import { formatShortDate } from "../../shared/labels.model";
import type { AdminOverviewAnalytics } from "../overview.model";

export function DailyTrendCard({
  analytics,
}: {
  analytics: AdminOverviewAnalytics;
}) {
  const registrations = analytics.users.dailyRegistrations;
  const attemptByDate = new Map(
    analytics.practice.dailyAttempts.map((d) => [d.date, d.submittedCount])
  );
  const points = registrations.map((d) => ({
    date: d.date,
    users: d.count,
    attempts: attemptByDate.get(d.date) ?? 0,
  }));
  const maxVal = Math.max(
    1,
    ...points.map((p) => Math.max(p.users, p.attempts))
  );
  const totalAttemptsInPeriod = points.reduce((acc, p) => acc + p.attempts, 0);
  const labelStep = points.length > 16 ? 5 : points.length > 9 ? 2 : 1;

  return (
    <article className="rounded-card-md flex flex-col gap-3.5 border border-[var(--glass-line)] bg-white/85 p-4">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h3 className="text-ink m-0 text-base font-black">
            Xu hướng theo ngày ({analytics.periodDays} ngày)
          </h3>
          <p className="text-text-muted mt-1 mb-0 text-xs font-semibold">
            {analytics.users.newUsersInPeriod} đăng ký mới ·{" "}
            {totalAttemptsInPeriod} lượt nộp bài
          </p>
        </div>
        <span className="rounded-card-sm bg-lavender text-indigo-deep flex h-9 w-9 shrink-0 items-center justify-center">
          <Activity size={18} aria-hidden="true" />
        </span>
      </div>

      <div
        className="text-text-muted flex flex-wrap gap-3 text-xs font-bold"
        aria-hidden="true"
      >
        <span className="inline-flex items-center gap-1.5">
          <i className="bg-indigo inline-block h-2.5 w-2.5 rounded-full not-italic" />{" "}
          Đăng ký mới
        </span>
        <span className="inline-flex items-center gap-1.5">
          <i className="bg-success inline-block h-2.5 w-2.5 rounded-full not-italic" />{" "}
          Lượt nộp bài
        </span>
      </div>

      {points.length === 0 ? (
        <p className="text-text-muted mt-2 mb-0 text-[13px] font-semibold">
          Chưa có dữ liệu theo ngày.
        </p>
      ) : (
        <div
          className="flex h-[156px] items-end gap-1 pt-2"
          role="img"
          aria-label={`Biểu đồ ${analytics.periodDays} ngày gần đây: ${analytics.users.newUsersInPeriod} người dùng mới và ${totalAttemptsInPeriod} lượt nộp bài`}
        >
          {points.map((point, index) => {
            const userHeight =
              point.users > 0
                ? Math.max(8, Math.round((point.users / maxVal) * 100))
                : 3;
            const attemptHeight =
              point.attempts > 0
                ? Math.max(8, Math.round((point.attempts / maxVal) * 100))
                : 3;
            const showLabel =
              index === 0 ||
              index === points.length - 1 ||
              index % labelStep === 0;
            return (
              <div
                key={point.date}
                className="flex h-full min-w-0 flex-1 flex-col items-center justify-end gap-1"
                title={`${formatShortDate(point.date)}: ${point.users} đăng ký, ${point.attempts} lượt nộp bài`}
              >
                <div className="flex w-full flex-1 items-end justify-center gap-0.5">
                  <span
                    className={cn(
                      "bg-indigo w-2 max-w-[45%] rounded-t transition-[height]",
                      point.users === 0 && "opacity-30"
                    )}
                    style={{ height: `${userHeight}%` }}
                  />
                  <span
                    className={cn(
                      "bg-success w-2 max-w-[45%] rounded-t transition-[height]",
                      point.attempts === 0 && "opacity-30"
                    )}
                    style={{ height: `${attemptHeight}%` }}
                  />
                </div>
                <span className="text-text-muted h-4 text-[10px] font-bold">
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
