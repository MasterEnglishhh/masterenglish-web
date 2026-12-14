export interface NavItem {
  href: string;
  label: string;
  kicker: string;
  iconName: string;
  badge?: string;
}

export type AdminArea = "content" | "users" | "overview" | "account";

export interface AdminAreaMeta {
  area: AdminArea;
  homeHref: string;
  label: string;
  kicker: string;
  badge: string;
  roleTitle: string;
  roleDescription: string;
}

export const CONTENT_ROUTES = [
  "/admin/content",
  "/admin/import",
  "/admin/media",
  "/admin/voice-reviews",
] as const;

export const USERS_ROUTES = [
  "/admin/users",
  "/admin/system",
  "/admin/notifications",
] as const;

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
    href: "/admin/voice-reviews",
    label: "Chấm phát âm",
    kicker: "VOICE REVIEWS",
    iconName: "Mic",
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
    if (
      !isContentAdmin &&
      ["/admin/import", "/admin/media", "/admin/voice-reviews"].includes(href)
    )
      return false;
    return true;
  });
}

export function isAdminRouteActive(pathname: string, href: string): boolean {
  return href === "/admin"
    ? pathname === "/admin"
    : pathname === href || pathname.startsWith(`${href}/`);
}

export function getAdminArea(pathname: string): AdminArea {
  if (CONTENT_ROUTES.some((route) => isAdminRouteActive(pathname, route)))
    return "content";
  if (USERS_ROUTES.some((route) => isAdminRouteActive(pathname, route)))
    return "users";
  if (isAdminRouteActive(pathname, "/admin/account")) return "account";
  return "overview";
}

function resolveArea(
  pathname: string,
  isSystemAdmin: boolean,
  isContentAdmin: boolean
): "content" | "users" | "overview" {
  const area = getAdminArea(pathname);
  if (area === "users") {
    if (isSystemAdmin) return "users";
    if (isContentAdmin) return "content";
    return "overview";
  }
  if (area === "content") {
    const contentOnlyRoute =
      isAdminRouteActive(pathname, "/admin/import") ||
      isAdminRouteActive(pathname, "/admin/media") ||
      isAdminRouteActive(pathname, "/admin/voice-reviews");
    if (!contentOnlyRoute || isContentAdmin) return "content";
    if (isSystemAdmin) return "users";
    return "overview";
  }
  if (isContentAdmin && !isSystemAdmin) return "content";
  if (isSystemAdmin && !isContentAdmin) return "users";
  return "overview";
}

export function getAdminAreaNavItems(
  pathname: string,
  isSystemAdmin: boolean,
  isContentAdmin: boolean
): NavItem[] {
  const area = resolveArea(pathname, isSystemAdmin, isContentAdmin);
  const permitted = getAdminNavItems(isSystemAdmin, isContentAdmin);
  if (area === "content") {
    return permitted.filter(({ href }) =>
      (CONTENT_ROUTES as readonly string[]).includes(href)
    );
  }
  if (area === "users") {
    return permitted.filter(({ href }) =>
      (USERS_ROUTES as readonly string[]).includes(href)
    );
  }
  return permitted.filter(({ href }) =>
    ["/admin", "/admin/content", "/admin/users"].includes(href)
  );
}

export function getAdminAreaSwitch(
  pathname: string,
  isSystemAdmin: boolean,
  isContentAdmin: boolean
): { href: string; label: string; shortLabel: string } | null {
  const area = resolveArea(pathname, isSystemAdmin, isContentAdmin);
  if (area === "content" && isSystemAdmin) {
    return {
      href: "/admin/users",
      label: "Sang Quản trị người dùng",
      shortLabel: "Người dùng",
    };
  }
  if (area === "users" && isContentAdmin) {
    return {
      href: "/admin/content",
      label: "Sang Quản trị nội dung",
      shortLabel: "Nội dung",
    };
  }
  return null;
}

export function getAdminAreaMeta(
  pathname: string,
  isSystemAdmin: boolean,
  isContentAdmin: boolean
): AdminAreaMeta {
  const area = resolveArea(pathname, isSystemAdmin, isContentAdmin);
  if (area === "content") {
    return {
      area: "content",
      homeHref: "/admin/content",
      label: "Quản trị nội dung",
      kicker: "QUẢN TRỊ NỘI DUNG",
      badge: "NỘI DUNG",
      roleTitle: "Biên soạn & Thẩm định",
      roleDescription:
        "Soạn câu hỏi, từ vựng, bộ đề, quản lý media, import hàng loạt và xuất bản học liệu.",
    };
  }
  if (area === "users") {
    return {
      area: "users",
      homeHref: "/admin/users",
      label: "Quản trị người dùng",
      kicker: "QUẢN TRỊ NGƯỜI DÙNG",
      badge: "HỆ THỐNG",
      roleTitle: "Quản trị người dùng & Hệ thống",
      roleDescription:
        "Quản lý tài khoản, vai trò, khóa phiên, cấu hình hệ thống, audit và thông báo.",
    };
  }
  return {
    area: "overview",
    homeHref: "/admin",
    label: "Tổng quan quản trị",
    kicker: "CỔNG QUẢN TRỊ",
    badge: isSystemAdmin ? "ADMIN" : "GIẢNG VIÊN",
    roleTitle: "Quản trị toàn hệ thống",
    roleDescription:
      "Chuyển nhanh giữa khu vực Quản trị nội dung và Quản trị người dùng trên cùng phiên đăng nhập.",
  };
}

export function getAdminSectionLabel(pathname: string): string {
  if (pathname.includes("/users")) return "TÀI KHOẢN & PHÂN QUYỀN";
  if (pathname.includes("/content")) return "QUẢN TRỊ NỘI DUNG";
  if (pathname.includes("/import")) return "IMPORT HÀNG LOẠT";
  if (pathname.includes("/media")) return "THƯ VIỆN MEDIA";
  if (pathname.includes("/voice-reviews")) return "CHẤM PHÁT ÂM";
  if (pathname.includes("/system")) return "CHÍNH SÁCH & NHẬT KÝ";
  if (pathname.includes("/notifications")) return "THÔNG BÁO & NHẮC HỌC";
  if (pathname === "/admin/account") return "TÀI KHOẢN CÁ NHÂN";
  return "TỔNG QUAN";
}
