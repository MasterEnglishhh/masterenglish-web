import type { NavItem } from "../types/admin";

export const adminNavItems: NavItem[] = [
  {
    href: "/admin",
    label: "Tổng quan",
    kicker: "DASHBOARD",
    iconName: "LayoutDashboard",
  },
  {
    href: "/admin/users",
    label: "Người dùng & Quyền",
    kicker: "USERS & ROLES",
    iconName: "Users",
  },
  {
    href: "/admin/content",
    label: "Quản trị nội dung",
    kicker: "CONTENT OPS",
    iconName: "BookOpenCheck",
  },
  {
    href: "/admin/system",
    label: "Chính sách & Nhật ký",
    kicker: "SYSTEM & AUDIT",
    iconName: "Sliders",
  },
  {
    href: "/admin/notifications",
    label: "Thông báo & Nhắc học",
    kicker: "NOTIFICATIONS",
    iconName: "Bell",
  },
];

export function getAdminNavItems(isSystemAdmin: boolean) {
  return isSystemAdmin
    ? adminNavItems
    : adminNavItems.filter(
        ({ href }) =>
          !["/admin/users", "/admin/system", "/admin/notifications"].includes(
            href
          )
      );
}

export function isAdminRouteActive(pathname: string, href: string): boolean {
  return href === "/admin"
    ? pathname === "/admin"
    : pathname === href || pathname.startsWith(`${href}/`);
}

export function getAdminSectionLabel(pathname: string): string {
  if (pathname.includes("/users")) return "TÀI KHOẢN & PHÂN QUYỀN";
  if (pathname.includes("/content")) return "QUẢN TRỊ NỘI DUNG";
  if (pathname.includes("/system")) return "CHÍNH SÁCH & NHẬT KÝ";
  if (pathname.includes("/notifications")) return "THÔNG BÁO & NHẮC HỌC";
  if (pathname === "/admin/account") return "TÀI KHOẢN CÁ NHÂN";
  return "TỔNG QUAN";
}
