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

export type AuditEntityFilter = "ALL" | "USER" | "WORD" | "DECK" | "CONTENT_REVISION" | "FEATURE_FLAG";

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
