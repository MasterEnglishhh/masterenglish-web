"use client";

import { useCallback, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useAuthSession } from "@/features/auth";
import { ErrorState } from "@/components/shared/error-state";
import { EmptyState } from "@/components/shared/empty-state";
import { Pagination } from "@/components/ui/pagination";
import { useApiResource } from "@/hooks/use-api-resource";
import { isUuid } from "@/lib/http/api-validation";
import { useUserEmails } from "./use-user-emails";
import {
  fetchAdminDeliveries,
  fetchAdminReminderHistory,
  fetchReminderRules,
} from "../shared/notifications.api";
import {
  NotificationFiltersForm,
  channelLabels,
  statusLabels,
  typeLabels,
} from "../shared/notification-filters";
import { DeliveryOutcomes, NotificationTime } from "../shared/notification-details";
import { ReminderRules } from "./reminder-rules";
import { AdminQuota } from "./quota-policy";
import type { NotificationFilters } from "../shared/notifications.model";
import "../styles/notifications.css";

export function AdminNotifications() {
  const { user, isLoading, error, refreshSession } = useAuthSession();
  if (isLoading)
    return <p role="status">Đang kiểm tra quyền quản trị thông báo...</p>;
  if (error) return <ErrorState message={error} onRetry={refreshSession} />;
  if (!user?.roles.includes("SYSTEM_ADMIN")) {
    const backHref = user?.roles.includes("CONTENT_ADMIN") ? "/admin/content" : "/learn";
    const backLabel = user?.roles.includes("CONTENT_ADMIN") ? "Về Quản trị nội dung" : "Về trang học";
    return (
      <div className="glass-card notification-card" role="alert">
        <h1>Quản trị thông báo</h1>
        <p>Chỉ tài khoản có quyền SYSTEM_ADMIN được truy cập chức năng này.</p>
        <Link href={backHref} className="btn-primary btn-sm">
          {backLabel}
        </Link>
      </div>
    );
  }
  return <AdminContent key={user.id} />;
}
const loadRules = (signal: AbortSignal) => fetchReminderRules(signal);

function AdminContent() {
  const requested = useSearchParams().get("userId");
  const userId = requested && isUuid(requested) ? requested : undefined;
  const [view, setView] = useState<"deliveries" | "rules" | "history" | "quota">(
    userId ? "history" : "deliveries"
  );
  return (
    <div className="notification-page">
      <Link
        href="/admin/users"
        className="inline-flex min-h-11 items-center gap-1.5 rounded-pill px-3.5 text-sm font-extrabold text-text-muted transition-colors hover:bg-lavender hover:text-indigo-deep"
      >
        ← Về Quản trị người dùng
      </Link>
      <header className="mb-7">
        <span className="mb-2 block text-xs font-extrabold tracking-[0.14em] text-indigo-deep uppercase">
          GIÁM SÁT & NHẮC HỌC
        </span>
        <h1 className="mt-0 mb-2.5 font-display text-[clamp(1.75rem,3.4vw,2.5rem)] font-black leading-[1.15] text-ink">
          Quản trị <em className="italic text-indigo">thông báo</em>
        </h1>
        <p className="m-0 max-w-[62ch] font-semibold text-text-muted">
          Theo dõi các lần gửi, điều chỉnh quy tắc và tra cứu lịch sử nhắc học.
        </p>
      </header>
      <nav
        className="notification-tabs"
        aria-label="Các mục quản trị thông báo"
      >
        <button
          type="button"
          className="btn-ghost"
          aria-pressed={view === "deliveries"}
          onClick={() => setView("deliveries")}
        >
          Các lần gửi
        </button>
        <button
          type="button"
          className="btn-ghost"
          aria-pressed={view === "rules"}
          onClick={() => setView("rules")}
        >
          Quy tắc
        </button>
        <button
          type="button"
          className="btn-ghost"
          aria-pressed={view === "history"}
          onClick={() => setView("history")}
        >
          Lịch sử nhắc học
        </button>
        <button
          type="button"
          className="btn-ghost"
          aria-pressed={view === "quota"}
          onClick={() => setView("quota")}
        >
          Hạn mức
        </button>
      </nav>
      {view === "deliveries" ? (
        <AdminDeliveries />
      ) : view === "rules" ? (
        <ReminderRules />
      ) : view === "quota" ? (
        <AdminQuota />
      ) : (
        <AdminHistory initialUserId={userId} />
      )}
    </div>
  );
}

