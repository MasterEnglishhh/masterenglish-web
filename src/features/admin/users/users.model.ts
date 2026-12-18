import { z } from "zod";
import type { PageResponse } from "@/lib/http/http";

export const USER_ROLES = ["LEARNER", "CONTENT_ADMIN", "SYSTEM_ADMIN"] as const;
export const userRoleSchema = z.enum(USER_ROLES);
export type UserRole = z.infer<typeof userRoleSchema>;

export const USER_STATUSES = [
  "ACTIVE",
  "LOCKED",
  "DISABLED",
  "PENDING_VERIFICATION",
] as const;
export const userStatusSchema = z.enum(USER_STATUSES);
export type UserStatus = z.infer<typeof userStatusSchema>;

export interface AdminUser {
  id: string;
  email: string;
  displayName: string;
  firstName: string | null;
  lastName: string | null;
  phone: string | null;
  status: UserStatus;
  roles: UserRole[];
  authVersion: number;
  activeSessionsCount: number;
  createdAt: string;
  lastLoginAt: string | null;
  lockReason?: string | null;
  lockedUntil?: string | null;
}

export interface UserFilterState {
  search: string;
  role: UserRole | "ALL";
  status: UserStatus | "ALL";
  page: number;
  pageSize: number;
  /** `trường,chiều` theo backend (createdAt|email); bỏ trống dùng thứ tự mặc định. */
  sort?: "createdAt,desc" | "createdAt,asc" | "email,asc" | "email,desc";
}

const isoDateString = z
  .string()
  .refine((value) => Number.isFinite(Date.parse(value)));
const nonNegativeInt = z.number().int().min(0);

export const adminUserSchema: z.ZodType<AdminUser> = z.object({
  id: z.string().uuid(),
  email: z.string(),
  displayName: z.string(),
  firstName: z.string().nullable(),
  lastName: z.string().nullable(),
  phone: z.string().nullable(),
  status: userStatusSchema,
  roles: z.array(userRoleSchema),
  authVersion: nonNegativeInt,
  activeSessionsCount: nonNegativeInt,
  createdAt: isoDateString,
  lastLoginAt: isoDateString.nullable(),
  lockReason: z.string().nullish(),
  lockedUntil: isoDateString.nullish(),
});

export const adminUserPageSchema: z.ZodType<PageResponse<AdminUser>> = z.object(
  {
    items: z.array(adminUserSchema),
    page: nonNegativeInt,
    size: nonNegativeInt,
    totalItems: nonNegativeInt,
    totalPages: nonNegativeInt,
    hasNext: z.boolean(),
  }
);

export const adminMessageSchema = z.object({
  message: z.string(),
});

export const ROLE_BADGE_VARIANT: Record<
  UserRole,
  "indigo" | "warning" | "neutral"
> = {
  SYSTEM_ADMIN: "indigo",
  CONTENT_ADMIN: "warning",
  LEARNER: "neutral",
};

export const USER_DETAIL_STATUS_LABELS: Record<UserStatus, string> = {
  ACTIVE: "Hoạt động",
  LOCKED: "Đã khóa",
  DISABLED: "Vô hiệu",
  PENDING_VERIFICATION: "Chờ OTP",
};

export const USER_TABLE_STATUS_META: Record<
  UserStatus,
  { label: string; variant: "success" | "danger" | "warning" | "neutral" }
> = {
  ACTIVE: { label: "Hoạt động", variant: "success" },
  LOCKED: { label: "Đã khóa", variant: "danger" },
  PENDING_VERIFICATION: { label: "Chờ OTP", variant: "warning" },
  DISABLED: { label: "DISABLED", variant: "neutral" },
};

export function formatUserDateTime(value?: string | null): string {
  return value ? new Date(value).toLocaleString("vi-VN") : "Chưa có";
}

/** Khóa không thời hạn được backend lưu thành mốc cuối năm 2099. */
export function formatLockExpiry(value?: string | null): string {
  return !value || new Date(value).getUTCFullYear() >= 2099
    ? "Không thời hạn"
    : formatUserDateTime(value);
}
