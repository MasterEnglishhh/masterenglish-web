"use client";

import { BarChart3 } from "lucide-react";
import { CATEGORY_LABELS } from "../shared/labels.model";
import type { AdminOverviewAnalytics } from "./overview.model";

export function PracticeBreakdownCard({
  analytics,
}: {
  analytics: AdminOverviewAnalytics;
}) {
  const { practice } = analytics;
  const maxCategory = Math.max(
    1,
    ...practice.categoryBreakdown.map((item) => item.submittedCount),
  );

  return (
    <article className="flex flex-col gap-3.5 rounded-card-md border border-[var(--glass-line)] bg-white/85 p-4">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h3 className="m-0 text-base font-black text-ink">Luyện tập &amp; Độ chính xác</h3>
          <p className="mt-1 mb-0 text-xs font-semibold text-text-muted">
            Tổng {practice.totalAttempts} lượt ·{" "}
            {practice.averageAccuracyPercent !== null
              ? `Độ chính xác TB ${practice.averageAccuracyPercent}%`
              : "Chưa có bài nộp để tính độ chính xác"}
          </p>
        </div>
        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-card-sm bg-mint text-success-ink">
          <BarChart3 size={18} aria-hidden="true" />
        </span>
      </div>

      <div className="grid grid-cols-3 gap-2.5">
        <div className="rounded-card-sm border border-[var(--glass-line)] bg-white p-2.5 text-center">
          <span className="block text-[11px] font-bold text-text-muted">Đã nộp</span>
          <strong className="mt-0.5 block font-display text-lg font-black text-ink">
            {practice.submittedAttempts}
          </strong>
        </div>
        <div className="rounded-card-sm border border-[var(--glass-line)] bg-white p-2.5 text-center">
          <span className="block text-[11px] font-bold text-text-muted">Đang làm</span>
          <strong className="mt-0.5 block font-display text-lg font-black text-ink">
            {practice.inProgressAttempts}
          </strong>
        </div>
        <div className="rounded-card-sm border border-[var(--glass-line)] bg-white p-2.5 text-center">
          <span className="block text-[11px] font-bold text-text-muted">Bỏ dở</span>
          <strong className="mt-0.5 block font-display text-lg font-black text-ink">
            {practice.abandonedAttempts}
          </strong>
        </div>
      </div>

      {practice.categoryBreakdown.length === 0 ? (
        <p className="mt-2 mb-0 text-[13px] font-semibold text-text-muted">
          Chưa có lượt nộp bài nào theo danh mục.
        </p>
      ) : (
        <ul className="m-0 grid list-none gap-2.5 p-0">
          {practice.categoryBreakdown.map((cat) => {
            const width = Math.max(6, Math.round((cat.submittedCount / maxCategory) * 100));
            return (
              <li key={cat.category} className="space-y-1">
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span className="font-bold text-ink">
                    {CATEGORY_LABELS[cat.category] ?? cat.category}
                  </span>
                  <strong className="text-text-muted">
                    {cat.submittedCount} lượt
                    {cat.accuracyPercent !== null ? ` · ${cat.accuracyPercent}% đúng` : ""}
                  </strong>
                </div>
                <div className="h-[7px] overflow-hidden rounded-pill bg-slate-400/20">
                  <div className="h-full rounded-pill bg-success" style={{ width: `${width}%` }} />
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </article>
  );
}
