import assert from "node:assert/strict";
import { act, renderHook } from "@testing-library/react";
import { afterEach, describe, it, vi } from "vitest";
import type { PageResponse } from "@/lib/http/http";
import type { ApiResult } from "@/lib/http/result";
import type { AdminUser } from "../users.model";

const mocks = vi.hoisted(() => ({
  fetchAdminUsers: vi.fn(),
  lockAdminUser: vi.fn(),
  unlockAdminUser: vi.fn(),
  revokeAdminUserSessions: vi.fn(),
  updateAdminUserRoles: vi.fn(),
}));

vi.mock("../users.api", () => mocks);

import { useAdminUsers } from "./use-admin-users";

const makeUser = (
  id: string,
  status: AdminUser["status"] = "ACTIVE"
): AdminUser => ({
  id,
  displayName: id,
  email: `${id}@example.com`,
  firstName: null,
  lastName: null,
  phone: null,
  roles: ["LEARNER"],
  status,
  authVersion: 0,
  activeSessionsCount: 0,
  createdAt: "2026-11-01T00:00:00Z",
  lastLoginAt: null,
});

const okPage = (
  items: AdminUser[],
  totalPages = 1
): ApiResult<PageResponse<AdminUser>> => ({
  ok: true,
  data: {
    items,
    page: 0,
    size: 10,
    totalItems: items.length,
    totalPages,
    hasNext: false,
  },
});

const DEBOUNCE_MS = 260;

afterEach(() => {
  vi.useRealTimers();
  vi.clearAllMocks();
});

async function setup(overrides: Partial<typeof mocks> = {}) {
  vi.useFakeTimers();
  const calls: unknown[] = [];

  mocks.fetchAdminUsers.mockImplementation(async (filters) => {
    calls.push(["fetch", filters.search, filters.page]);
    if (overrides.fetchAdminUsers) return overrides.fetchAdminUsers(filters);
    return okPage([makeUser("a1"), makeUser("a2", "LOCKED")], 3);
  });
  mocks.lockAdminUser.mockImplementation(async (id, reason) => {
    calls.push(["lock", id, reason]);
    if (overrides.lockAdminUser) return overrides.lockAdminUser(id, reason);
    return { ok: true, data: makeUser(id, "LOCKED") };
  });
  mocks.unlockAdminUser.mockImplementation(async (id) => {
    calls.push(["unlock", id]);
    if (overrides.unlockAdminUser) return overrides.unlockAdminUser(id);
    return { ok: true, data: makeUser(id, "ACTIVE") };
  });
  mocks.revokeAdminUserSessions.mockImplementation(async (id) => {
    calls.push(["revoke", id]);
    if (overrides.revokeAdminUserSessions)
      return overrides.revokeAdminUserSessions(id);
    return { ok: true, data: { message: "" } };
  });
  mocks.updateAdminUserRoles.mockImplementation(async (id, roles) => {
    calls.push(["roles", id, roles]);
    if (overrides.updateAdminUserRoles)
      return overrides.updateAdminUserRoles(id, roles);
    return { ok: true, data: { ...makeUser(id), roles } };
  });

  const hook = renderHook(() => useAdminUsers());
  await act(async () => {
    await vi.advanceTimersByTimeAsync(DEBOUNCE_MS);
  });
  return { hook, calls };
}

