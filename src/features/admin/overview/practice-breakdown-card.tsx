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
    ...practice.categoryBreakdown.map((item) => item.submittedCount)
  );

  return (
    <article className="admin-analytics-card">
      <div className="admin-analytics-card-head">
        <div>
          <h3>Luyện tập &amp; Độ chính xác</h3>
          <p className="admin-analytics-sub">
            Tổng {practice.totalAttempts} lượt ·{" "}
            {practice.averageAccuracyPercent !== null
              ? `Độ chính xác TB ${practice.averageAccuracyPercent}%`
              : "Chưa có bài nộp để tính độ chính xác"}
          </p>
        </div>
        <span className="admin-analytics-icon tone-mint">
          <BarChart3 size={18} aria-hidden="true" />
        </span>
      </div>

      <div className="admin-stat-pills">
        <div className="admin-stat-pill">
          <span>Đã nộp</span>
          <strong>{practice.submittedAttempts}</strong>
        </div>
        <div className="admin-stat-pill">
          <span>Đang làm</span>
          <strong>{practice.inProgressAttempts}</strong>
        </div>
        <div className="admin-stat-pill">
          <span>Bỏ dở</span>
          <strong>{practice.abandonedAttempts}</strong>
        </div>
      </div>

      {practice.categoryBreakdown.length === 0 ? (
        <p className="admin-analytics-empty">Chưa có lượt nộp bài nào theo danh mục.</p>
      ) : (
        <ul className="admin-breakdown-list">
          {practice.categoryBreakdown.map((cat) => {
            const width = Math.max(6, Math.round((cat.submittedCount / maxCategory) * 100));
            return (
              <li key={cat.category} className="admin-breakdown-row">
                <div className="admin-breakdown-meta">
                  <span>{CATEGORY_LABELS[cat.category] ?? cat.category}</span>
                  <strong>
                    {cat.submittedCount} lượt
                    {cat.accuracyPercent !== null ? ` · ${cat.accuracyPercent}% đúng` : ""}
                  </strong>
                </div>
                <div className="admin-breakdown-track">
                  <div className="admin-breakdown-fill is-mint" style={{ width: `${width}%` }} />
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </article>
  );
}
