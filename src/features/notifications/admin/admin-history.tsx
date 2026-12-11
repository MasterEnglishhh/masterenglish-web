"use client";

import { useCallback, useState } from "react";
import { ErrorState } from "@/components/shared/error-state";
import { EmptyState } from "@/components/shared/empty-state";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Pagination } from "@/components/ui/pagination";
import { useApiResource } from "@/hooks/use-api-resource";
import { fetchAdminReminderHistory, fetchReminderRules } from "../shared/notifications.api";
import { NotificationFiltersForm, typeLabels } from "../shared/notification-filters";
import { DeliveryOutcomes, NotificationTime } from "../shared/notification-details";
import type { NotificationFilters } from "../shared/notifications.model";
import { useUserEmails } from "./use-user-emails";

const loadRules = (signal: AbortSignal) => fetchReminderRules(signal);

export function AdminHistory({ initialUserId }: { initialUserId?: string }) {
  const [filters, setFilters] = useState<NotificationFilters>({
    page: 0,
    userId: initialUserId,
  });
  const { data: rules } = useApiResource(loadRules);
  const load = useCallback(
    (signal: AbortSignal) => fetchAdminReminderHistory({ ...filters, size: 20 }, signal),
    [filters],
  );
  const { data, error, isLoading, reload } = useApiResource(load);
  const emails = useUserEmails(
    data?.items.filter((item) => !item.userEmail).map((item) => item.userId) ?? [],
  );
  return (
    <section aria-labelledby="admin-reminder-history-title" aria-busy={isLoading}>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <h2
          id="admin-reminder-history-title"
          className="m-0 font-display text-xl font-extrabold text-ink"
        >
          Lịch sử nhắc học
        </h2>
        <Button variant="ghost" size="sm" disabled={isLoading} onClick={reload}>
          Tải lại lịch sử
        </Button>
      </div>
      <NotificationFiltersForm
        mode="adminHistory"
        busy={isLoading}
        rules={rules ?? []}
        initialUserId={initialUserId}
        onApply={setFilters}
      />
      {error && <ErrorState message={error} onRetry={reload} variant="inline" />}
      {isLoading ? (
        <p role="status">Đang tải lịch sử nhắc học...</p>
      ) : data && !error ? (
        <>
          {data.items.length === 0 ? (
            <EmptyState title="Chưa có lịch sử nhắc học phù hợp" />
          ) : (
            <ul className="mb-5 grid list-none gap-3.5 p-0">
              {data.items.map((item) => (
                <li
                  className="glass-card grid gap-3 rounded-card-lg p-5 sm:p-6"
                  key={item.notificationId}
                >
                  <div className="flex flex-wrap items-center gap-2 text-xs font-semibold text-text-muted">
                    <Badge variant="indigo">{typeLabels[item.type]}</Badge>
                    <Badge variant={item.readAt ? "neutral" : "warning"}>
                      {item.readAt ? "Đã đọc" : "Chưa đọc"}
                    </Badge>
                    <NotificationTime value={item.createdAt} />
                  </div>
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
                    {item.reminderRuleCode && (
                      <div className="grid gap-0.5">
                        <dt className="text-xs font-bold text-text-muted">Quy tắc</dt>
                        <dd className="m-0 text-sm font-extrabold text-ink">
                          {item.reminderRuleCode}
                        </dd>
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
            onChange={(page) => setFilters((current) => ({ ...current, page: page - 1 }))}
            busy={isLoading}
            summary={`${data.totalItems} lời nhắc`}
          />
        </>
      ) : null}
    </section>
  );
}
