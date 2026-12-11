import { isRecord, isUuid } from "../../../lib/http/api-validation.ts";
import { requestJson } from "../../../lib/http/http.ts";
import { toUserResult, type UserResult } from "../../../lib/http/user-result.ts";
import type { AuthUser } from "../types/auth.ts";
import { isAuthUser } from "./auth-client.ts";

export type AccountResult<T> = UserResult<T>;

export interface UserSessionInfo {
  sessionId: string;
  ipAddress: string | null;
  userAgent: string | null;
  createdAt: string;
  lastActiveAt: string;
  expiresAt: string;
  current: boolean;
}

const fieldLabels: Record<string, string> = {
  firstName: "Tên không được để trống, tối đa 30 ký tự.",
  lastName: "Họ không được để trống, tối đa 30 ký tự.",
  phone: "Số điện thoại tối đa 30 ký tự.",
  currentPassword: "Vui lòng nhập mật khẩu hiện tại.",
  newPassword: "Vui lòng nhập mật khẩu mới.",
};

function isUserSessionInfo(value: unknown): value is UserSessionInfo {
  return (
    isRecord(value) &&
    isUuid(value.sessionId) &&
    (value.ipAddress === null || typeof value.ipAddress === "string") &&
    (value.userAgent === null || typeof value.userAgent === "string") &&
    typeof value.createdAt === "string" &&
    typeof value.lastActiveAt === "string" &&
    typeof value.expiresAt === "string" &&
    typeof value.current === "boolean"
  );
}

async function accountRequest<T>(
  path: string,
  init: Parameters<typeof requestJson>[1] = {}
): Promise<AccountResult<T>> {
  return toUserResult(await requestJson<T>(path, init), fieldLabels);
}

export function updateProfile(
  input: {
    firstName: string;
    lastName: string;
    phone: string;
  },
  signal?: AbortSignal
): Promise<AccountResult<AuthUser>> {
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

/** On success the server revokes every session and clears the auth cookies. */
export function changePassword(
  input: {
    currentPassword: string;
    newPassword: string;
  },
  signal?: AbortSignal
): Promise<AccountResult<void>> {
  return accountRequest<void>("/api/v1/users/me/password", {
    method: "POST",
    signal,
    body: input,
  });
}

export function fetchActiveSessions(
  signal?: AbortSignal
): Promise<AccountResult<UserSessionInfo[]>> {
  return accountRequest<UserSessionInfo[]>("/api/v1/users/me/sessions", {
    method: "GET",
    signal,
    validate: (data) => Array.isArray(data) && data.every(isUserSessionInfo),
  });
}

export function revokeAllSessions(
  includeCurrent: boolean,
  signal?: AbortSignal
): Promise<AccountResult<void>> {
  return accountRequest<void>("/api/v1/users/me/sessions/revoke-all", {
    method: "POST",
    signal,
    body: { includeCurrent },
  });
}

export function deactivateAccount(
  currentPassword: string,
  signal?: AbortSignal
): Promise<AccountResult<void>> {
  return accountRequest<void>("/api/v1/users/me", {
    method: "DELETE",
    signal,
    body: { currentPassword },
  });
}
