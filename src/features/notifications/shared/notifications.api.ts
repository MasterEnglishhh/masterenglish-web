import { z } from "zod";
import { isPageResponse, isUuid } from "@/lib/http/api-validation";
import { requestJson, type PageResponse } from "@/lib/http/http";
import { toApiResult, type ApiResult } from "@/lib/http/result";
import {
  adminDeliverySchema,
  adminReminderHistorySchema,
  notificationItemSchema,
  notificationPreferencesSchema,
  quotaPolicySchema,
  quotaUsageSchema,
  reminderHistorySchema,
  reminderRuleSchema,
  reminderRuleUpdateSchema,
  unreadCountSchema,
  validatePreferences,
  validateQuotaPolicy,
  type AdminDelivery,
  type AdminReminderHistory,
  type NotificationFilters,
  type NotificationItem,
  type NotificationPreferences,
  type NotificationPreferencesInput,
  type QuotaPolicy,
  type QuotaUsage,
  type ReminderHistory,
  type ReminderRule,
} from "./notifications.model";

export { validatePreferences } from "./notifications.model";

const learner = "/api/v1/notifications";
const admin = "/api/v1/admin/notifications";
const NOTIFICATION_RESULT_OPTIONS = {
  fallback5xxMessage: "Dịch vụ thông báo tạm gián đoạn. Vui lòng thử lại sau.",
};

