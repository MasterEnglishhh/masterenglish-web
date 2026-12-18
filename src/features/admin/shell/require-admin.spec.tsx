import assert from "node:assert/strict";
import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

const sessionState = vi.hoisted(() => ({
  user: null as { roles: string[] } | null,
  isLoading: false,
  error: null as string | null,
  refreshSession: vi.fn(async () => {}),
}));

vi.mock("@/features/auth", () => ({
  useAuthSession: () => sessionState,
}));
vi.mock("@/components/shared/mascot", () => ({
  Mascot: () => null,
}));

import { RequireAdmin, RequireSystemAdmin } from "./require-admin";

describe("RequireAdmin & RequireSystemAdmin", () => {
  it("cổng quản trị phân biệt lỗi phiên, khách và các tổ hợp vai trò", () => {
    sessionState.error = null;
    sessionState.refreshSession.mockClear();

    for (const [Gate, roles, allowed] of [
      [RequireAdmin, ["LEARNER"], false],
      [RequireAdmin, ["CONTENT_ADMIN"], true],
      [RequireAdmin, ["SYSTEM_ADMIN"], true],
      [RequireSystemAdmin, ["CONTENT_ADMIN", "LEARNER"], false],
      [RequireSystemAdmin, ["SYSTEM_ADMIN", "LEARNER"], true],
    ] as const) {
      sessionState.user = { roles: [...roles] };
      const view = render(
        <Gate>
          <div data-testid="admin-content">OK</div>
        </Gate>
      );
      expect(screen.queryAllByTestId("admin-content")).toHaveLength(
        allowed ? 1 : 0
      );
      view.unmount();
    }

    sessionState.user = null;
    const guestView = render(
      <RequireAdmin>
        <div>OK</div>
      </RequireAdmin>
    );
    const loginLink = screen.getByRole("link", {
      name: "Đăng nhập tài khoản Admin",
    });
    expect(loginLink.getAttribute("href")).toMatch(/^\/login/);
    expect(screen.queryByText(/403/)).not.toBeInTheDocument();
    guestView.unmount();

    sessionState.error = "Mất kết nối";
    for (const Gate of [RequireAdmin, RequireSystemAdmin]) {
      const errorView = render(
        <Gate>
          <div>OK</div>
        </Gate>
      );
      fireEvent.click(screen.getByRole("button", { name: "Thử tải lại" }));
      errorView.unmount();
    }
    assert.equal(sessionState.refreshSession.mock.calls.length, 2);
  });

  it("RequireSystemAdmin đưa người giữ CONTENT_ADMIN quay về /admin/content khi bị 403", () => {
    sessionState.error = null;
    sessionState.user = { roles: ["CONTENT_ADMIN", "LEARNER"] };

    render(
      <RequireSystemAdmin>
        <div data-testid="users-only">Users</div>
      </RequireSystemAdmin>
    );

    expect(screen.queryByTestId("users-only")).not.toBeInTheDocument();
    const backLink = screen.getByRole("link", { name: /Quản trị Nội dung/i });
    expect(backLink).toHaveAttribute("href", "/admin/content");
  });
});