describe("useAdminUsers", () => {
  it("tải danh sách sau khoảng chờ và ghi tổng số, số trang", async () => {
    const { hook, calls } = await setup();
    assert.deepEqual(calls, [["fetch", "", 1]]);
    assert.equal(hook.result.current.users.length, 2);
    assert.equal(hook.result.current.totalPages, 3);
    assert.equal(hook.result.current.isLoading, false);
  });

  it("khóa tài khoản đang hoạt động: bắt buộc lý do, gửi đúng lý do rồi tải lại danh sách", async () => {
    const { hook, calls } = await setup();
    await act(async () => {
      await hook.result.current.toggleLockUser(
        hook.result.current.users[0],
        "   "
      );
    });
    assert.equal(calls.length, 1);
    assert.match(hook.result.current.mutationError ?? "", /lý do khóa/i);

    await act(async () => {
      await hook.result.current.toggleLockUser(
        hook.result.current.users[0],
        " Spam đăng ký "
      );
    });
    assert.deepEqual(calls.slice(1, 3), [
      ["lock", "a1", "Spam đăng ký"],
      ["fetch", "", 1],
    ]);
  });

  it("tài khoản đang khóa thì bấm sẽ mở khóa", async () => {
    const { hook, calls } = await setup();
    await act(async () => {
      await hook.result.current.toggleLockUser(hook.result.current.users[1]);
    });
    assert.deepEqual(calls[1], ["unlock", "a2"]);
  });

  it("khóa thất bại trả false với lý do lỗi và giữ danh sách", async () => {
    const { hook, calls } = await setup({
      lockAdminUser: vi.fn(async () => ({
        ok: false as const,
        error: {
          code: "FORBIDDEN",
          status: 403,
          retryable: false,
          message: "Không đủ quyền.",
        },
      })),
    });
    let outcome = true;
    await act(async () => {
      outcome = await hook.result.current.toggleLockUser(
        hook.result.current.users[0],
        "Spam"
      );
    });
    assert.equal(outcome, false);
    assert.equal(
      hook.result.current.mutationError,
      "Khóa tài khoản thất bại. Không đủ quyền."
    );
    assert.equal(calls.length, 2);
  });

  it("đổi vai trò về rỗng bị chặn ngay ở client", async () => {
    const { hook, calls } = await setup();
    await act(async () => {
      await hook.result.current.updateUserRoles("a1", []);
    });
    assert.equal(
      hook.result.current.mutationError,
      "Tài khoản phải có tối thiểu 1 vai trò."
    );
    assert.equal(calls.length, 1);
  });

  it("thu hồi phiên thành công: hiện thông báo mặc định khi máy chủ không kèm lời nhắn", async () => {
    const { hook } = await setup();
    await act(async () => {
      await hook.result.current.revokeUserSessions("a1");
    });
    assert.equal(
      hook.result.current.notice,
      "Đã thu hồi toàn bộ phiên đăng nhập của người dùng."
    );
    assert.equal(hook.result.current.error, null);
  });

  it("phản hồi chậm của bộ lọc cũ không ghi đè kết quả của bộ lọc mới", async () => {
    let release!: (value: ApiResult<PageResponse<AdminUser>>) => void;
    const slow = new Promise<ApiResult<PageResponse<AdminUser>>>(
      (resolve) => (release = resolve)
    );
    const { hook } = await setup({
      fetchAdminUsers: vi.fn(async (filters) =>
        filters.search === "cu" ? slow : okPage([makeUser("moi")])
      ),
    });

    await act(async () => {
      hook.result.current.setFilters({
        ...hook.result.current.filters,
        search: "cu",
      });
    });
    await act(async () => {
      await vi.advanceTimersByTimeAsync(DEBOUNCE_MS);
    });

    await act(async () => {
      hook.result.current.setFilters({
        ...hook.result.current.filters,
        search: "moi",
      });
    });
    await act(async () => {
      await vi.advanceTimersByTimeAsync(DEBOUNCE_MS);
    });

    assert.deepEqual(
      hook.result.current.users.map((u) => u.id),
      ["moi"]
    );
    await act(async () => {
      release(okPage([makeUser("cu")]));
    });
    assert.deepEqual(
      hook.result.current.users.map((u) => u.id),
      ["moi"]
    );
  });

  it("đổi bộ lọc người dùng đưa danh sách về trang đầu", async () => {
    const { hook, calls } = await setup();
    await act(async () => {
      hook.result.current.setFilters({
        ...hook.result.current.filters,
        page: 3,
      });
    });
    await act(async () => {
      await vi.advanceTimersByTimeAsync(DEBOUNCE_MS);
    });

    await act(async () => {
      hook.result.current.setFilters({
        ...hook.result.current.filters,
        role: "CONTENT_ADMIN",
      });
    });
    await act(async () => {
      await vi.advanceTimersByTimeAsync(DEBOUNCE_MS);
    });

    assert.equal(hook.result.current.filters.page, 1);
    assert.deepEqual(calls.at(-1), ["fetch", "", 1]);
  });

  it("trang người dùng vượt phạm vi được tải lại ở trang cuối", async () => {
    const pages: number[] = [];
    const { hook } = await setup({
      fetchAdminUsers: vi.fn(async (filter) => {
        pages.push(filter.page);
        return okPage(filter.page > 2 ? [] : [makeUser("a1")], 2);
      }),
    });

    await act(async () => {
      hook.result.current.setFilters({
        ...hook.result.current.filters,
        page: 3,
      });
    });
    await act(async () => {
      await vi.advanceTimersByTimeAsync(DEBOUNCE_MS);
    });
    await act(async () => {
      await vi.advanceTimersByTimeAsync(DEBOUNCE_MS);
    });

    assert.deepEqual(pages, [1, 3, 2]);
    assert.equal(hook.result.current.filters.page, 2);
    assert.equal(hook.result.current.users[0].id, "a1");
  });
});
