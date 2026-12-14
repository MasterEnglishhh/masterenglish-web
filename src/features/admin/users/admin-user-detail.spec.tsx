import assert from "node:assert/strict";
import { act, fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import type { AdminUser } from "./users.model";

const id = "123e4567-e89b-42d3-a456-426614174000";

const mocks = vi.hoisted(() => ({
  fetchAdminUser: vi.fn(),
  unlockAdminUser: vi.fn(),
  lockAdminUser: vi.fn(),
  updateAdminUserRoles: vi.fn(),
  revokeAdminUserSessions: vi.fn(),
}));

vi.mock("next/navigation", () => ({
  useSearchParams: () => new URLSearchParams(),
}));
vi.mock("./users.api", () => mocks);
vi.mock("./dialogs/user-lock-modal", () => ({
  UserLockModal: ({
    user,
    onConfirm,
  }: {
    user: AdminUser;
    onConfirm: (user: AdminUser, reason?: string) => Promise<boolean>;
  }) => (
    <button type="button" onClick={() => void onConfirm(user, "")}>
      confirm-unlock
    </button>
  ),
}));

import { UserDetailContent } from "./admin-user-detail";

describe("UserDetailContent", () => {
  it("trang chi tiết hiện lý do khóa, mở khóa rồi đọc lại từ máy chủ", async () => {
    const calls: unknown[] = [];
    let user: AdminUser = {
      id,
      email: "an@example.com",
      displayName: "An",
      firstName: null,
      lastName: null,
      phone: null,
      status: "LOCKED",
      roles: ["LEARNER"],
      authVersion: 0,
      activeSessionsCount: 0,
      createdAt: "2026-11-01T00:00:00Z",
      lastLoginAt: null,
      lockReason: "Spam đăng ký",
      lockedUntil: "2099-12-31T23:59:59Z",
    };

    mocks.fetchAdminUser.mockImplementation(async () => {
      calls.push("fetch");
      return { ok: true, data: user };
    });
    mocks.unlockAdminUser.mockImplementation(async (targetId: string) => {
      calls.push(["unlock", targetId]);
      user = { ...user, status: "ACTIVE", lockReason: null, lockedUntil: null };
      return { ok: true, data: user };
    });

    await act(async () => {
      render(<UserDetailContent id={id} />);
    });

    expect(screen.getByText("Spam đăng ký")).toBeInTheDocument();
    expect(screen.getByText("Không thời hạn")).toBeInTheDocument();

    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: "Mở khóa" }));
    });
    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: "confirm-unlock" }));
    });

    assert.deepEqual(calls, ["fetch", ["unlock", id], "fetch"]);
    expect(screen.queryByText("Spam đăng ký")).not.toBeInTheDocument();
  });
});
