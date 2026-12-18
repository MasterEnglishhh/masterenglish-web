"use client";

import { useCallback, useState } from "react";
import { ErrorState } from "@/components/shared/feedback/error-state";
import { EmptyState } from "@/components/shared/feedback/empty-state";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Pagination } from "@/components/ui/data-display/pagination";
import { useApiResource } from "@/hooks/use-api-resource";
import {
  fetchAdminReminderHistory,
  fetchReminderRules,
} from "../shared/notifications.api";
import {
  NotificationFiltersForm,
  typeLabels,
} from "../shared/notification-filters";
import {
  DeliveryOutcomes,
  NotificationTime,
} from "../shared/notification-details";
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
    (signal: AbortSignal) =>
      fetchAdminReminderHistory({ ...filters, size: 20 }, signal),
    [filters]
  );
  const { data, error, isLoading, reload } = useApiResource(load);
  const emails = useUserEmails(
    data?.items.filter((item) => !item.userEmail).map((item) => item.userId) ??
      []
  );
  return (
    <section
      aria-labelledby="admin-reminder-history-title"
      aria-busy={isLoading}
    >
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <h2
          id="admin-reminder-history-title"
          className="font-display text-ink m-0 text-xl font-extrabold"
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
            <ul className="mb-5 grid list-none gap-3.5 p-0">
              {data.items.map((item) => (
                <li
                  className="glass-card rounded-card-lg grid gap-3 p-5 sm:p-6"
                  key={item.notificationId}
                >
                  <div className="text-text-muted flex flex-wrap items-center gap-2 text-xs font-semibold">
                    <Badge variant="indigo">{typeLabels[item.type]}</Badge>
                    <Badge variant={item.readAt ? "neutral" : "warning"}>
                      {item.readAt ? "Đã đọc" : "Chưa đọc"}
                    </Badge>
                    <NotificationTime value={item.createdAt} />
                  </div>
                  <dl className="rounded-card-sm border-border-subtle m-0 grid grid-cols-1 gap-2.5 border bg-white/75 p-3.5 sm:grid-cols-2">
                    <div className="grid gap-0.5">
                      <dt className="text-text-muted text-xs font-bold">
                        Người dùng
                      </dt>
                      <dd className="text-ink m-0 text-sm font-extrabold break-all">
                        {item.userEmail ?? emails[item.userId] ?? item.userId}
                      </dd>
                    </div>
                    <div className="grid gap-0.5">
                      <dt className="text-text-muted text-xs font-bold">
                        Thông báo
                      </dt>
                      <dd className="text-ink m-0 text-sm font-extrabold break-all">
                        {item.notificationId}
                      </dd>
                    </div>
                    {item.reminderRuleCode && (
                      <div className="grid gap-0.5">
                        <dt className="text-text-muted text-xs font-bold">
                          Quy tắc
                        </dt>
                        <dd className="text-ink m-0 text-sm font-extrabold">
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
