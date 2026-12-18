import assert from "node:assert/strict";
import { act, fireEvent, render, screen } from "@testing-library/react";
import type { ReactNode } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { ApiResult } from "@/lib/http/result";
import type { AdminUser } from "../users.model";

const mocks = vi.hoisted(() => ({
  fetchAdminUser: vi.fn(),
}));

vi.mock("../users.api", () => mocks);
vi.mock("@/components/ui/overlays/dialog", () => ({
  Dialog: ({ children, busy }: { children: ReactNode; busy?: boolean }) => (
    <dialog open aria-busy={busy}>
      {children}
    </dialog>
  ),
}));

import { UserLockModal } from "./user-lock-modal";
import { UserRoleModal } from "./user-role-modal";

const account: AdminUser = {
  id: "750e0ecd-0691-4156-babf-012cd9f299ba",
  email: "user@example.com",
  displayName: "Người dùng",
  firstName: null,
  lastName: null,
  phone: null,
  status: "ACTIVE",
  roles: ["LEARNER"],
  authVersion: 0,
  activeSessionsCount: 0,
  lastLoginAt: null,
  createdAt: "2026-11-28T00:00:00Z",
  lockReason: null,
  lockedUntil: null,
};

afterEach(() => {
  vi.clearAllMocks();
});

describe("User modals", () => {
  it("mở phân quyền tải vai trò mới nhất và chặn lưu cho đến khi tải thành công", async () => {
    const ids: string[] = [];
    let release!: (result: ApiResult<AdminUser>) => void;
    let detail = new Promise<ApiResult<AdminUser>>(
      (resolve) => (release = resolve)
    );

    mocks.fetchAdminUser.mockImplementation((id: string) => {
      ids.push(id);
      return detail;
    });

    await act(async () => {
      render(
        <UserRoleModal
          user={account}
          onClose={() => {}}
          onSave={async () => {
            assert.fail("not editable yet");
          }}
        />
      );
    });

    assert.deepEqual(ids, [account.id]);
    expect(
      screen.getByRole("button", { name: "Lưu thay đổi vai trò" })
    ).toBeDisabled();

    await act(async () => {
      release({
        ok: false,
        error: {
          code: "NETWORK_ERROR",
          status: 0,
          retryable: true,
          message: "Mất kết nối",
        },
      });
    });

    expect(
      screen.getByRole("button", { name: "Lưu thay đổi vai trò" })
    ).toBeDisabled();

    detail = Promise.resolve({
      ok: true,
      data: { ...account, roles: ["CONTENT_ADMIN"] },
    });

    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: "Thử tải lại" }));
    });

    const checkboxes = screen.getAllByRole("checkbox") as HTMLInputElement[];
    assert.deepEqual(
      checkboxes.map((input) => input.checked),
      [false, true, false]
    );
  });

  it("lưu khóa thất bại giữ lý do và hiển thị lỗi trong modal", async () => {
    let release!: (ok: boolean) => void;
    const saved = new Promise<boolean>((resolve) => (release = resolve));
    let closed = 0;
    let sentReason: string | undefined;

    render(
      <UserLockModal
        user={account}
        onClose={() => closed++}
        onConfirm={async (_, reason) => {
          sentReason = reason;
          return saved;
        }}
      />
    );

    const textarea = screen.getByPlaceholderText("Nhập lý do khóa...");
    fireEvent.change(textarea, { target: { value: "Lý do cần giữ" } });

    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: "Xác nhận khóa" }));
    });

    assert.equal(closed, 0);
    expect(textarea).toBeDisabled();

    await act(async () => {
      release(false);
    });

    assert.equal(sentReason, "Lý do cần giữ");
    assert.equal(closed, 0);
    expect(textarea).toHaveValue("Lý do cần giữ");
    expect(screen.getByRole("alert")).toBeInTheDocument();
  });
});
