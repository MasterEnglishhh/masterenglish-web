import assert from "node:assert/strict";
import { act, renderHook, waitFor } from "@testing-library/react";
import { beforeEach, describe, it, vi } from "vitest";
import type { PageResponse } from "@/lib/http/http";
import type { ApiResult } from "@/lib/http/result";
import type {
  NotificationFilters,
  NotificationItem,
} from "../shared/notifications.model";
import { useLearnerNotifications } from "./use-learner-notifications";

const ok = <T>(data: T): ApiResult<T> => ({ ok: true, data });
const failed = <T>(): ApiResult<T> => ({
  ok: false,
  error: {
    code: "SERVER_ERROR",
    message: "Không tải được thông báo.",
    status: 500,
    retryable: true,
  },
});

const page: PageResponse<NotificationItem> = {
  items: [],
  page: 0,
  size: 20,
  totalItems: 0,
  totalPages: 0,
  hasNext: false,
};

let fetchNotificationsHandler: (
  filters: NotificationFilters,
  signal?: AbortSignal
) => Promise<ApiResult<PageResponse<NotificationItem>>>;
let fetchUnreadCountHandler: (
  signal?: AbortSignal
) => Promise<ApiResult<{ count: number }>>;
let markReadHandler: (
  id: string,
  signal?: AbortSignal
) => Promise<ApiResult<void>>;
let markAllReadHandler: (signal?: AbortSignal) => Promise<ApiResult<void>>;

vi.mock("../shared/notifications.api", () => ({
  fetchNotifications: (filters: NotificationFilters, signal?: AbortSignal) =>
    fetchNotificationsHandler(filters, signal),
  fetchUnreadCount: (signal?: AbortSignal) => fetchUnreadCountHandler(signal),
  markNotificationRead: (id: string, signal?: AbortSignal) =>
    markReadHandler(id, signal),
  markAllNotificationsRead: (signal?: AbortSignal) =>
    markAllReadHandler(signal),
}));

describe("useLearnerNotifications", () => {
  beforeEach(() => {
    fetchNotificationsHandler = async () => ok(page);
    fetchUnreadCountHandler = async () => ok({ count: 3 });
    markReadHandler = async () => ok(undefined);
    markAllReadHandler = async () => ok(undefined);
  });

  it("feed shows a load failure and retries both feed and unread count", async () => {
    let calls = 0;
    fetchNotificationsHandler = async () =>
      ++calls === 1 ? failed() : ok(page);
    const { result } = renderHook(() => useLearnerNotifications({}));

    await waitFor(() => assert.equal(result.current.isLoading, false));
    assert.equal(result.current.data, null);
    assert.match(result.current.error ?? "", /Không tải/);

    await act(async () => result.current.reload());
    await waitFor(() => assert.equal(result.current.isLoading, false));
    assert.deepEqual(result.current.data, { feed: page, count: 3 });
  });

  it("mark read is submitted once while busy and keeps confirmed unread count on failure", async () => {
    let finish!: (value: ApiResult<void>) => void;
    let sends = 0;
    markReadHandler = () => {
      sends += 1;
      return new Promise((resolve) => {
        finish = resolve;
      });
    };

    const { result } = renderHook(() => useLearnerNotifications({}));
    await waitFor(() => assert.equal(result.current.isLoading, false));

    let first!: Promise<boolean>;
    await act(async () => {
      first = result.current.markRead("id");
      assert.equal(await result.current.markRead("id"), false);
    });
    assert.equal(result.current.isMutating, true);

    await act(async () => {
      finish(failed());
      await first;
    });
    assert.equal(sends, 1);
    assert.equal(result.current.data?.count, 3);
    assert.match(result.current.actionError ?? "", /Không tải/);
    assert.equal(result.current.isMutating, false);
  });

  it("mark all read refreshes the authoritative feed and unread count", async () => {
    let count = 3;
    fetchUnreadCountHandler = async () => ok({ count });
    markAllReadHandler = async () => {
      count = 0;
      return ok(undefined);
    };

    const { result } = renderHook(() => useLearnerNotifications({}));
    await waitFor(() => assert.equal(result.current.isLoading, false));

    await act(async () => {
      assert.equal(await result.current.markAllRead(), true);
    });
    await waitFor(() => assert.equal(result.current.data?.count, 0));
  });

  it("filter changes ignore an older feed response even when transport completes after abort", async () => {
    let finish!: (value: ApiResult<PageResponse<NotificationItem>>) => void;
    fetchNotificationsHandler = (filters) =>
      filters.page === 0
        ? new Promise((resolve) => {
            finish = resolve;
          })
        : Promise.resolve(ok({ ...page, page: 1 }));
    fetchUnreadCountHandler = async () => ok({ count: 2 });

    const { result, rerender } = renderHook(
      ({ filters }: { filters: NotificationFilters }) =>
        useLearnerNotifications(filters),
      { initialProps: { filters: { page: 0 } } }
    );
    await waitFor(() => assert.equal(typeof finish, "function"));

    rerender({ filters: { page: 1 } });
    await waitFor(() => assert.equal(result.current.data?.feed.page, 1));

    await act(async () => finish(ok(page)));
    assert.equal(result.current.data?.feed.page, 1);
  });
});
