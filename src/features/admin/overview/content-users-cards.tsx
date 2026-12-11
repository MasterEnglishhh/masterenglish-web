"use client";

import { BookOpenCheck, Users } from "lucide-react";
import {
  CONTENT_STATUS_META,
  CONTENT_TYPE_LABELS,
  ROLE_LABELS,
  USER_STATUS_LABELS,
} from "../shared/labels.model";
import type { AdminLabelCount, AdminOverviewAnalytics } from "./overview.model";

function sumCounts(items: AdminLabelCount[]): number {
  return items.reduce((acc, item) => acc + item.count, 0);
}

export function ContentBreakdownCard({ analytics }: { analytics: AdminOverviewAnalytics }) {
  const { content } = analytics;
  const totalStatuses = Math.max(1, sumCounts(content.statusBreakdown));
  const maxType = Math.max(1, ...content.typeBreakdown.map((item) => item.count));

  return (
    <article className="admin-analytics-card">
      <div className="admin-analytics-card-head">
        <div>
          <h3>Phân bố ngân hàng nội dung</h3>
          <p className="admin-analytics-sub">
            {content.totalActiveItems} đang hoạt động · {content.publishedItems} đã xuất bản ·{" "}
            {content.archivedItems} lưu trữ
          </p>
        </div>
        <span className="admin-analytics-icon tone-peach">
          <BookOpenCheck size={18} aria-hidden="true" />
        </span>
      </div>

      {content.statusBreakdown.length > 0 && (
        <>
          <div className="admin-stacked-bar" aria-hidden="true">
            {content.statusBreakdown.map((st) => {
              const meta = CONTENT_STATUS_META[st.key] ?? { label: st.key, tone: "slate" };
              const pct = Math.max(4, Math.round((st.count / totalStatuses) * 100));
              return (
                <span
                  key={st.key}
                  className={`admin-stacked-segment tone-${meta.tone}`}
                  style={{ width: `${pct}%` }}
                  title={`${meta.label}: ${st.count}`}
                />
              );
            })}
          </div>
          <div className="admin-status-chips">
            {content.statusBreakdown.map((st) => {
              const meta = CONTENT_STATUS_META[st.key] ?? { label: st.key, tone: "slate" };
              return (
                <span key={st.key} className="admin-status-chip">
                  <i className={`admin-legend-dot tone-${meta.tone}`} />
                  {meta.label}: <strong>{st.count}</strong>
                </span>
              );
            })}
          </div>
        </>
      )}

      {content.typeBreakdown.length === 0 ? (
        <p className="admin-analytics-empty">Chưa có học liệu trong hệ thống.</p>
      ) : (
        <ul className="admin-breakdown-list">
          {content.typeBreakdown.map((item) => {
            const width = Math.max(6, Math.round((item.count / maxType) * 100));
            return (
              <li key={item.key} className="admin-breakdown-row">
                <div className="admin-breakdown-meta">
                  <span>{CONTENT_TYPE_LABELS[item.key] ?? item.key}</span>
                  <strong>{item.count}</strong>
                </div>
                <div className="admin-breakdown-track">
                  <div className="admin-breakdown-fill is-indigo" style={{ width: `${width}%` }} />
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </article>
  );
}

export function UsersBreakdownCard({ analytics }: { analytics: AdminOverviewAnalytics }) {
  const { users } = analytics;
  const maxRole = Math.max(1, ...users.roleBreakdown.map((r) => r.count));
  const totalUsers = Math.max(1, sumCounts(users.statusBreakdown));

  return (
    <article className="admin-analytics-card">
      <div className="admin-analytics-card-head">
        <div>
          <h3>Cơ cấu người dùng</h3>
          <p className="admin-analytics-sub">
            Phân bổ trạng thái tài khoản &amp; nhóm vai trò hệ thống
          </p>
        </div>
        <span className="admin-analytics-icon">
          <Users size={18} aria-hidden="true" />
        </span>
      </div>

      <div className="admin-split-columns">
        <div>
          <h4 className="admin-mini-heading">Trạng thái tài khoản</h4>
          <ul className="admin-breakdown-list">
            {users.statusBreakdown.map((st) => {
              const pct = Math.max(6, Math.round((st.count / totalUsers) * 100));
              return (
                <li key={st.key} className="admin-breakdown-row">
                  <div className="admin-breakdown-meta">
                    <span>{USER_STATUS_LABELS[st.key] ?? st.key}</span>
                    <strong>{st.count}</strong>
                  </div>
                  <div className="admin-breakdown-track">
                    <div className="admin-breakdown-fill is-mint" style={{ width: `${pct}%` }} />
                  </div>
                </li>
              );
            })}
          </ul>
        </div>

        <div>
          <h4 className="admin-mini-heading">Phân bổ vai trò</h4>
          <ul className="admin-breakdown-list">
            {users.roleBreakdown.map((role) => {
              const pct = Math.max(6, Math.round((role.count / maxRole) * 100));
              return (
                <li key={role.key} className="admin-breakdown-row">
                  <div className="admin-breakdown-meta">
                    <span>{ROLE_LABELS[role.key] ?? role.key}</span>
                    <strong>{role.count}</strong>
                  </div>
                  <div className="admin-breakdown-track">
                    <div className="admin-breakdown-fill is-indigo" style={{ width: `${pct}%` }} />
                  </div>
                </li>
              );
            })}
          </ul>
        </div>
      </div>
    </article>
  );
}
