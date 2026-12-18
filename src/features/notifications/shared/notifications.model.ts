import { z } from "zod";
import { isUuid } from "@/lib/http/api-validation";

export const notificationTypes = [
  "REVIEW_DUE",
  "DAILY_GOAL",
  "CONTENT_NEW",
  "SYSTEM",
  "SECURITY",
] as const;
export type NotificationType = (typeof notificationTypes)[number];

export const deliveryChannels = ["IN_APP", "EMAIL"] as const;
export type DeliveryChannel = (typeof deliveryChannels)[number];

export const deliveryStatuses = [
  "PENDING",
  "PROCESSING",
  "SENT",
  "FAILED",
] as const;
export type DeliveryStatus = (typeof deliveryStatuses)[number];

export const notificationTypeSchema = z.enum(notificationTypes);
export const nonSecurityNotificationTypeSchema = notificationTypeSchema.refine(
  (value) => value !== "SECURITY"
);
export const deliveryChannelSchema = z.enum(deliveryChannels);
export const deliveryStatusSchema = z.enum(deliveryStatuses);

const uuidStringSchema = z.string().refine(isUuid);
const nullableUuidStringSchema = z.union([z.null(), uuidStringSchema]);
const nonNegativeIntSchema = z.number().int().min(0);
const instantSchema = z
  .string()
  .refine(
    (value) =>
      /^\d{4}-\d{2}-\d{2}T/.test(value) && Number.isFinite(Date.parse(value))
  );
const nullableInstantSchema = z.union([z.null(), instantSchema]);
const nullableStringSchema = z.union([z.null(), z.string()]);
const hhmmSchema = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/);
const nullableHhmmSchema = z.union([z.null(), hhmmSchema]);

export function isValidIanaTimezone(timezone: string): boolean {
  if (
    !timezone ||
    timezone.length > 60 ||
    timezone !== timezone.trim() ||
    /^(?:[+-]|SystemV\/|(?:UTC|GMT)[+-])/.test(timezone) ||
    ["EST5EDT", "CST6CDT", "MST7MDT", "PST8PDT"].includes(timezone)
  ) {
    return false;
  }
  try {
    new Intl.DateTimeFormat("vi-VN", { timeZone: timezone });
    return true;
  } catch {
    return false;
  }
}

export interface NotificationItem {
  id: string;
  type: NotificationType;
  title: string;
  body: string;
  targetUrl: string | null;
  readAt: string | null;
  createdAt: string;
}

export const notificationItemSchema = z.object({
  id: uuidStringSchema,
  type: nonSecurityNotificationTypeSchema,
  title: z.string(),
  body: z.string(),
  targetUrl: nullableStringSchema,
  readAt: nullableInstantSchema,
  createdAt: instantSchema,
});

export const unreadCountSchema = z.object({
  count: nonNegativeIntSchema,
});

export interface NotificationPreferencesInput {
  inAppEnabled: boolean;
  emailEnabled: boolean;
  contentNotificationsEnabled: boolean;
  dailyReminderTime: string | null;
  timezone: string;
  quietHoursStart: string | null;
  quietHoursEnd: string | null;
}

export interface NotificationPreferences extends NotificationPreferencesInput {
  updatedAt: string | null;
}

export const notificationPreferencesInputSchema = z.object({
  inAppEnabled: z.boolean(),
  emailEnabled: z.boolean(),
  contentNotificationsEnabled: z.boolean(),
  dailyReminderTime: nullableHhmmSchema,
  timezone: z.string().refine(isValidIanaTimezone),
  quietHoursStart: nullableHhmmSchema,
  quietHoursEnd: nullableHhmmSchema,
});

export const notificationPreferencesSchema = notificationPreferencesInputSchema
  .extend({ updatedAt: nullableInstantSchema })
  .superRefine((value, ctx) => {
    const err = validatePreferences(value);
    if (err) {
      ctx.addIssue({ code: z.ZodIssueCode.custom, message: err });
    }
  });

export function validatePreferences(
  value: NotificationPreferencesInput
): string | null {
  if (
    ![
      value.inAppEnabled,
      value.emailEnabled,
      value.contentNotificationsEnabled,
    ].every((v) => typeof v === "boolean")
  ) {
    return "Vui lòng chọn đầy đủ các tùy chọn thông báo.";
  }
  if (
    ![
      value.dailyReminderTime,
      value.quietHoursStart,
      value.quietHoursEnd,
    ].every((v) => nullableHhmmSchema.safeParse(v).success)
  ) {
    return "Giờ nhắc cần theo định dạng HH:mm.";
  }
  if (
    (value.quietHoursStart === null) !== (value.quietHoursEnd === null) ||
    (value.quietHoursStart !== null &&
      value.quietHoursStart === value.quietHoursEnd)
  ) {
    return "Giờ yên lặng cần đủ giờ bắt đầu và kết thúc khác nhau.";
  }
  if (
    typeof value.timezone !== "string" ||
    !isValidIanaTimezone(value.timezone)
  ) {
    return "Chọn múi giờ IANA hợp lệ, ví dụ Asia/Ho_Chi_Minh.";
  }
  return null;
}

export interface DeliveryOutcome {
  channel: DeliveryChannel;
  status: DeliveryStatus;
  attemptCount: number;
  lastFailureCode: string | null;
  sentAt: string | null;
  finishedAt: string | null;
}

