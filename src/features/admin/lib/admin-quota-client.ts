import { requestWithAuth, type AdminResult } from "./admin-client.ts";
import {
  AI_QUOTA_KEYS,
  isAiQuotaConfig,
  isAiQuotaLimit,
  isAiQuotaPolicy,
} from "./admin-validation.ts";
import type { AiQuotaConfig, AiQuotaPolicy } from "../types/system-policy";

export function fetchAiQuotaConfig(): Promise<AdminResult<AiQuotaConfig>> {
  return requestWithAuth<AiQuotaConfig>("/api/v1/admin/system/quotas/ai/config", {
    validate: isAiQuotaConfig,
  });
}

export function fetchAiQuotaPolicy(): Promise<AdminResult<AiQuotaPolicy>> {
  return requestWithAuth<AiQuotaPolicy>("/api/v1/admin/system/quotas/ai/policy", {
    validate: isAiQuotaPolicy,
  });
}

export function updateAiQuotaPolicy(
  policy: AiQuotaPolicy
): Promise<AdminResult<AiQuotaPolicy>> {
  if (!AI_QUOTA_KEYS.every((key) => isAiQuotaLimit(policy[key]))) {
    const failure: AdminResult<AiQuotaPolicy> = {
      success: false,
      error: {
        code: "VALIDATION_ERROR",
        message: "Mỗi hạn mức phải là số nguyên từ 0 đến 1 000 000 000 000.",
        status: 400,
      },
    };
    return Promise.resolve(failure);
  }
  const body = Object.fromEntries(AI_QUOTA_KEYS.map((key) => [key, policy[key]]));
  return requestWithAuth<AiQuotaPolicy>("/api/v1/admin/system/quotas/ai/policy", {
    method: "PUT",
    body,
    validate: isAiQuotaPolicy,
  });
}
