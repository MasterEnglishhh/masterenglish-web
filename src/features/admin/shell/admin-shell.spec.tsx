import assert from "node:assert/strict";
import { render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { AdminContentTransition } from "./admin-content-transition";
import { AdminMobileNav } from "./navigation/admin-mobile-nav";
import { AdminSidebar } from "./navigation/admin-sidebar";
import { AdminTopbar } from "./navigation/admin-topbar";
import {
  getAdminArea,
  getAdminAreaMeta,
  getAdminAreaNavItems,
  getAdminAreaSwitch,
  getAdminSectionLabel,
  isAdminRouteActive,
} from "./navigation/navigation.model";

let mockPathname = "/admin/notifications";
let mockRoles: string[] = ["SYSTEM_ADMIN"];

vi.mock("next/navigation", () => ({
  usePathname: () => mockPathname,
}));

vi.mock("@/features/auth", () => ({
  useAuthSession: () => ({
    user: { roles: mockRoles },
  }),
  AccountActions: () => <div data-testid="account-actions">AccountActions</div>,
}));

vi.mock("@/hooks/use-sliding-indicator", () => ({
  useSlidingIndicator: () => {},
}));

describe("admin/shell", () => {
  beforeEach(() => {
    mockPathname = "/admin/notifications";
    mockRoles = ["SYSTEM_ADMIN"];
  });

  it("getAdminSectionLabel returns expected labels including /admin/notifications", () => {
    assert.equal(
      getAdminSectionLabel("/admin/notifications"),
      "THÔNG BÁO & NHẮC HỌC"
    );
    assert.equal(getAdminSectionLabel("/admin"), "TỔNG QUAN");
    assert.equal(
      getAdminSectionLabel("/admin/users"),
      "TÀI KHOẢN & PHÂN QUYỀN"
    );
    assert.equal(getAdminSectionLabel("/admin/content"), "QUẢN TRỊ NỘI DUNG");
    assert.equal(getAdminSectionLabel("/admin/system"), "CHÍNH SÁCH & NHẬT KÝ");
    assert.equal(getAdminSectionLabel("/admin/account"), "TÀI KHOẢN CÁ NHÂN");
  });

  it("isAdminRouteActive matches sub-routes accurately without matching /admin prefix", () => {
    assert.equal(
      isAdminRouteActive("/admin/content/revisions", "/admin/content"),
      true
    );
    assert.equal(isAdminRouteActive("/admin", "/admin"), true);
    assert.equal(isAdminRouteActive("/admin/content", "/admin"), false);
    assert.equal(
      isAdminRouteActive("/admin/content-extra", "/admin/content"),
      false
    );
  });

  it("AdminTopbar, AdminSidebar, AdminMobileNav, and AdminContentTransition share active route and label helpers", () => {
    mockPathname = "/admin/notifications";
    mockRoles = ["SYSTEM_ADMIN"];
    const topbar = render(<AdminTopbar />);
    expect(topbar.container).toHaveTextContent(/THÔNG BÁO & NHẮC HỌC/);

    mockPathname = "/admin/content/revisions";
    mockRoles = ["CONTENT_ADMIN", "SYSTEM_ADMIN"];

    const mobile = render(<AdminMobileNav />);
    const activeMobileLinks = mobile.container.querySelectorAll(
      'a[aria-current="page"]'
    );
    assert.equal(activeMobileLinks.length, 1);
    assert.equal(activeMobileLinks[0].getAttribute("href"), "/admin/content");

    const sidebar = render(<AdminSidebar />);
    const activeSideLinks = sidebar.container.querySelectorAll(
      'a[aria-current="page"]'
    );
    assert.equal(activeSideLinks.length, 1);
    assert.equal(activeSideLinks[0].getAttribute("href"), "/admin/content");

    const transition = render(
      <AdminContentTransition>
        <span>Child</span>
      </AdminContentTransition>
    );
    const slot = transition.container.querySelector(
      '[data-slot="route-transition"]'
    );
    expect(slot).not.toBeNull();
    expect(slot).toHaveTextContent("Child");
  });

  it("Admin areas tách riêng Quản trị nội dung và Quản trị người dùng cùng nút chuyển khu theo vai trò", () => {
    assert.equal(getAdminArea("/admin/content"), "content");
    assert.equal(getAdminArea("/admin/import"), "content");
    assert.equal(getAdminArea("/admin/media"), "content");
    assert.equal(getAdminArea("/admin/users"), "users");
    assert.equal(getAdminArea("/admin/system"), "users");
    assert.equal(getAdminArea("/admin/notifications"), "users");
    assert.equal(getAdminArea("/admin"), "overview");

    assert.deepEqual(
      getAdminAreaNavItems("/admin/content", false, true).map((i) => i.href),
      [
        "/admin/content",
        "/admin/import",
        "/admin/media",
        "/admin/voice-reviews",
      ]
    );
    assert.deepEqual(
      getAdminAreaNavItems("/admin/users", true, false).map((i) => i.href),
      ["/admin/users", "/admin/system", "/admin/notifications"]
    );

    assert.equal(getAdminAreaSwitch("/admin/content", false, true), null);
    assert.equal(
      getAdminAreaSwitch("/admin/content", true, true)?.href,
      "/admin/users"
    );
    assert.equal(
      getAdminAreaSwitch("/admin/users", true, true)?.href,
      "/admin/content"
    );
    assert.equal(
      getAdminAreaSwitch("/admin/content", true, false)?.href,
      "/admin/users"
    );

    assert.equal(getAdminAreaMeta("/admin", true, true).badge, "ADMIN");
    assert.equal(getAdminAreaMeta("/admin", false, false).badge, "GIẢNG VIÊN");

    mockPathname = "/admin/notifications";
    mockRoles = ["SYSTEM_ADMIN"];
    const topbar = render(<AdminTopbar />);
    const breadcrumbLink = topbar.container.querySelector(
      'a[href="/admin/users"]'
    );
    expect(breadcrumbLink).toHaveTextContent(/QUẢN TRỊ NGƯỜI DÙNG/);

    mockPathname = "/admin/content";
    mockRoles = ["CONTENT_ADMIN"];
    const contentSidebar = render(<AdminSidebar />);
    const contentHrefs = Array.from(
      contentSidebar.container.querySelectorAll("a")
    ).map((a) => a.getAttribute("href"));
    expect(contentHrefs).not.toContain("/admin/users");
    expect(contentHrefs).not.toContain("/admin/system");
    expect(contentHrefs).not.toContain("/admin/notifications");
    expect(contentHrefs).toContain("/admin/import");
    expect(contentHrefs).toContain("/admin/media");

    const contentMobile = render(<AdminMobileNav />);
    const mobileHrefs = Array.from(
      contentMobile.container.querySelectorAll("a")
    ).map((a) => a.getAttribute("href"));
    expect(mobileHrefs).not.toContain("/admin/users");
    expect(mobileHrefs).not.toContain("/admin/system");
    expect(mobileHrefs).not.toContain("/admin/notifications");

    mockPathname = "/admin/users";
    mockRoles = ["SYSTEM_ADMIN"];
    const systemSidebar = render(<AdminSidebar />);
    const systemHrefs = Array.from(
      systemSidebar.container.querySelectorAll("a")
    ).map((a) => a.getAttribute("href"));
    expect(systemHrefs).not.toContain("/admin/import");
    expect(systemHrefs).not.toContain("/admin/media");

    mockPathname = "/admin/content";
    mockRoles = ["CONTENT_ADMIN", "SYSTEM_ADMIN"];
    render(<AdminSidebar />);
    expect(
      screen.getByRole("link", { name: /Sang Quản trị người dùng/ })
    ).toHaveAttribute("href", "/admin/users");
  });
});
