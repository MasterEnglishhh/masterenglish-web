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
    href: "/admin/import",
    label: "Import hàng loạt",
    kicker: "IMPORT JOBS",
    iconName: "Upload",
  },
  {
    href: "/admin/media",
    label: "Thư viện Media",
    kicker: "MEDIA ASSETS",
    iconName: "Image",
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

export function getAdminNavItems(
  isSystemAdmin: boolean,
  isContentAdmin = true
) {
  return adminNavItems.filter(({ href }) => {
    if (
      !isSystemAdmin &&
      ["/admin/users", "/admin/system", "/admin/notifications"].includes(href)
    )
      return false;
    if (!isContentAdmin && ["/admin/import", "/admin/media"].includes(href))
      return false;
    return true;
  });
}

export function isAdminRouteActive(pathname: string, href: string): boolean {
  return href === "/admin"
    ? pathname === "/admin"
    : pathname === href || pathname.startsWith(`${href}/`);
}

export function getAdminSectionLabel(pathname: string): string {
  if (pathname.includes("/users")) return "TÀI KHOẢN & PHÂN QUYỀN";
  if (pathname.includes("/content")) return "QUẢN TRỊ NỘI DUNG";
  if (pathname.includes("/import")) return "IMPORT HÀNG LOẠT";
  if (pathname.includes("/media")) return "THƯ VIỆN MEDIA";
  if (pathname.includes("/system")) return "CHÍNH SÁCH & NHẬT KÝ";
  if (pathname.includes("/notifications")) return "THÔNG BÁO & NHẮC HỌC";
  if (pathname === "/admin/account") return "TÀI KHOẢN CÁ NHÂN";
  return "TỔNG QUAN";
}
