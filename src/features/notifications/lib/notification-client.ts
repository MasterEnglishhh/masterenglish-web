import {
  requestJson,
  type HttpOutcome,
  type PageResponse,
} from "../../../lib/http/http.ts";
import {
  isPageResponse,
  isRecord,
  isUuid,
} from "../../../lib/http/api-validation.ts";
import {
  isAdminDelivery,
  isAdminHistory,
  isNotification,
  isPreferences,
  isQuotaPolicy,
  isQuotaUsage,
  isReminderHistory,
  isReminderRule,
  isUnreadCount,
  validatePreferences,
  validateQuotaPolicy,
} from "./notification-validation.ts";
import type {
  AdminDelivery,
  AdminReminderHistory,
  NotificationFilters,
  NotificationItem,
  NotificationPreferences,
  NotificationPreferencesInput,
  QuotaPolicy,
  QuotaUsage,
  ReminderHistory,
  ReminderRule,
} from "../types/notification.ts";

export { validatePreferences } from "./notification-validation.ts";
const learner = "/api/v1/notifications";
const admin = "/api/v1/admin/notifications";
const invalid = (message: string): HttpOutcome<never> => ({
  ok: false,
  reason: "http",
  status: 400,
  problem: { code: "VALIDATION_ERROR", detail: message },
  retryAfterSeconds: null,
});
const query = (
  filters: NotificationFilters,
  keys: (keyof NotificationFilters)[]
) => {
  const params = new URLSearchParams();
  for (const key of keys) {
    const value = filters[key];
    if (value !== undefined && value !== "") params.set(key, String(value));
  }
  return params.size ? `?${params}` : "";
};
const paging: (keyof NotificationFilters)[] = ["page", "size"];
const range: (keyof NotificationFilters)[] = [
  "type",
  "status",
  "from",
  "to",
  ...paging,
];

export function fetchNotifications(
  filters: NotificationFilters = {},
  signal?: AbortSignal
) {
  return requestJson<PageResponse<NotificationItem>>(
    `${learner}${query(filters, ["type", "unreadOnly", ...paging])}`,
    { signal, validate: (data) => isPageResponse(data, isNotification) }
  );
}
export function fetchUnreadCount(signal?: AbortSignal) {
  return requestJson<{ count: number }>(`${learner}/unread-count`, {
    signal,
    validate: isUnreadCount,
  });
}
export function markNotificationRead(id: string, signal?: AbortSignal) {
  if (!isUuid(id))
    return Promise.resolve(invalid("Mã thông báo không hợp lệ."));
  return requestJson<void>(`${learner}/${encodeURIComponent(id)}/read`, {
    method: "POST",
    signal,
    validate: (data) => data === undefined,
  });
}
export function markAllNotificationsRead(signal?: AbortSignal) {
  return requestJson<void>(`${learner}/read-all`, {
    method: "POST",
    signal,
    validate: (data) => data === undefined,
  });
}
export function fetchNotificationPreferences(signal?: AbortSignal) {
  return requestJson<NotificationPreferences>(`${learner}/preferences`, {
    signal,
    validate: isPreferences,
  });
}
export function updateNotificationPreferences(
  body: NotificationPreferencesInput,
  signal?: AbortSignal
) {
  const error = validatePreferences(body);
  if (error) return Promise.resolve(invalid(error));
  const {
    inAppEnabled,
    emailEnabled,
    contentNotificationsEnabled,
    dailyReminderTime,
    timezone,
    quietHoursStart,
    quietHoursEnd,
  } = body;
  return requestJson<NotificationPreferences>(`${learner}/preferences`, {
    method: "PUT",
    body: {
      inAppEnabled,
      emailEnabled,
      contentNotificationsEnabled,
      dailyReminderTime,
      timezone,
      quietHoursStart,
      quietHoursEnd,
    },
    signal,
    validate: isPreferences,
  });
}
export function fetchReminderHistory(
  filters: NotificationFilters = {},
  signal?: AbortSignal
) {
  return requestJson<PageResponse<ReminderHistory>>(
    `${learner}/reminders/history${query(filters, [...range, "ruleCode"])}`,
    { signal, validate: (data) => isPageResponse(data, isReminderHistory) }
  );
}
export function fetchAdminDeliveries(
  filters: NotificationFilters = {},
  signal?: AbortSignal
) {
  return requestJson<PageResponse<AdminDelivery>>(
    `${admin}/deliveries${query(filters, [...range, "channel"])}`,
    { signal, validate: (data) => isPageResponse(data, isAdminDelivery) }
  );
}
export function fetchAdminReminderHistory(
  filters: NotificationFilters = {},
  signal?: AbortSignal
) {
  return requestJson<PageResponse<AdminReminderHistory>>(
    `${admin}/history${query(filters, [...range, "userId", "ruleId"])}`,
    { signal, validate: (data) => isPageResponse(data, isAdminHistory) }
  );
}
const users = "/api/v1/admin/users";
const isUserRef = (data: unknown): data is { id: string; email: string } =>
  isRecord(data) && isUuid(data.id) && typeof data.email === "string";

