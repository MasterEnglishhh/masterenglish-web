import { z } from "zod";
import type { PageResponse } from "@/lib/http/http";

export interface FeatureFlag {
  key: string;
  name: string;
  description: string;
  enabled: boolean;
  category: string;
  updatedAt: string;
  /** `false`: máy chủ chỉ cho xem cờ này. Bản API cũ không gửi field. */
  controllable?: boolean;
}

export interface StorageQuota {
  bucket: string;
  usedBytes: number;
  maxBytes: number;
  usedFormatted: string;
  limitFormatted: string;
  percentUsed: number;
  filesCount: number;
}

export interface AiQuotaMetric {
  provider: string;
  model: string;
  dailyTokenUsage: number;
  dailyTokenLimit: number;
  percentUsed: number;
  resetHours: number;
}

/** "ALL" hoặc một khóa của AUDIT_ENTITY_LABELS. */
export type AuditEntityFilter = string;

export interface AuditLogEntry {
  id: string;
  actorEmail: string;
  action: string;
  entityType: string;
  entityId?: string | null;
  details: string;
  ipAddress?: string | null;
  timestamp: string;
  severity: "INFO" | "WARNING" | "CRITICAL";
}

export interface SystemResource<T> {
  data: T | null;
  isLoading: boolean;
  error: string | null;
  reload: () => void;
}

export interface AiQuotaConfig {
  masterEnabled: boolean;
  providerAvailable: boolean;
  budgetConfigured: boolean;
  flagEnabled: boolean;
}

/** Tám hạn mức AI; chi phí tính bằng micro-USD (1 000 000 micro-USD = 1 USD). */
export interface AiQuotaPolicy {
  userDailyRequests: number;
  globalDailyRequests: number;
  userDailyTokens: number;
  globalDailyTokens: number;
  userDailyCostMicros: number;
  globalDailyCostMicros: number;
  userConcurrency: number;
  globalConcurrency: number;
}

export const AI_QUOTA_KEYS = [
  "userDailyRequests",
  "globalDailyRequests",
  "userDailyTokens",
  "globalDailyTokens",
  "userDailyCostMicros",
  "globalDailyCostMicros",
  "userConcurrency",
  "globalConcurrency",
] as const satisfies readonly (keyof AiQuotaPolicy)[];

export const AI_QUOTA_MAX = 1_000_000_000_000;

const isoDateString = z
  .string()
  .refine((value) => Number.isFinite(Date.parse(value)));
const nonNegativeInt = z.number().int().min(0);
const aiQuotaLimitSchema = z.number().int().min(0).max(AI_QUOTA_MAX);

export const featureFlagSchema: z.ZodType<FeatureFlag> = z.object({
  key: z.string(),
  name: z.string(),
  description: z.string(),
  enabled: z.boolean(),
  category: z.string(),
  updatedAt: isoDateString,
  controllable: z.boolean().optional(),
});

export const featureFlagListSchema: z.ZodType<FeatureFlag[]> =
  z.array(featureFlagSchema);

export const storageQuotaSchema: z.ZodType<StorageQuota> = z.object({
  bucket: z.string(),
  usedBytes: nonNegativeInt,
  maxBytes: nonNegativeInt,
  usedFormatted: z.string(),
  limitFormatted: z.string(),
  percentUsed: z.number().finite(),
  filesCount: nonNegativeInt,
});

export const aiQuotaMetricSchema: z.ZodType<AiQuotaMetric> = z.object({
  provider: z.string(),
  model: z.string(),
  dailyTokenUsage: nonNegativeInt,
  dailyTokenLimit: nonNegativeInt,
  percentUsed: z.number().finite(),
  resetHours: nonNegativeInt,
});

export const aiQuotaMetricListSchema: z.ZodType<AiQuotaMetric[]> =
  z.array(aiQuotaMetricSchema);

export const auditLogEntrySchema: z.ZodType<AuditLogEntry> = z.object({
  id: z.string().uuid(),
  actorEmail: z.string(),
  action: z.string(),
  entityType: z.string(),
  entityId: z.string().uuid().nullish(),
  details: z.string(),
  ipAddress: z.string().nullish(),
  timestamp: isoDateString,
  severity: z.enum(["INFO", "WARNING", "CRITICAL"]),
});

export const auditLogPageSchema: z.ZodType<PageResponse<AuditLogEntry>> =
  z.object({
    items: z.array(auditLogEntrySchema),
    page: nonNegativeInt,
    size: nonNegativeInt,
    totalItems: nonNegativeInt,
    totalPages: nonNegativeInt,
    hasNext: z.boolean(),
  });

export const aiQuotaConfigSchema: z.ZodType<AiQuotaConfig> = z.object({
  masterEnabled: z.boolean(),
  providerAvailable: z.boolean(),
  budgetConfigured: z.boolean(),
  flagEnabled: z.boolean(),
});

export const aiQuotaPolicySchema: z.ZodType<AiQuotaPolicy> = z.object({
  userDailyRequests: aiQuotaLimitSchema,
  globalDailyRequests: aiQuotaLimitSchema,
  userDailyTokens: aiQuotaLimitSchema,
  globalDailyTokens: aiQuotaLimitSchema,
  userDailyCostMicros: aiQuotaLimitSchema,
  globalDailyCostMicros: aiQuotaLimitSchema,
  userConcurrency: aiQuotaLimitSchema,
  globalConcurrency: aiQuotaLimitSchema,
});
