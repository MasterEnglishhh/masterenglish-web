import { z } from "zod";
import { isUuid } from "@/lib/http/api-validation";
import { requestJson } from "@/lib/http/http";
import { toApiResult, type ApiResult } from "@/lib/http/result";
import { isAuthUser, type AuthUser } from "../session/model/auth.model";

export type AccountResult<T> = ApiResult<T>;

export interface UserSessionInfo {
  sessionId: string;
  ipAddress: string | null;
  userAgent: string | null;
  createdAt: string;
  lastActiveAt: string;
  expiresAt: string;
  current: boolean;
}

const userSessionInfoSchema = z.object({
  sessionId: z.string().refine(isUuid),
  ipAddress: z.string().nullable(),
  userAgent: z.string().nullable(),
  createdAt: z.string(),
  lastActiveAt: z.string(),
  expiresAt: z.string(),
  current: z.boolean(),
});

const fieldLabels: Record<string, string> = {
  firstName: "Tên không được để trống, tối đa 30 ký tự.",
  lastName: "Họ không được để trống, tối đa 30 ký tự.",
  phone: "Số điện thoại tối đa 30 ký tự.",
  currentPassword: "Vui lòng nhập mật khẩu hiện tại.",
  newPassword: "Vui lòng nhập mật khẩu mới.",
};

async function accountRequest<T>(
  path: string,
  init: Parameters<typeof requestJson>[1] = {}
): Promise<ApiResult<T>> {
  return toApiResult(await requestJson<T>(path, init), { fieldLabels });
}

export function updateProfile(
  input: {
    firstName: string;
    lastName: string;
    phone: string;
  },
  signal?: AbortSignal
): Promise<ApiResult<AuthUser>> {
  return accountRequest<AuthUser>("/api/v1/users/me", {
    method: "PUT",
    signal,
    validate: isAuthUser,
    body: {
      firstName: input.firstName.trim(),
      lastName: input.lastName.trim(),
      phone: input.phone.trim() || null,
    },
  });
}

/** Khi thành công, máy chủ thu hồi mọi phiên và xóa cookie xác thực. */
export function changePassword(
  input: {
    currentPassword: string;
    newPassword: string;
  },
  signal?: AbortSignal
): Promise<ApiResult<void>> {
  return accountRequest<void>("/api/v1/users/me/password", {
    method: "POST",
    signal,
    body: input,
  });
}

export function fetchActiveSessions(
  signal?: AbortSignal
): Promise<ApiResult<UserSessionInfo[]>> {
  return accountRequest<UserSessionInfo[]>("/api/v1/users/me/sessions", {
    method: "GET",
    signal,
    validate: (data): data is UserSessionInfo[] =>
      Array.isArray(data) &&
      data.every((item) => userSessionInfoSchema.safeParse(item).success),
  });
}

export function revokeAllSessions(
  includeCurrent: boolean,
  signal?: AbortSignal
): Promise<ApiResult<void>> {
  return accountRequest<void>("/api/v1/users/me/sessions/revoke-all", {
    method: "POST",
    signal,
    body: { includeCurrent },
  });
}

export function deactivateAccount(
  currentPassword: string,
  signal?: AbortSignal
): Promise<ApiResult<void>> {
  return accountRequest<void>("/api/v1/users/me", {
    method: "DELETE",
    signal,
    body: { currentPassword },
  });
}