/** `data: null` khi không có tài khoản trùng đúng email. */
export async function findUserIdByEmail(
  email: string,
  signal?: AbortSignal
): Promise<HttpOutcome<string | null>> {
  const wanted = email.trim().toLowerCase();
  const result = await requestJson<PageResponse<{ id: string; email: string }>>(
    `${users}?${new URLSearchParams({ search: wanted, size: "20" })}`,
    { signal, validate: (data) => isPageResponse(data, isUserRef) }
  );
  if (!result.ok) return result;
  const match = result.data.items.find(
    (user) => user.email.toLowerCase() === wanted
  );
  return { ...result, data: match?.id ?? null };
}
export function fetchUserEmail(id: string, signal?: AbortSignal) {
  return requestJson<{ id: string; email: string }>(
    `${users}/${encodeURIComponent(id)}`,
    { signal, validate: isUserRef }
  );
}
export function fetchReminderRules(signal?: AbortSignal) {
  return requestJson<ReminderRule[]>(`${admin}/rules`, {
    signal,
    validate: (data) => Array.isArray(data) && data.every(isReminderRule),
  });
}
export function fetchReminderRule(id: string, signal?: AbortSignal) {
  if (!isUuid(id)) return Promise.resolve(invalid("Mã quy tắc không hợp lệ."));
  return requestJson<ReminderRule>(`${admin}/rules/${encodeURIComponent(id)}`, {
    signal,
    validate: isReminderRule,
  });
}

export function updateReminderRule(
  id: string,
  body: Pick<ReminderRule, "enabled" | "minimumGapMinutes">,
  signal?: AbortSignal
) {
  if (
    !isUuid(id) ||
    typeof body.enabled !== "boolean" ||
    !Number.isInteger(body.minimumGapMinutes) ||
    body.minimumGapMinutes < 0 ||
    body.minimumGapMinutes > 43200
  )
    return Promise.resolve(
      invalid("Khoảng cách nhắc phải là số phút nguyên từ 0 đến 43200.")
    );
  return requestJson<ReminderRule>(`${admin}/rules/${encodeURIComponent(id)}`, {
    method: "PUT",
    body: { enabled: body.enabled, minimumGapMinutes: body.minimumGapMinutes },
    signal,
    validate: isReminderRule,
  });
}
export function fetchQuotaPolicy(signal?: AbortSignal) {
  return requestJson<QuotaPolicy>(`${admin}/policy`, {
    signal,
    validate: isQuotaPolicy,
  });
}
export function updateQuotaPolicy(body: QuotaPolicy, signal?: AbortSignal) {
  const error = validateQuotaPolicy(body);
  if (error) return Promise.resolve(invalid(error));
  const { userDailyEmailLimit, userDailyInAppLimit, globalDailyEmailLimit } =
    body;
  return requestJson<QuotaPolicy>(`${admin}/policy`, {
    method: "PUT",
    body: { userDailyEmailLimit, userDailyInAppLimit, globalDailyEmailLimit },
    signal,
    validate: isQuotaPolicy,
  });
}
export function fetchQuotaUsage(signal?: AbortSignal) {
  return requestJson<QuotaUsage>(`${admin}/usage`, {
    signal,
    validate: isQuotaUsage,
  });
}
