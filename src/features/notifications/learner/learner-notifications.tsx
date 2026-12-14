"use client";

import { useCallback, useState } from "react";
import Link from "next/link";
import { RequireAuth } from "@/features/auth";
import { ErrorState } from "@/components/shared/feedback/error-state";
import { EmptyState } from "@/components/shared/feedback/empty-state";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import { Pagination } from "@/components/ui/data-display/pagination";
import { useApiResource } from "@/hooks/use-api-resource";
import { cn } from "@/lib/cn";
import { useLearnerNotifications } from "./use-learner-notifications";
import { fetchReminderHistory } from "../shared/notifications.api";
import {
  NotificationFiltersForm,
  typeLabels,
} from "../shared/notification-filters";
import {
  DeliveryOutcomes,
  NotificationTarget,
  NotificationTime,
} from "../shared/notification-details";
import type { NotificationFilters } from "../shared/notifications.model";

export function LearnerNotifications() {
  return (
    <RequireAuth>
      <LearnerContent />
    </RequireAuth>
  );
}
function LearnerContent() {
  const [view, setView] = useState<"feed" | "history">("feed");
  return (
    <main className="learning-content inner-page">
      <header className="mb-7 space-y-2.5">
        <span className="text-indigo-deep block text-xs font-extrabold tracking-[0.14em] uppercase">
          NHỊP HỌC CỦA BẠN
        </span>
        <h1 className="font-display text-ink m-0 text-[clamp(1.75rem,3.4vw,2.5rem)] leading-[1.15] font-black">
          Thông báo
        </h1>
        <p className="text-text-muted m-0 max-w-[62ch] font-semibold">
          Cập nhật nội dung mới và theo dõi những lời nhắc học của bạn.
        </p>
        <Link
          href="/learn/account#notification-preferences"
          className={buttonVariants({ variant: "ghost", size: "sm" })}
        >
          Tùy chọn nhận thông báo
        </Link>
      </header>
      <nav
        className="mb-6 flex flex-wrap gap-2.5"
        aria-label="Các mục thông báo"
      >
        <Button
          variant="ghost"
          className={cn(
            view === "feed" && "border-indigo bg-lavender-wash text-indigo-deep"
          )}
          aria-pressed={view === "feed"}
          onClick={() => setView("feed")}
        >
          Hộp thông báo
        </Button>
        <Button
          variant="ghost"
          className={cn(
            view === "history" &&
              "border-indigo bg-lavender-wash text-indigo-deep"
          )}
          aria-pressed={view === "history"}
          onClick={() => setView("history")}
        >
          Lịch sử nhắc học
        </Button>
      </nav>
      {view === "feed" ? <NotificationFeed /> : <LearnerReminderHistory />}
    </main>
  );
}
function NotificationFeed() {
  const [filters, setFilters] = useState<NotificationFilters>({ page: 0 });
  const {
    data,
    isLoading,
    error,
    reload,
    markRead,
    markAllRead,
    isMutating,
    actionError,
  } = useLearnerNotifications(filters);
  const busy = isLoading || isMutating;
  return (
    <section aria-labelledby="notification-feed-title" aria-busy={busy}>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <h2
          id="notification-feed-title"
          className="font-display text-ink m-0 text-xl font-extrabold"
        >
          Hộp thông báo
        </h2>
        <span role="status" className="text-text-muted text-sm font-bold">
          {isLoading
            ? "Đang cập nhật số chưa đọc..."
            : data?.count != null
              ? `${data.count} chưa đọc`
              : "Chưa tải được số chưa đọc"}
        </span>
        <div className="flex flex-wrap items-center gap-2.5">
          <Button variant="ghost" size="sm" disabled={busy} onClick={reload}>
            Tải lại
          </Button>
          <Button
            variant="primary"
            size="sm"
            disabled={busy || !data || data.count === 0}
            onClick={() => void markAllRead()}
          >
            Đánh dấu tất cả đã đọc
          </Button>
        </div>
      </div>
      <NotificationFiltersForm mode="feed" busy={busy} onApply={setFilters} />
      {error && (
        <ErrorState message={error} onRetry={reload} variant="inline" />
      )}
      {actionError && <ErrorState message={actionError} variant="inline" />}
      {isLoading ? (
        <p role="status">Đang tải thông báo...</p>
      ) : data && !error ? (
        <>
          {data.feed.items.length === 0 ? (
            <EmptyState title="Chưa có thông báo phù hợp">
              Lời nhắc và cập nhật mới sẽ xuất hiện ở đây.
            </EmptyState>
          ) : (
            <ul className="mb-5 grid list-none gap-3.5 p-0">
              {data.feed.items.map((item) => (
                <li
                  className="glass-card rounded-card-lg grid gap-2.5 p-5 sm:p-6"
                  key={item.id}
                >
                  <div className="text-text-muted flex flex-wrap items-center gap-2 text-xs font-semibold">
                    <Badge variant="indigo">{typeLabels[item.type]}</Badge>
                    <Badge variant={item.readAt ? "neutral" : "warning"}>
                      {item.readAt ? "Đã đọc" : "Chưa đọc"}
                    </Badge>
                    <NotificationTime value={item.createdAt} />
                  </div>
                  <h3 className="text-ink m-0 text-base font-extrabold">
                    {item.title}
                  </h3>
                  <p className="text-text-muted m-0 text-sm leading-relaxed">
                    {item.body}
                  </p>
                  <div className="flex flex-wrap items-center gap-2.5 pt-1">
                    <NotificationTarget targetUrl={item.targetUrl} />
                    {!item.readAt && (
                      <Button
                        variant="ghost"
                        size="sm"
                        disabled={busy}
                        onClick={() => void markRead(item.id)}
                        aria-label={`Đánh dấu đã đọc: ${item.title}`}
                      >
                        Đánh dấu đã đọc
                      </Button>
                    )}
                  </div>
                </li>
              ))}
            </ul>
          )}
          <Pagination
            page={(filters.page ?? 0) + 1}
            totalPages={data.feed.totalPages}
            hasNext={data.feed.hasNext}
            onChange={(page) =>
              setFilters((current) => ({ ...current, page: page - 1 }))
            }
            busy={busy}
            summary={`${data.feed.totalItems} thông báo`}
          />
        </>
      ) : null}
    </section>
  );
}
function LearnerReminderHistory() {
  const [filters, setFilters] = useState<NotificationFilters>({ page: 0 });
  const load = useCallback(
    (signal: AbortSignal) =>
      fetchReminderHistory({ ...filters, size: 20 }, signal),
    [filters]
  );
  const { data, isLoading, error, reload } = useApiResource(load);
  return (
    <section aria-labelledby="reminder-history-title" aria-busy={isLoading}>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <h2
          id="reminder-history-title"
          className="font-display text-ink m-0 text-xl font-extrabold"
        >
          Lịch sử nhắc học
        </h2>
        <Button variant="ghost" size="sm" disabled={isLoading} onClick={reload}>
          Tải lại lịch sử
        </Button>
      </div>
      <NotificationFiltersForm
        mode="learnerHistory"
        busy={isLoading}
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
                  className="glass-card rounded-card-lg grid gap-2.5 p-5 sm:p-6"
                  key={item.notificationId}
                >
                  <div className="text-text-muted flex flex-wrap items-center gap-2 text-xs font-semibold">
                    <Badge variant="indigo">{typeLabels[item.type]}</Badge>
                    <NotificationTime value={item.createdAt} />
                  </div>
                  <h3 className="text-ink m-0 text-base font-extrabold">
                    {item.title}
                  </h3>
                  <p className="text-text-muted m-0 text-sm leading-relaxed">
                    {item.body}
                  </p>
                  {item.ruleCode && (
                    <p className="text-text-muted m-0 text-xs font-bold">
                      Quy tắc: {item.ruleCode}
                    </p>
                  )}
                  <DeliveryOutcomes deliveries={item.deliveries} />
                  <NotificationTarget targetUrl={item.targetUrl} />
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
