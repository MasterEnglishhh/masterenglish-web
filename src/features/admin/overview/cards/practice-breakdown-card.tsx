"use client";

import { BarChart3 } from "lucide-react";
import { CATEGORY_LABELS } from "../../shared/labels.model";
import type { AdminOverviewAnalytics } from "../overview.model";

export function PracticeBreakdownCard({
  analytics,
}: {
  analytics: AdminOverviewAnalytics;
}) {
  const { practice } = analytics;
  const maxCategory = Math.max(
    1,
    ...practice.categoryBreakdown.map((item) => item.submittedCount)
  );

  return (
    <article className="rounded-card-md flex flex-col gap-3.5 border border-[var(--glass-line)] bg-white/85 p-4">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h3 className="text-ink m-0 text-base font-black">
            Luyện tập &amp; Độ chính xác
          </h3>
          <p className="text-text-muted mt-1 mb-0 text-xs font-semibold">
            Tổng {practice.totalAttempts} lượt ·{" "}
            {practice.averageAccuracyPercent !== null
              ? `Độ chính xác TB ${practice.averageAccuracyPercent}%`
              : "Chưa có bài nộp để tính độ chính xác"}
          </p>
        </div>
        <span className="rounded-card-sm bg-mint text-success-ink flex h-9 w-9 shrink-0 items-center justify-center">
          <BarChart3 size={18} aria-hidden="true" />
        </span>
      </div>

      <div className="grid grid-cols-3 gap-2.5">
        <div className="rounded-card-sm border border-[var(--glass-line)] bg-white p-2.5 text-center">
          <span className="text-text-muted block text-[11px] font-bold">
            Đã nộp
          </span>
          <strong className="font-display text-ink mt-0.5 block text-lg font-black">
            {practice.submittedAttempts}
          </strong>
        </div>
        <div className="rounded-card-sm border border-[var(--glass-line)] bg-white p-2.5 text-center">
          <span className="text-text-muted block text-[11px] font-bold">
            Đang làm
          </span>
          <strong className="font-display text-ink mt-0.5 block text-lg font-black">
            {practice.inProgressAttempts}
          </strong>
        </div>
        <div className="rounded-card-sm border border-[var(--glass-line)] bg-white p-2.5 text-center">
          <span className="text-text-muted block text-[11px] font-bold">
            Bỏ dở
          </span>
          <strong className="font-display text-ink mt-0.5 block text-lg font-black">
            {practice.abandonedAttempts}
          </strong>
        </div>
      </div>

      {practice.categoryBreakdown.length === 0 ? (
        <p className="text-text-muted mt-2 mb-0 text-[13px] font-semibold">
          Chưa có lượt nộp bài nào theo danh mục.
        </p>
      ) : (
        <ul className="m-0 grid list-none gap-2.5 p-0">
          {practice.categoryBreakdown.map((cat) => {
            const width = Math.max(
              6,
              Math.round((cat.submittedCount / maxCategory) * 100)
            );
            return (
              <li key={cat.category} className="space-y-1">
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span className="text-ink font-bold">
                    {CATEGORY_LABELS[cat.category] ?? cat.category}
                  </span>
                  <strong className="text-text-muted">
                    {cat.submittedCount} lượt
                    {cat.accuracyPercent !== null
                      ? ` · ${cat.accuracyPercent}% đúng`
                      : ""}
                  </strong>
                </div>
                <div className="rounded-pill h-[7px] overflow-hidden bg-slate-400/20">
                  <div
                    className="rounded-pill bg-success h-full"
                    style={{ width: `${width}%` }}
                  />
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </article>
  );
}
