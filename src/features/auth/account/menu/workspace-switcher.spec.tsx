import assert from "node:assert/strict";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { ReactNode } from "react";
import { describe, it, vi } from "vitest";
import { AccountActions, AccountMenu } from "./account-menu";
import { WorkspaceSwitcher } from "./workspace-switcher";

let currentPathname = "/learn";
let currentSession = {
  isLoading: false,
  user: {
    id: "a",
    displayName: "Nguyễn An",
    firstName: "An",
    lastName: "Nguyễn",
    email: "an@example.com",
    roles: ["LEARNER"],
    phone: null,
    avatarMediaId: null,
  } as Record<string, unknown> | null,
  logout: async () => true,
};

vi.mock("next/link", () => ({
  default: ({ children, ...props }: { children: ReactNode; href: string }) => (
    <a {...props}>{children}</a>
  ),
}));

vi.mock("next/navigation", () => ({
  usePathname: () => currentPathname,
  useRouter: () => ({ replace: () => {}, refresh: () => {} }),
}));

vi.mock("../../session/use-auth-session", () => ({
  useAuthSession: () => currentSession,
}));

function renderWithSession(
  ui: ReactNode,
  roles: string[] | null,
  path: string,
  isLoading = false
) {
  currentPathname = path;
  currentSession = {
    isLoading,
    user: roles
      ? {
          id: "a",
          displayName: "Nguyễn An",
          firstName: "An",
          lastName: "Nguyễn",
          email: "an@example.com",
          roles,
          phone: null,
          avatarMediaId: null,
        }
      : null,
    logout: async () => true,
  };
  return render(ui);
}

describe("WorkspaceSwitcher & AccountMenu", () => {
  it("chuyển cùng một vị trí cho cả SYSTEM_ADMIN và CONTENT_ADMIN có quyền học", () => {
    for (const role of ["SYSTEM_ADMIN", "CONTENT_ADMIN"]) {
      const roles = [role, "LEARNER"];
      const learning = renderWithSession(
        <WorkspaceSwitcher />,
        roles,
        "/learn/grammar"
      );
      const toAdmin = learning.getByRole("link", { name: "Sang quản trị" });
      assert.equal(toAdmin.getAttribute("href"), "/admin");
      learning.unmount();

      const admin = renderWithSession(
        <WorkspaceSwitcher />,
        roles,
        "/admin/content"
      );
      const toLearn = admin.getByRole("link", { name: "Về học tập" });
      assert.equal(toLearn.getAttribute("href"), "/learn");
      admin.unmount();
    }
  });

  it("không hiện nút nếu thiếu quyền đích, chưa có phiên, đang tải hoặc ở trang công khai", () => {
    for (const [roles, path, loading] of [
      [["LEARNER"], "/learn", false],
      [["SYSTEM_ADMIN"], "/admin", false],
      [["CONTENT_ADMIN"], "/admin", false],
      [null, "/learn", false],
      [["SYSTEM_ADMIN", "LEARNER"], "/learn", true],
      [["SYSTEM_ADMIN", "LEARNER"], "/", false],
    ] as const) {
      const view = renderWithSession(
        <WorkspaceSwitcher />,
        roles ? [...roles] : null,
        path,
        loading
      );
      assert.equal(view.container.innerHTML, "");
      view.unmount();
    }
  });

  it("nhóm thao tác đặt nút chuyển trước menu tài khoản", () => {
    renderWithSession(
      <AccountActions />,
      ["LEARNER", "SYSTEM_ADMIN"],
      "/learn"
    );
    const switcher = screen.getByRole("link", { name: "Sang quản trị" });
    const trigger = screen.getByRole("button", {
      name: "Tài khoản của Nguyễn An",
    });
    assert.ok(
      Boolean(
        switcher.compareDocumentPosition(trigger) &
        Node.DOCUMENT_POSITION_FOLLOWING
      )
    );
  });

  it("menu tài khoản không chứa lối chuyển trong workspace và hồ sơ theo đúng khu vực hiện tại", async () => {
    const user = userEvent.setup();
    for (const [path, href] of [
      ["/admin/content", "/admin/account"],
      ["/learn/grammar", "/learn/account"],
    ] as const) {
      const view = renderWithSession(
        <AccountMenu />,
        ["LEARNER", "SYSTEM_ADMIN"],
        path
      );
      await user.click(
        screen.getByRole("button", { name: "Tài khoản của Nguyễn An" })
      );
      const panel = screen.getByTestId("account-panel");
      assert.doesNotMatch(
        panel.textContent ?? "",
        /Cổng quản trị|Về học tập|Sang quản trị/
      );
      assert.equal(
        screen
          .getByRole("link", { name: "Tài khoản của tôi" })
          .getAttribute("href"),
        href
      );
      view.unmount();
    }

    const landingView = renderWithSession(
      <AccountMenu />,
      ["SYSTEM_ADMIN"],
      "/"
    );
    await user.click(
      screen.getByRole("button", { name: "Tài khoản của Nguyễn An" })
    );
    assert.match(
      screen.getByTestId("account-panel").textContent ?? "",
      /Cổng quản trị/
    );
    landingView.unmount();
  });
});