const invalid = <T = never>(message: string): ApiResult<T> => ({
  ok: false,
  error: {
    code: "VALIDATION_ERROR",
    message,
    status: 400,
    retryable: false,
  },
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

export async function fetchNotifications(
  filters: NotificationFilters = {},
  signal?: AbortSignal
): Promise<ApiResult<PageResponse<NotificationItem>>> {
  const outcome = await requestJson<PageResponse<NotificationItem>>(
    `${learner}${query(filters, ["type", "unreadOnly", ...paging])}`,
    {
      signal,
      validate: (data): data is PageResponse<NotificationItem> =>
        isPageResponse(
          data,
          (item): item is NotificationItem =>
            notificationItemSchema.safeParse(item).success
        ),
    }
  );
  return toApiResult(outcome, NOTIFICATION_RESULT_OPTIONS);
}

export async function fetchUnreadCount(
  signal?: AbortSignal
): Promise<ApiResult<{ count: number }>> {
  const outcome = await requestJson<{ count: number }>(
    `${learner}/unread-count`,
    {
      signal,
      validate: (data): data is { count: number } =>
        unreadCountSchema.safeParse(data).success,
    }
  );
  return toApiResult(outcome, NOTIFICATION_RESULT_OPTIONS);
}

export async function markNotificationRead(
  id: string,
  signal?: AbortSignal
): Promise<ApiResult<void>> {
  if (!isUuid(id)) return invalid("Mã thông báo không hợp lệ.");
  const outcome = await requestJson<void>(
    `${learner}/${encodeURIComponent(id)}/read`,
    {
      method: "POST",
      signal,
      validate: (data): data is void => data === undefined,
    }
  );
  return toApiResult(outcome, NOTIFICATION_RESULT_OPTIONS);
}

export async function markAllNotificationsRead(
  signal?: AbortSignal
): Promise<ApiResult<void>> {
  const outcome = await requestJson<void>(`${learner}/read-all`, {
    method: "POST",
    signal,
    validate: (data): data is void => data === undefined,
  });
  return toApiResult(outcome, NOTIFICATION_RESULT_OPTIONS);
}

export async function fetchNotificationPreferences(
  signal?: AbortSignal
): Promise<ApiResult<NotificationPreferences>> {
  const outcome = await requestJson<NotificationPreferences>(
    `${learner}/preferences`,
    {
      signal,
      validate: (data): data is NotificationPreferences =>
        notificationPreferencesSchema.safeParse(data).success,
    }
  );
  return toApiResult(outcome, NOTIFICATION_RESULT_OPTIONS);
}

export async function updateNotificationPreferences(
  body: NotificationPreferencesInput,
  signal?: AbortSignal
): Promise<ApiResult<NotificationPreferences>> {
  const error = validatePreferences(body);
  if (error) return invalid(error);
  const {
    inAppEnabled,
    emailEnabled,
    contentNotificationsEnabled,
    dailyReminderTime,
    timezone,
    quietHoursStart,
    quietHoursEnd,
  } = body;
  const outcome = await requestJson<NotificationPreferences>(
    `${learner}/preferences`,
    {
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
      validate: (data): data is NotificationPreferences =>
        notificationPreferencesSchema.safeParse(data).success,
    }
  );
  return toApiResult(outcome, NOTIFICATION_RESULT_OPTIONS);
}

export async function fetchReminderHistory(
  filters: NotificationFilters = {},
  signal?: AbortSignal
): Promise<ApiResult<PageResponse<ReminderHistory>>> {
  const outcome = await requestJson<PageResponse<ReminderHistory>>(
    `${learner}/reminders/history${query(filters, [...range, "ruleCode"])}`,
    {
      signal,
      validate: (data): data is PageResponse<ReminderHistory> =>
        isPageResponse(
          data,
          (item): item is ReminderHistory =>
            reminderHistorySchema.safeParse(item).success
        ),
    }
  );
  return toApiResult(outcome, NOTIFICATION_RESULT_OPTIONS);
}

export async function fetchAdminDeliveries(
  filters: NotificationFilters = {},
  signal?: AbortSignal
): Promise<ApiResult<PageResponse<AdminDelivery>>> {
  const outcome = await requestJson<PageResponse<AdminDelivery>>(
    `${admin}/deliveries${query(filters, [...range, "channel"])}`,
    {
      signal,
      validate: (data): data is PageResponse<AdminDelivery> =>
        isPageResponse(
          data,
          (item): item is AdminDelivery =>
            adminDeliverySchema.safeParse(item).success
        ),
    }
  );
  return toApiResult(outcome, NOTIFICATION_RESULT_OPTIONS);
}

export async function fetchAdminReminderHistory(
  filters: NotificationFilters = {},
  signal?: AbortSignal
): Promise<ApiResult<PageResponse<AdminReminderHistory>>> {
  const outcome = await requestJson<PageResponse<AdminReminderHistory>>(
    `${admin}/history${query(filters, [...range, "userId", "ruleId"])}`,
    {
      signal,
      validate: (data): data is PageResponse<AdminReminderHistory> =>
        isPageResponse(
          data,
          (item): item is AdminReminderHistory =>
            adminReminderHistorySchema.safeParse(item).success
        ),
    }
  );
  return toApiResult(outcome, NOTIFICATION_RESULT_OPTIONS);
}

const users = "/api/v1/admin/users";
const userRefSchema = z.object({
  id: z.string().refine(isUuid),
  email: z.string(),
});

/** `data: null` khi không có tài khoản trùng đúng email. */
export async function findUserIdByEmail(
  email: string,
  signal?: AbortSignal
): Promise<ApiResult<string | null>> {
  const wanted = email.trim().toLowerCase();
  const outcome = await requestJson<
    PageResponse<{ id: string; email: string }>
  >(`${users}?${new URLSearchParams({ search: wanted, size: "20" })}`, {
    signal,
    validate: (data): data is PageResponse<{ id: string; email: string }> =>
      isPageResponse(
        data,
        (item): item is { id: string; email: string } =>
          userRefSchema.safeParse(item).success
      ),
  });
  const result = toApiResult(outcome, NOTIFICATION_RESULT_OPTIONS);
  if (!result.ok) return result;
  const match = result.data.items.find(
    (user) => user.email.toLowerCase() === wanted
  );
  return { ok: true, data: match?.id ?? null };
}

export async function fetchUserEmail(
  id: string,
  signal?: AbortSignal
): Promise<ApiResult<{ id: string; email: string }>> {
  const outcome = await requestJson<{ id: string; email: string }>(
    `${users}/${encodeURIComponent(id)}`,
    {
      signal,
      validate: (data): data is { id: string; email: string } =>
        userRefSchema.safeParse(data).success,
    }
  );
  return toApiResult(outcome, NOTIFICATION_RESULT_OPTIONS);
}

export async function fetchReminderRules(
  signal?: AbortSignal
): Promise<ApiResult<ReminderRule[]>> {
  const outcome = await requestJson<ReminderRule[]>(`${admin}/rules`, {
    signal,
    validate: (data): data is ReminderRule[] =>
      Array.isArray(data) &&
      data.every((item) => reminderRuleSchema.safeParse(item).success),
  });
  return toApiResult(outcome, NOTIFICATION_RESULT_OPTIONS);
}

export async function fetchReminderRule(
  id: string,
  signal?: AbortSignal
): Promise<ApiResult<ReminderRule>> {
  if (!isUuid(id)) return invalid("Mã quy tắc không hợp lệ.");
  const outcome = await requestJson<ReminderRule>(
    `${admin}/rules/${encodeURIComponent(id)}`,
    {
      signal,
      validate: (data): data is ReminderRule =>
        reminderRuleSchema.safeParse(data).success,
    }
  );
  return toApiResult(outcome, NOTIFICATION_RESULT_OPTIONS);
}

export async function updateReminderRule(
  id: string,
  body: Pick<ReminderRule, "enabled" | "minimumGapMinutes">,
  signal?: AbortSignal
): Promise<ApiResult<ReminderRule>> {
  if (!isUuid(id) || !reminderRuleUpdateSchema.safeParse(body).success) {
    return invalid("Khoảng cách nhắc phải là số phút nguyên từ 0 đến 43200.");
  }
  const outcome = await requestJson<ReminderRule>(
    `${admin}/rules/${encodeURIComponent(id)}`,
    {
      method: "PUT",
      body: {
        enabled: body.enabled,
        minimumGapMinutes: body.minimumGapMinutes,
      },
      signal,
      validate: (data): data is ReminderRule =>
        reminderRuleSchema.safeParse(data).success,
    }
  );
  return toApiResult(outcome, NOTIFICATION_RESULT_OPTIONS);
}

export async function fetchQuotaPolicy(
  signal?: AbortSignal
): Promise<ApiResult<QuotaPolicy>> {
  const outcome = await requestJson<QuotaPolicy>(`${admin}/policy`, {
    signal,
    validate: (data): data is QuotaPolicy =>
      quotaPolicySchema.safeParse(data).success,
  });
  return toApiResult(outcome, NOTIFICATION_RESULT_OPTIONS);
}

export async function updateQuotaPolicy(
  body: QuotaPolicy,
  signal?: AbortSignal
): Promise<ApiResult<QuotaPolicy>> {
  const error = validateQuotaPolicy(body);
  if (error) return invalid(error);
  const { userDailyEmailLimit, userDailyInAppLimit, globalDailyEmailLimit } =
    body;
  const outcome = await requestJson<QuotaPolicy>(`${admin}/policy`, {
    method: "PUT",
    body: { userDailyEmailLimit, userDailyInAppLimit, globalDailyEmailLimit },
    signal,
    validate: (data): data is QuotaPolicy =>
      quotaPolicySchema.safeParse(data).success,
  });
  return toApiResult(outcome, NOTIFICATION_RESULT_OPTIONS);
}

export async function fetchQuotaUsage(
  signal?: AbortSignal
): Promise<ApiResult<QuotaUsage>> {
  const outcome = await requestJson<QuotaUsage>(`${admin}/usage`, {
    signal,
    validate: (data): data is QuotaUsage =>
      quotaUsageSchema.safeParse(data).success,
  });
  return toApiResult(outcome, NOTIFICATION_RESULT_OPTIONS);
}