function AdminDeliveries() {
  const [filters, setFilters] = useState<NotificationFilters>({ page: 0 });
  const load = useCallback(
    (signal: AbortSignal) =>
      fetchAdminDeliveries({ ...filters, size: 20 }, signal),
    [filters]
  );
  const { data, error, isLoading, reload } = useApiResource(load);
  const emails = useUserEmails(
    data?.items.filter((item) => !item.userEmail).map((item) => item.userId) ?? []
  );
  return (
    <section aria-labelledby="admin-deliveries-title" aria-busy={isLoading}>
      <div className="notification-toolbar">
        <h2 id="admin-deliveries-title">Các lần gửi</h2>
        <button
          type="button"
          className="btn-ghost btn-sm"
          disabled={isLoading}
          onClick={reload}
        >
          Tải lại các lần gửi
        </button>
      </div>
      <NotificationFiltersForm
        mode="deliveries"
        busy={isLoading}
        onApply={setFilters}
      />
      {error && (
        <ErrorState message={error} onRetry={reload} variant="inline" />
      )}
      {isLoading ? (
        <p role="status">Đang tải các lần gửi...</p>
      ) : data && !error ? (
        <>
          {data.items.length === 0 ? (
            <EmptyState title="Chưa có lần gửi phù hợp" />
          ) : (
            <ul className="notification-list">
              {data.items.map((item) => (
                <li className="glass-card notification-card" key={item.id}>
                  <div className="notification-meta">
                    <span>{typeLabels[item.type]}</span>
                    <strong>{statusLabels[item.status]}</strong>
                    <span>{channelLabels[item.channel]}</span>
                  </div>
                  <h3>{item.attemptCount} lần thử</h3>
                  <dl className="notification-facts">
                    <div>
                      <dt>Người dùng</dt>
                      <dd>{item.userEmail ?? emails[item.userId] ?? item.userId}</dd>
                    </div>
                    <div>
                      <dt>Thông báo</dt>
                      <dd>{item.notificationId}</dd>
                    </div>
                    <div>
                      <dt>Mã lần gửi</dt>
                      <dd>{item.id}</dd>
                    </div>
                    <div>
                      <dt>Tạo lúc</dt>
                      <dd>
                        <NotificationTime value={item.createdAt} />
                      </dd>
                    </div>
                    <div>
                      <dt>Cập nhật lúc</dt>
                      <dd>
                        <NotificationTime value={item.updatedAt} />
                      </dd>
                    </div>
                  </dl>
                  {item.lastFailureCode && (
                    <p>Mã lỗi: {item.lastFailureCode}</p>
                  )}
                  {item.nextRetryAt && (
                    <p>
                      Thử lại dự kiến:{" "}
                      <NotificationTime value={item.nextRetryAt} />
                    </p>
                  )}
                  {item.sentAt && (
                    <p>
                      Đã gửi: <NotificationTime value={item.sentAt} />
                    </p>
                  )}
                  {item.finishedAt && (
                    <p>
                      Kết thúc: <NotificationTime value={item.finishedAt} />
                    </p>
                  )}
                  {item.providerMessageId && (
                    <p>Mã nhà cung cấp: {item.providerMessageId}</p>
                  )}
                </li>
              ))}
            </ul>
          )}
          <Pagination
            page={(filters.page ?? 0) + 1}
            totalPages={data.totalPages}
            hasNext={data.hasNext}
            onChange={(page) =>
              setFilters((current) => ({ ...current, page: page - 1 }))
            }
            busy={isLoading}
            summary={`${data.totalItems} lần gửi`}
          />
        </>
      ) : null}
    </section>
  );
}

function AdminHistory({ initialUserId }: { initialUserId?: string }) {
  const [filters, setFilters] = useState<NotificationFilters>({
    page: 0,
    userId: initialUserId,
  });
  const { data: rules } = useApiResource(loadRules);
  const load = useCallback(
    (signal: AbortSignal) =>
      fetchAdminReminderHistory({ ...filters, size: 20 }, signal),
    [filters]
  );
  const { data, error, isLoading, reload } = useApiResource(load);
  const emails = useUserEmails(
    data?.items.filter((item) => !item.userEmail).map((item) => item.userId) ?? []
  );
  return (
    <section
      aria-labelledby="admin-reminder-history-title"
      aria-busy={isLoading}
    >
      <div className="notification-toolbar">
        <h2 id="admin-reminder-history-title">Lịch sử nhắc học</h2>
        <button
          type="button"
          className="btn-ghost btn-sm"
          disabled={isLoading}
          onClick={reload}
        >
          Tải lại lịch sử
        </button>
      </div>
      <NotificationFiltersForm
        mode="adminHistory"
        busy={isLoading}
        rules={rules ?? []}
        initialUserId={initialUserId}
        onApply={setFilters}
      />
      {error && (
        <ErrorState message={error} onRetry={reload} variant="inline" />
      )}
      {isLoading ? (
        <p role="status">Đang tải lịch sử nhắc học...</p>
      ) : data && !error ? (
        <>
          {data.items.length === 0 ? (
            <EmptyState title="Chưa có lịch sử nhắc học phù hợp" />
          ) : (
            <ul className="notification-list">
              {data.items.map((item) => (
                <li
                  className="glass-card notification-card"
                  key={item.notificationId}
                >
                  <div className="notification-meta">
                    <strong>{typeLabels[item.type]}</strong>
                    <span>{item.readAt ? "Đã đọc" : "Chưa đọc"}</span>
                    <NotificationTime value={item.createdAt} />
                  </div>
                  <dl className="notification-facts">
                    <div>
                      <dt>Người dùng</dt>
                      <dd>{item.userEmail ?? emails[item.userId] ?? item.userId}</dd>
                    </div>
                    <div>
                      <dt>Thông báo</dt>
                      <dd>{item.notificationId}</dd>
                    </div>
                    {item.reminderRuleCode && (
                      <div>
                        <dt>Quy tắc</dt>
                        <dd>{item.reminderRuleCode}</dd>
                      </div>
                    )}
                  </dl>
                  <DeliveryOutcomes deliveries={item.deliveries} />
                </li>
              ))}
            </ul>
          )}
          <Pagination
            page={(filters.page ?? 0) + 1}
            totalPages={data.totalPages}
            hasNext={data.hasNext}
            onChange={(page) =>
              setFilters((current) => ({ ...current, page: page - 1 }))
            }
            busy={isLoading}
            summary={`${data.totalItems} lời nhắc`}
          />
        </>
      ) : null}
    </section>
  );
}
