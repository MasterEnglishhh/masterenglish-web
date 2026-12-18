import { requestJson, type PageResponse } from "@/lib/http/http";
import { toApiResult, type ApiResult } from "@/lib/http/result";
import {
  AI_QUOTA_KEYS,
  aiQuotaConfigSchema,
  aiQuotaMetricListSchema,
  aiQuotaPolicySchema,
  auditLogPageSchema,
  featureFlagListSchema,
  featureFlagSchema,
  storageQuotaSchema,
  type AiQuotaConfig,
  type AiQuotaMetric,
  type AiQuotaPolicy,
  type AuditLogEntry,
  type FeatureFlag,
  type StorageQuota,
} from "./system.model";

const ADMIN_RESULT_OPTIONS = {
  fallback5xxMessage: "Dịch vụ quản trị đang gián đoạn. Vui lòng thử lại sau.",
};

export async function fetchFeatureFlags(): Promise<ApiResult<FeatureFlag[]>> {
  const outcome = await requestJson<FeatureFlag[]>(
    "/api/v1/admin/system/feature-flags",
    {
      validate: (data) => featureFlagListSchema.safeParse(data).success,
    }
  );
  return toApiResult(outcome, ADMIN_RESULT_OPTIONS);
}

export async function updateFeatureFlag(
  key: string,
  enabled: boolean
): Promise<ApiResult<FeatureFlag>> {
  const outcome = await requestJson<FeatureFlag>(
    `/api/v1/admin/system/feature-flags/${encodeURIComponent(key)}`,
    {
      method: "PUT",
      body: { enabled },
      validate: (data) => {
        const parsed = featureFlagSchema.safeParse(data);
        return parsed.success && parsed.data.key === key;
      },
    }
  );
  return toApiResult(outcome, ADMIN_RESULT_OPTIONS);
}

export async function fetchStorageQuota(): Promise<ApiResult<StorageQuota>> {
  const outcome = await requestJson<StorageQuota>(
    "/api/v1/admin/system/quotas/storage",
    {
      validate: (data) => storageQuotaSchema.safeParse(data).success,
    }
  );
  return toApiResult(outcome, ADMIN_RESULT_OPTIONS);
}

export async function fetchAiQuotaMetrics(): Promise<
  ApiResult<AiQuotaMetric[]>
> {
  const outcome = await requestJson<AiQuotaMetric[]>(
    "/api/v1/admin/system/quotas/ai",
    {
      validate: (data) => aiQuotaMetricListSchema.safeParse(data).success,
    }
  );
  return toApiResult(outcome, ADMIN_RESULT_OPTIONS);
}

export async function fetchAuditLogs(
  search?: string,
  entityType?: string,
  page = 0,
  size = 10
): Promise<ApiResult<PageResponse<AuditLogEntry>>> {
  const params = new URLSearchParams();
  if (search && search.trim()) params.set("search", search.trim());
  if (entityType && entityType !== "ALL") params.set("entityType", entityType);
  params.set("page", page.toString());
  params.set("size", size.toString());
  const outcome = await requestJson<PageResponse<AuditLogEntry>>(
    `/api/v1/admin/system/audit-logs?${params.toString()}`,
    { validate: (data) => auditLogPageSchema.safeParse(data).success }
  );
  return toApiResult(outcome, ADMIN_RESULT_OPTIONS);
}

export async function fetchAiQuotaConfig(): Promise<ApiResult<AiQuotaConfig>> {
  const outcome = await requestJson<AiQuotaConfig>(
    "/api/v1/admin/system/quotas/ai/config",
    {
      validate: (data) => aiQuotaConfigSchema.safeParse(data).success,
    }
  );
  return toApiResult(outcome, ADMIN_RESULT_OPTIONS);
}

export async function fetchAiQuotaPolicy(): Promise<ApiResult<AiQuotaPolicy>> {
  const outcome = await requestJson<AiQuotaPolicy>(
    "/api/v1/admin/system/quotas/ai/policy",
    {
      validate: (data) => aiQuotaPolicySchema.safeParse(data).success,
    }
  );
  return toApiResult(outcome, ADMIN_RESULT_OPTIONS);
}

export async function updateAiQuotaPolicy(
  policy: AiQuotaPolicy
): Promise<ApiResult<AiQuotaPolicy>> {
  const parsed = aiQuotaPolicySchema.safeParse(policy);
  if (!parsed.success) {
    return {
      ok: false,
      error: {
        code: "VALIDATION_ERROR",
        message: "Mỗi hạn mức phải là số nguyên từ 0 đến 1 000 000 000 000.",
        status: 400,
        retryable: false,
      },
    };
  }
  const body = Object.fromEntries(
    AI_QUOTA_KEYS.map((key) => [key, parsed.data[key]])
  );
  const outcome = await requestJson<AiQuotaPolicy>(
    "/api/v1/admin/system/quotas/ai/policy",
    {
      method: "PUT",
      body,
      validate: (data) => aiQuotaPolicySchema.safeParse(data).success,
    }
  );
  return toApiResult(outcome, ADMIN_RESULT_OPTIONS);
}
