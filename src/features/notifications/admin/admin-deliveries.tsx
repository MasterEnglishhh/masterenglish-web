"use client";

import { useCallback, useState } from "react";
import { ErrorState } from "@/components/shared/error-state";
import { EmptyState } from "@/components/shared/empty-state";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Pagination } from "@/components/ui/pagination";
import { useApiResource } from "@/hooks/use-api-resource";
import { fetchAdminDeliveries } from "../shared/notifications.api";
import {
  NotificationFiltersForm,
  channelLabels,
  statusLabels,
  typeLabels,
} from "../shared/notification-filters";
import { NotificationTime } from "../shared/notification-details";
import type { NotificationFilters } from "../shared/notifications.model";
import { useUserEmails } from "./use-user-emails";

const DELIVERY_STATUS_VARIANT: Record<string, "success" | "danger" | "warning" | "neutral"> = {
  SENT: "success",
  FAILED: "danger",
  PROCESSING: "warning",
  PENDING: "neutral",
};

export function AdminDeliveries() {
  const [filters, setFilters] = useState<NotificationFilters>({ page: 0 });
  const load = useCallback(
    (signal: AbortSignal) => fetchAdminDeliveries({ ...filters, size: 20 }, signal),
    [filters],
  );
  const { data, error, isLoading, reload } = useApiResource(load);
  const emails = useUserEmails(
    data?.items.filter((item) => !item.userEmail).map((item) => item.userId) ?? [],
  );
  return (
    <section aria-labelledby="admin-deliveries-title" aria-busy={isLoading}>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <h2 id="admin-deliveries-title" className="m-0 font-display text-xl font-extrabold text-ink">
          Các lần gửi
        </h2>
        <Button variant="ghost" size="sm" disabled={isLoading} onClick={reload}>
          Tải lại các lần gửi
        </Button>
      </div>
      <NotificationFiltersForm mode="deliveries" busy={isLoading} onApply={setFilters} />
      {error && <ErrorState message={error} onRetry={reload} variant="inline" />}
      {isLoading ? (
        <p role="status">Đang tải các lần gửi...</p>
      ) : data && !error ? (
        <>
          {data.items.length === 0 ? (
            <EmptyState title="Chưa có lần gửi phù hợp" />
          ) : (
            <ul className="mb-5 grid list-none gap-3.5 p-0">
              {data.items.map((item) => (
                <li className="glass-card grid gap-3 rounded-card-lg p-5 sm:p-6" key={item.id}>
                  <div className="flex flex-wrap items-center gap-2 text-xs font-semibold">
                    <Badge variant="indigo">{typeLabels[item.type]}</Badge>
                    <Badge variant={DELIVERY_STATUS_VARIANT[item.status] ?? "neutral"}>
                      {statusLabels[item.status]}
                    </Badge>
                    <Badge variant="neutral">{channelLabels[item.channel]}</Badge>
                  </div>
                  <h3 className="m-0 text-base font-extrabold text-ink">
                    {item.attemptCount} lần thử
                  </h3>
                  <dl className="m-0 grid grid-cols-1 gap-2.5 rounded-card-sm border border-border-subtle bg-white/75 p-3.5 sm:grid-cols-2">
                    <div className="grid gap-0.5">
                      <dt className="text-xs font-bold text-text-muted">Người dùng</dt>
                      <dd className="m-0 break-all text-sm font-extrabold text-ink">
                        {item.userEmail ?? emails[item.userId] ?? item.userId}
                      </dd>
                    </div>
                    <div className="grid gap-0.5">
                      <dt className="text-xs font-bold text-text-muted">Thông báo</dt>
                      <dd className="m-0 break-all text-sm font-extrabold text-ink">
                        {item.notificationId}
                      </dd>
                    </div>
                    <div className="grid gap-0.5">
                      <dt className="text-xs font-bold text-text-muted">Mã lần gửi</dt>
                      <dd className="m-0 break-all text-sm font-extrabold text-ink">{item.id}</dd>
                    </div>
                    <div className="grid gap-0.5">
                      <dt className="text-xs font-bold text-text-muted">Tạo lúc</dt>
                      <dd className="m-0 text-sm font-extrabold text-ink">
                        <NotificationTime value={item.createdAt} />
                      </dd>
                    </div>
                    <div className="grid gap-0.5">
                      <dt className="text-xs font-bold text-text-muted">Cập nhật lúc</dt>
                      <dd className="m-0 text-sm font-extrabold text-ink">
                        <NotificationTime value={item.updatedAt} />
                      </dd>
                    </div>
                  </dl>
                  {item.lastFailureCode && (
                    <p className="m-0 text-sm font-semibold text-danger-ink">
                      Mã lỗi: {item.lastFailureCode}
                    </p>
                  )}
                  {item.nextRetryAt && (
                    <p className="m-0 text-sm text-text-muted">
                      Thử lại dự kiến: <NotificationTime value={item.nextRetryAt} />
                    </p>
                  )}
                  {item.sentAt && (
                    <p className="m-0 text-sm text-text-muted">
                      Đã gửi: <NotificationTime value={item.sentAt} />
                    </p>
                  )}
                  {item.finishedAt && (
                    <p className="m-0 text-sm text-text-muted">
                      Kết thúc: <NotificationTime value={item.finishedAt} />
                    </p>
                  )}
                  {item.providerMessageId && (
                    <p className="m-0 break-all text-xs font-semibold text-text-muted">
                      Mã nhà cung cấp: {item.providerMessageId}
                    </p>
                  )}
                </li>
              ))}
            </ul>
          )}
          <Pagination
            page={(filters.page ?? 0) + 1}
            totalPages={data.totalPages}
            hasNext={data.hasNext}
            onChange={(page) => setFilters((current) => ({ ...current, page: page - 1 }))}
            busy={isLoading}
            summary={`${data.totalItems} lần gửi`}
          />
        </>
      ) : null}
    </section>
  );
}
