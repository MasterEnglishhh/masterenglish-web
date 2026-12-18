import { requestJson, type PageResponse } from "@/lib/http/http";
import { toApiResult, type ApiResult } from "@/lib/http/result";
import {
  adminMessageSchema,
  adminUserPageSchema,
  adminUserSchema,
  type AdminUser,
  type UserFilterState,
  type UserRole,
} from "./users.model";

const ADMIN_RESULT_OPTIONS = {
  fallback5xxMessage: "Dịch vụ quản trị đang gián đoạn. Vui lòng thử lại sau.",
};

export async function fetchAdminUsers(
  filter: UserFilterState
): Promise<ApiResult<PageResponse<AdminUser>>> {
  const params = new URLSearchParams();
  if (filter.search && filter.search.trim()) {
    params.set("search", filter.search.trim());
  }
  if (filter.role && filter.role !== "ALL") {
    params.set("role", filter.role);
  }
  if (filter.status && filter.status !== "ALL") {
    params.set("status", filter.status);
  }
  // Spring Pageable dùng 0-indexed; state giao diện dùng 1-indexed
  const page0 = Math.max(0, (filter.page || 1) - 1);
  params.set("page", page0.toString());
  params.set("size", (filter.pageSize || 10).toString());
  if (filter.sort) {
    const [field, direction] = filter.sort.split(",");
    params.set("sortBy", field);
    params.set("sortDirection", direction);
  }

  const outcome = await requestJson<PageResponse<AdminUser>>(
    `/api/v1/admin/users?${params.toString()}`,
    { validate: (data) => adminUserPageSchema.safeParse(data).success }
  );
  return toApiResult(outcome, ADMIN_RESULT_OPTIONS);
}

export async function fetchAdminUser(
  id: string
): Promise<ApiResult<AdminUser>> {
  const outcome = await requestJson<AdminUser>(
    `/api/v1/admin/users/${encodeURIComponent(id)}`,
    {
      validate: (data) => {
        const parsed = adminUserSchema.safeParse(data);
        return (
          parsed.success && parsed.data.id.toLowerCase() === id.toLowerCase()
        );
      },
    }
  );
  return toApiResult(outcome, ADMIN_RESULT_OPTIONS);
}

export async function updateAdminUserRoles(
  id: string,
  roles: UserRole[]
): Promise<ApiResult<AdminUser>> {
  const outcome = await requestJson<AdminUser>(
    `/api/v1/admin/users/${encodeURIComponent(id)}/roles`,
    {
      method: "PUT",
      body: { roles },
      validate: (data) => adminUserSchema.safeParse(data).success,
    }
  );
  return toApiResult(outcome, ADMIN_RESULT_OPTIONS);
}

export async function lockAdminUser(
  id: string,
  reason: string,
  lockedUntil?: string | null
): Promise<ApiResult<AdminUser>> {
  const outcome = await requestJson<AdminUser>(
    `/api/v1/admin/users/${encodeURIComponent(id)}/lock`,
    {
      method: "POST",
      body: { reason, lockedUntil: lockedUntil || null },
      validate: (data) => adminUserSchema.safeParse(data).success,
    }
  );
  return toApiResult(outcome, ADMIN_RESULT_OPTIONS);
}

export async function unlockAdminUser(
  id: string
): Promise<ApiResult<AdminUser>> {
  const outcome = await requestJson<AdminUser>(
    `/api/v1/admin/users/${encodeURIComponent(id)}/unlock`,
    {
      method: "POST",
      validate: (data) => adminUserSchema.safeParse(data).success,
    }
  );
  return toApiResult(outcome, ADMIN_RESULT_OPTIONS);
}

export async function revokeAdminUserSessions(
  id: string
): Promise<ApiResult<{ message: string }>> {
  const outcome = await requestJson<{ message: string }>(
    `/api/v1/admin/users/${encodeURIComponent(id)}/revoke-sessions`,
    {
      method: "POST",
      validate: (data) => adminMessageSchema.safeParse(data).success,
    }
  );
  return toApiResult(outcome, ADMIN_RESULT_OPTIONS);
}
