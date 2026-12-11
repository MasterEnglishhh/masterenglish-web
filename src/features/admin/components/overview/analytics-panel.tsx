"use client";

import { Activity, BarChart3, BookOpenCheck, Users } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import type { OverviewAnalyticsDays } from "../../hooks/use-admin-overview";
import type { AdminLabelCount, AdminOverviewAnalytics } from "../../types/admin";

const PERIOD_OPTIONS: readonly OverviewAnalyticsDays[] = [7, 14, 30];

const CONTENT_TYPE_LABELS: Record<string, string> = {
  WORD: "Từ vựng",
  DECK: "Bộ thẻ",
  GRAMMAR_TOPIC: "Chủ điểm ngữ pháp",
  GRAMMAR_LESSON: "Bài học ngữ pháp",
  QUESTION: "Câu hỏi lẻ",
  QUESTION_GROUP: "Nhóm câu hỏi",
  PRACTICE_SET: "Bộ đề luyện tập",
};

const CONTENT_STATUS_LABELS: Record<string, { label: string; tone: string }> = {
  PUBLISHED: { label: "Đã xuất bản", tone: "mint" },
  IN_REVIEW: { label: "Chờ duyệt", tone: "amber" },
  DRAFT: { label: "Bản nháp", tone: "lavender" },
  REJECTED: { label: "Từ chối", tone: "rose" },
  ARCHIVED: { label: "Lưu trữ", tone: "slate" },
};

const USER_STATUS_LABELS: Record<string, string> = {
  ACTIVE: "Hoạt động",
  PENDING_VERIFICATION: "Chờ xác minh",
  LOCKED: "Đang khóa",
  DISABLED: "Vô hiệu hóa",
};

const ROLE_LABELS: Record<string, string> = {
  LEARNER: "Học viên",
  CONTENT_ADMIN: "Quản trị nội dung",
  SYSTEM_ADMIN: "Quản trị hệ thống",
};

const CATEGORY_LABELS: Record<string, string> = {
  TOEIC: "TOEIC",
  GRAMMAR: "Ngữ pháp",
  VOCABULARY: "Từ vựng",
};

function formatShortDate(isoDate: string): string {
  const parts = isoDate.split("-");
  if (parts.length !== 3) return isoDate;
  return `${Number(parts[2])}/${Number(parts[1])}`;
}

function sumCounts(items: AdminLabelCount[]): number {
  return items.reduce((acc, item) => acc + item.count, 0);
}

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
        <p className="admin-description">
          Chưa có dữ liệu phân tích để hiển thị.
        </p>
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

function DailyTrendCard({ analytics }: { analytics: AdminOverviewAnalytics }) {
  const registrations = analytics.users.dailyRegistrations;
  const attempts = analytics.practice.dailyAttempts;
  const attemptByDate = new Map(attempts.map((d) => [d.date, d.submittedCount]));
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
    <article className="admin-analytics-card">
      <div className="admin-analytics-card-head">
        <div>
          <h3>Xu hướng theo ngày ({analytics.periodDays} ngày)</h3>
          <p className="admin-analytics-sub">
            {analytics.users.newUsersInPeriod} đăng ký mới ·{" "}
            {totalAttemptsInPeriod} lượt nộp bài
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

function PracticeBreakdownCard({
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
        <p className="admin-analytics-empty">
          Chưa có lượt nộp bài nào theo danh mục.
        </p>
      ) : (
        <ul className="admin-breakdown-list">
          {practice.categoryBreakdown.map((cat) => {
            const width = Math.max(
              6,
              Math.round((cat.submittedCount / maxCategory) * 100)
            );
            return (
              <li key={cat.category} className="admin-breakdown-row">
                <div className="admin-breakdown-meta">
                  <span>{CATEGORY_LABELS[cat.category] ?? cat.category}</span>
                  <strong>
                    {cat.submittedCount} lượt
                    {cat.accuracyPercent !== null
                      ? ` · ${cat.accuracyPercent}% đúng`
                      : ""}
                  </strong>
                </div>
                <div className="admin-breakdown-track">
                  <div
                    className="admin-breakdown-fill is-mint"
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

function ContentBreakdownCard({
  analytics,
}: {
  analytics: AdminOverviewAnalytics;
}) {
  const { content } = analytics;
  const totalStatuses = Math.max(1, sumCounts(content.statusBreakdown));
  const maxType = Math.max(
    1,
    ...content.typeBreakdown.map((item) => item.count)
  );

  return (
    <article className="admin-analytics-card">
      <div className="admin-analytics-card-head">
        <div>
          <h3>Phân bố ngân hàng nội dung</h3>
          <p className="admin-analytics-sub">
            {content.totalActiveItems} đang hoạt động · {content.publishedItems}{" "}
            đã xuất bản · {content.archivedItems} lưu trữ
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
              const meta = CONTENT_STATUS_LABELS[st.key] ?? {
                label: st.key,
                tone: "slate",
              };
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
              const meta = CONTENT_STATUS_LABELS[st.key] ?? {
                label: st.key,
                tone: "slate",
              };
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
                  <div
                    className="admin-breakdown-fill is-indigo"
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

function UsersBreakdownCard({
  analytics,
}: {
  analytics: AdminOverviewAnalytics;
}) {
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
                    <div
                      className="admin-breakdown-fill is-mint"
                      style={{ width: `${pct}%` }}
                    />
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
                    <div
                      className="admin-breakdown-fill is-indigo"
                      style={{ width: `${pct}%` }}
                    />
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
