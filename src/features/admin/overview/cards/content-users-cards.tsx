"use client";

import { BookOpenCheck, Users } from "lucide-react";
import {
  CONTENT_STATUS_META,
  CONTENT_TYPE_LABELS,
  ROLE_LABELS,
  USER_STATUS_LABELS,
} from "../../shared/labels.model";
import type {
  AdminLabelCount,
  AdminOverviewAnalytics,
} from "../overview.model";

const TONE_BG: Record<string, string> = {
  lavender: "bg-indigo",
  mint: "bg-success",
  amber: "bg-[#c97a00]",
  rose: "bg-danger",
  slate: "bg-slate-500",
};

function sumCounts(items: AdminLabelCount[]): number {
  return items.reduce((acc, item) => acc + item.count, 0);
}

export function ContentBreakdownCard({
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
    <article className="rounded-card-md flex flex-col gap-3.5 border border-[var(--glass-line)] bg-white/85 p-4">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h3 className="text-ink m-0 text-base font-black">
            Phân bố ngân hàng nội dung
          </h3>
          <p className="text-text-muted mt-1 mb-0 text-xs font-semibold">
            {content.totalActiveItems} đang hoạt động · {content.publishedItems}{" "}
            đã xuất bản · {content.archivedItems} lưu trữ
          </p>
        </div>
        <span className="rounded-card-sm flex h-9 w-9 shrink-0 items-center justify-center bg-[var(--peach)] text-[#8a4b1e]">
          <BookOpenCheck size={18} aria-hidden="true" />
        </span>
      </div>

      {content.statusBreakdown.length > 0 && (
        <>
          <div
            className="rounded-pill flex h-2.5 gap-0.5 overflow-hidden bg-slate-400/20"
            aria-hidden="true"
          >
            {content.statusBreakdown.map((st) => {
              const meta = CONTENT_STATUS_META[st.key] ?? {
                label: st.key,
                tone: "slate",
              };
              const pct = Math.max(
                4,
                Math.round((st.count / totalStatuses) * 100)
              );
              return (
                <span
                  key={st.key}
                  className={`h-full ${TONE_BG[meta.tone] ?? "bg-slate-500"}`}
                  style={{ width: `${pct}%` }}
                  title={`${meta.label}: ${st.count}`}
                />
              );
            })}
          </div>
          <div className="text-text-muted flex flex-wrap gap-x-3.5 gap-y-2 text-xs">
            {content.statusBreakdown.map((st) => {
              const meta = CONTENT_STATUS_META[st.key] ?? {
                label: st.key,
                tone: "slate",
              };
              return (
                <span
                  key={st.key}
                  className="inline-flex items-center gap-1.5 font-semibold"
                >
                  <i
                    className={`inline-block h-2.5 w-2.5 rounded-full not-italic ${TONE_BG[meta.tone] ?? "bg-slate-500"}`}
                  />
                  {meta.label}: <strong className="text-ink">{st.count}</strong>
                </span>
              );
            })}
          </div>
        </>
      )}

      {content.typeBreakdown.length === 0 ? (
        <p className="text-text-muted mt-2 mb-0 text-[13px] font-semibold">
          Chưa có học liệu trong hệ thống.
        </p>
      ) : (
        <ul className="m-0 grid list-none gap-2.5 p-0">
          {content.typeBreakdown.map((item) => {
            const width = Math.max(6, Math.round((item.count / maxType) * 100));
            return (
              <li key={item.key} className="space-y-1">
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span className="text-ink font-bold">
                    {CONTENT_TYPE_LABELS[item.key] ?? item.key}
                  </span>
                  <strong className="text-text-muted">{item.count}</strong>
                </div>
                <div className="rounded-pill h-[7px] overflow-hidden bg-slate-400/20">
                  <div
                    className="rounded-pill bg-indigo h-full"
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

export function UsersBreakdownCard({
  analytics,
}: {
  analytics: AdminOverviewAnalytics;
}) {
  const { users } = analytics;
  const maxRole = Math.max(1, ...users.roleBreakdown.map((r) => r.count));
  const totalUsers = Math.max(1, sumCounts(users.statusBreakdown));

  return (
    <article className="rounded-card-md flex flex-col gap-3.5 border border-[var(--glass-line)] bg-white/85 p-4">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h3 className="text-ink m-0 text-base font-black">
            Cơ cấu người dùng
          </h3>
          <p className="text-text-muted mt-1 mb-0 text-xs font-semibold">
            Phân bổ trạng thái tài khoản &amp; nhóm vai trò hệ thống
          </p>
        </div>
        <span className="rounded-card-sm bg-lavender text-indigo-deep flex h-9 w-9 shrink-0 items-center justify-center">
          <Users size={18} aria-hidden="true" />
        </span>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <h4 className="text-text-muted mt-0 mb-2 text-xs font-extrabold tracking-wide uppercase">
            Trạng thái tài khoản
          </h4>
          <ul className="m-0 grid list-none gap-2.5 p-0">
            {users.statusBreakdown.map((st) => {
              const pct = Math.max(
                6,
                Math.round((st.count / totalUsers) * 100)
              );
              return (
                <li key={st.key} className="space-y-1">
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="text-ink font-bold">
                      {USER_STATUS_LABELS[st.key] ?? st.key}
                    </span>
                    <strong className="text-text-muted">{st.count}</strong>
                  </div>
                  <div className="rounded-pill h-[7px] overflow-hidden bg-slate-400/20">
                    <div
                      className="rounded-pill bg-success h-full"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </li>
              );
            })}
          </ul>
        </div>

        <div>
          <h4 className="text-text-muted mt-0 mb-2 text-xs font-extrabold tracking-wide uppercase">
            Phân bổ vai trò
          </h4>
          <ul className="m-0 grid list-none gap-2.5 p-0">
            {users.roleBreakdown.map((role) => {
              const pct = Math.max(6, Math.round((role.count / maxRole) * 100));
              return (
                <li key={role.key} className="space-y-1">
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="text-ink font-bold">
                      {ROLE_LABELS[role.key] ?? role.key}
                    </span>
                    <strong className="text-text-muted">{role.count}</strong>
                  </div>
                  <div className="rounded-pill h-[7px] overflow-hidden bg-slate-400/20">
                    <div
                      className="rounded-pill bg-indigo h-full"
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