export const deliveryOutcomeSchema = z.object({
  channel: deliveryChannelSchema,
  status: deliveryStatusSchema,
  attemptCount: nonNegativeIntSchema,
  lastFailureCode: nullableStringSchema,
  sentAt: nullableInstantSchema,
  finishedAt: nullableInstantSchema,
});

export interface ReminderHistory extends Omit<NotificationItem, "id"> {
  notificationId: string;
  ruleCode: string | null;
  deliveries: DeliveryOutcome[];
}

export const reminderHistorySchema = z.object({
  notificationId: uuidStringSchema,
  type: nonSecurityNotificationTypeSchema,
  title: z.string(),
  body: z.string(),
  targetUrl: nullableStringSchema,
  readAt: nullableInstantSchema,
  createdAt: instantSchema,
  ruleCode: nullableStringSchema,
  deliveries: z.array(deliveryOutcomeSchema),
});

export interface AdminDelivery extends DeliveryOutcome {
  id: string;
  notificationId: string;
  userId: string;
  type: NotificationType;
  nextRetryAt: string | null;
  providerMessageId: string | null;
  createdAt: string;
  updatedAt: string;
  userEmail?: string | null;
}

export const adminDeliverySchema = deliveryOutcomeSchema.extend({
  id: uuidStringSchema,
  notificationId: uuidStringSchema,
  userId: uuidStringSchema,
  type: notificationTypeSchema,
  nextRetryAt: nullableInstantSchema,
  providerMessageId: nullableStringSchema,
  createdAt: instantSchema,
  updatedAt: instantSchema,
  userEmail: nullableStringSchema.optional(),
});

export interface AdminReminderHistory {
  notificationId: string;
  userId: string;
  type: NotificationType;
  reminderRuleId: string | null;
  reminderRuleCode: string | null;
  targetUrl: string | null;
  readAt: string | null;
  createdAt: string;
  deliveries: DeliveryOutcome[];
  userEmail?: string | null;
}

export const adminReminderHistorySchema = z.object({
  notificationId: uuidStringSchema,
  userId: uuidStringSchema,
  reminderRuleId: nullableUuidStringSchema,
  reminderRuleCode: nullableStringSchema,
  type: nonSecurityNotificationTypeSchema,
  targetUrl: nullableStringSchema,
  readAt: nullableInstantSchema,
  createdAt: instantSchema,
  deliveries: z.array(deliveryOutcomeSchema),
  userEmail: nullableStringSchema.optional(),
});

export interface ReminderRule {
  id: string;
  code: string;
  enabled: boolean;
  minimumGapMinutes: number;
  createdAt: string;
}

export const reminderRuleSchema = z.object({
  id: uuidStringSchema,
  code: z.string(),
  enabled: z.boolean(),
  minimumGapMinutes: z.number().int().min(0).max(43200),
  createdAt: instantSchema,
});

export const reminderRuleUpdateSchema = z.object({
  enabled: z.boolean(),
  minimumGapMinutes: z
    .number({
      message: "Khoảng cách nhắc phải là số phút nguyên từ 0 đến 43200.",
    })
    .int("Khoảng cách nhắc phải là số phút nguyên từ 0 đến 43200.")
    .min(0, "Khoảng cách nhắc phải là số phút nguyên từ 0 đến 43200.")
    .max(43200, "Khoảng cách nhắc phải là số phút nguyên từ 0 đến 43200."),
});

export interface NotificationFilters {
  page?: number;
  size?: number;
  type?: string;
  unreadOnly?: boolean;
  status?: string;
  channel?: string;
  ruleCode?: string;
  ruleId?: string;
  userId?: string;
  from?: string;
  to?: string;
}

export interface QuotaPolicy {
  userDailyEmailLimit: number;
  userDailyInAppLimit: number;
  globalDailyEmailLimit: number;
}

export const quotaPolicySchema = z.object({
  userDailyEmailLimit: z.number().int().min(0).max(100),
  userDailyInAppLimit: z.number().int().min(0).max(1000),
  globalDailyEmailLimit: z.number().int().min(0).max(1000000),
});

export function validateQuotaPolicy(policy: QuotaPolicy): string | null {
  if (
    !Number.isSafeInteger(policy.userDailyEmailLimit) ||
    policy.userDailyEmailLimit < 0 ||
    policy.userDailyEmailLimit > 100
  ) {
    return "Email mỗi người mỗi ngày phải là số nguyên từ 0 đến 100.";
  }
  if (
    !Number.isSafeInteger(policy.userDailyInAppLimit) ||
    policy.userDailyInAppLimit < 0 ||
    policy.userDailyInAppLimit > 1000
  ) {
    return "Thông báo trong ứng dụng mỗi người mỗi ngày phải là số nguyên từ 0 đến 1000.";
  }
  if (
    !Number.isSafeInteger(policy.globalDailyEmailLimit) ||
    policy.globalDailyEmailLimit < 0 ||
    policy.globalDailyEmailLimit > 1000000
  ) {
    return "Email toàn hệ thống mỗi ngày phải là số nguyên từ 0 đến 1000000.";
  }
  return null;
}

/** `utcDay` là ngày theo UTC, dạng yyyy-MM-dd; bộ đếm tính trong ngày đó. */
export interface QuotaUsage {
  utcDay: string;
  inAppCreated: number;
  emailDispatches: number;
}

export const quotaUsageSchema = z.object({
  utcDay: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  inAppCreated: nonNegativeIntSchema,
  emailDispatches: nonNegativeIntSchema,
});
