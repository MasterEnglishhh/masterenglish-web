import { isRecord, isUuid } from "../../../lib/http/api-validation.ts";
import type { AdminOverviewAnalytics } from "../types/admin";
import type { AdminUser } from "../types/user-management";
import type { AiQuotaPolicy, FeatureFlag } from "../types/system-policy";

const isString = (value: unknown): value is string => typeof value === "string";
const isNumber = (value: unknown) =>
  typeof value === "number" && Number.isFinite(value);
const isCount = (value: unknown) =>
  typeof value === "number" && Number.isInteger(value) && value >= 0;
const isDate = (value: unknown) =>
  isString(value) && Number.isFinite(Date.parse(value));
const isNullable = (value: unknown, check: (value: unknown) => boolean) =>
  value == null || check(value);
const isOneOf = (value: unknown, ...choices: string[]) =>
  isString(value) && choices.includes(value);

export function isAdminUser(value: unknown): value is AdminUser {
  return (
    isRecord(value) &&
    isUuid(value.id) &&
    [value.email, value.displayName].every(isString) &&
    [value.firstName, value.lastName, value.phone, value.lockReason].every(
      (field) => isNullable(field, isString)
    ) &&
    [value.lastLoginAt, value.lockedUntil].every((field) =>
      isNullable(field, isDate)
    ) &&
    isOneOf(
      value.status,
      "ACTIVE",
      "LOCKED",
      "DISABLED",
      "PENDING_VERIFICATION"
    ) &&
    Array.isArray(value.roles) &&
    value.roles.every((role) =>
      isOneOf(role, "LEARNER", "CONTENT_ADMIN", "SYSTEM_ADMIN")
    ) &&
    isCount(value.authVersion) &&
    isCount(value.activeSessionsCount) &&
    isDate(value.createdAt)
  );
}

export function isAdminKpi(value: unknown) {
  return (
    isRecord(value) &&
    [value.id, value.title, value.value].every(isString) &&
    isNullable(value.subValue, isString) &&
    isNullable(value.trendText, isString) &&
    isNullable(value.changePercent, isNumber) &&
    isNullable(value.trendDirection, (direction) =>
      isOneOf(direction, "up", "down", "neutral")
    ) &&
    isOneOf(
      value.iconName,
      "users",
      "book-open",
      "database",
      "shield-check",
      "cpu",
      "sparkles"
    )
  );
}

export function isRecentActivity(value: unknown) {
  return (
    isRecord(value) &&
    [
      value.id,
      value.actorEmail,
      value.actorName,
      value.action,
      value.target,
    ].every(isString) &&
    isOneOf(value.module, "IDENTITY", "CONTENT", "SYSTEM", "SECURITY") &&
    isDate(value.timestamp) &&
    isOneOf(value.status, "SUCCESS", "WARNING", "INFO")
  );
}

const isRevisionStatus = (value: unknown) =>
  isOneOf(
    value,
    "DRAFT",
    "IN_REVIEW",
    "APPROVED",
    "REJECTED",
    "PUBLISHED",
    "ARCHIVED"
  );

export function isContentItem(value: unknown) {
  return (
    isRecord(value) &&
    isUuid(value.id) &&
    [value.title, value.code, value.summary, value.author].every(isString) &&
    isOneOf(value.module, "VOCABULARY", "GRAMMAR", "PRACTICE") &&
    isOneOf(
      value.type,
      "WORD",
      "DECK",
      "GRAMMAR_TOPIC",
      "GRAMMAR_LESSON",
      "QUESTION",
      "QUESTION_GROUP",
      "PRACTICE_SET"
    ) &&
    isRevisionStatus(value.status) &&
    isCount(value.versionNo) &&
    isDate(value.updatedAt) &&
    isNullable(value.reviewer, isString) &&
    isNullable(value.level, isString) &&
    isNullable(value.latestRevisionId, isUuid)
  );
}

export function isAdminRevision(value: unknown) {
  return (
    isRecord(value) &&
    isUuid(value.revisionId) &&
    isUuid(value.contentItemId) &&
    isRevisionStatus(value.status) &&
    isCount(value.versionNo) &&
    isNullable(value.reviewNote, isString) &&
    isNullable(value.publishedAt, isDate) &&
    isDate(value.updatedAt)
  );
}

export function isAdminMessage(value: unknown) {
  return isRecord(value) && isString(value.message);
}

export function isFeatureFlag(value: unknown): value is FeatureFlag {
  return (
    isRecord(value) &&
    [value.key, value.name, value.description].every(isString) &&
    typeof value.enabled === "boolean" &&
    isString(value.category) &&
    isDate(value.updatedAt) &&
    (value.controllable === undefined || typeof value.controllable === "boolean")
  );
}

export function isStorageQuota(value: unknown) {
  return (
    isRecord(value) &&
    [value.bucket, value.usedFormatted, value.limitFormatted].every(isString) &&
    [value.usedBytes, value.maxBytes, value.filesCount].every(isCount) &&
    isNumber(value.percentUsed)
  );
}

export function isAiQuotaMetric(value: unknown) {
  return (
    isRecord(value) &&
    [value.provider, value.model].every(isString) &&
    [value.dailyTokenUsage, value.dailyTokenLimit, value.resetHours].every(
      isCount
    ) &&
    isNumber(value.percentUsed)
  );
}

export function isAuditLogEntry(value: unknown) {
  return (
    isRecord(value) &&
    isUuid(value.id) &&
    [value.actorEmail, value.action, value.details, value.entityType].every(
      isString
    ) &&
    isNullable(value.entityId, isUuid) &&
    isNullable(value.ipAddress, isString) &&
    isDate(value.timestamp) &&
    isOneOf(value.severity, "INFO", "WARNING", "CRITICAL")
  );
}

export function isContentSource(value: unknown) {
  return (
    isRecord(value) &&
    isUuid(value.id) &&
    [value.title, value.sourceType, value.status].every(isString) &&
    [value.licenseCode, value.sourceUrl, value.author].every((field) =>
      isNullable(field, isString)
    ) &&
    isDate(value.createdAt)
  );
}

const isContentTypeValue = (value: unknown) =>
  isOneOf(
    value,
    "WORD",
    "DECK",
    "GRAMMAR_TOPIC",
    "GRAMMAR_LESSON",
    "QUESTION",
    "QUESTION_GROUP",
    "PRACTICE_SET"
  );

export function isAdminContentDetail(value: unknown) {
  return (
    isRecord(value) &&
    isUuid(value.id) &&
    isUuid(value.revisionId) &&
    isContentTypeValue(value.contentType) &&
    isRevisionStatus(value.status) &&
    [value.versionNo, value.version, value.itemVersion].every(isCount) &&
    isRecord(value.data) &&
    Array.isArray(value.sourceIds) &&
    value.sourceIds.every(isUuid) &&
    isNullable(value.changeSummary, isString) &&
    isUuid(value.createdBy) &&
    isNullable(value.reviewedBy, isUuid) &&
    [value.reviewedAt, value.publishedAt].every((f) => isNullable(f, isDate)) &&
    isNullable(value.reviewNote, isString) &&
    isDate(value.createdAt) &&
    isDate(value.updatedAt)
  );
}

export function isAdminRevisionHistory(value: unknown) {
  return (
    isRecord(value) &&
    isUuid(value.revisionId) &&
    isUuid(value.contentItemId) &&
    [value.versionNo, value.version].every(isCount) &&
    isRevisionStatus(value.status) &&
    isNullable(value.changeSummary, isString) &&
    Array.isArray(value.sourceIds) &&
    value.sourceIds.every(isUuid) &&
    isUuid(value.createdBy) &&
    isNullable(value.reviewedBy, isUuid) &&
    [value.reviewedAt, value.publishedAt].every((f) => isNullable(f, isDate)) &&
    isNullable(value.reviewNote, isString) &&
    isDate(value.createdAt) &&
    isDate(value.updatedAt)
  );
}

export function isAdminValidationResult(value: unknown) {
  return (
    isRecord(value) &&
    typeof value.valid === "boolean" &&
    Array.isArray(value.errors) &&
    value.errors.every(
      (e) => isRecord(e) && isString(e.field) && isString(e.message)
    )
  );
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

const AI_QUOTA_MAX = 1_000_000_000_000;

export function isAiQuotaLimit(value: unknown): value is number {
  return (
    typeof value === "number" &&
    Number.isInteger(value) &&
    value >= 0 &&
    value <= AI_QUOTA_MAX
  );
}

export function isAiQuotaConfig(value: unknown) {
  return (
    isRecord(value) &&
    [
      value.masterEnabled,
      value.providerAvailable,
      value.budgetConfigured,
      value.flagEnabled,
    ].every((flag) => typeof flag === "boolean")
  );
}

export function isAiQuotaPolicy(value: unknown): value is AiQuotaPolicy {
  return isRecord(value) && AI_QUOTA_KEYS.every((key) => isAiQuotaLimit(value[key]));
}

const isLabelCount = (value: unknown) =>
  isRecord(value) && isString(value.key) && isCount(value.count);

const isDailyCount = (value: unknown) =>
  isRecord(value) && isString(value.date) && isCount(value.count);

const isCategoryAttemptStats = (value: unknown) =>
  isRecord(value) &&
  isString(value.category) &&
  isCount(value.submittedCount) &&
  isNullable(value.accuracyPercent, isCount);

const isDailyAttemptStats = (value: unknown) =>
  isRecord(value) &&
  isString(value.date) &&
  isCount(value.submittedCount) &&
  isNullable(value.accuracyPercent, isCount);

export function isAdminOverviewAnalytics(
  value: unknown
): value is AdminOverviewAnalytics {
  if (!isRecord(value)) return false;
  if (!isCount(value.periodDays) || !isString(value.timezone)) return false;
  if (!isRecord(value.users) || !isRecord(value.content) || !isRecord(value.practice)) {
    return false;
  }

  const usersOk =
    isCount(value.users.newUsersInPeriod) &&
    Array.isArray(value.users.statusBreakdown) &&
    value.users.statusBreakdown.every(isLabelCount) &&
    Array.isArray(value.users.roleBreakdown) &&
    value.users.roleBreakdown.every(isLabelCount) &&
    Array.isArray(value.users.dailyRegistrations) &&
    value.users.dailyRegistrations.every(isDailyCount);

  const contentOk =
    [
      value.content.totalActiveItems,
      value.content.publishedItems,
      value.content.inReviewItems,
      value.content.draftItems,
      value.content.archivedItems,
    ].every(isCount) &&
    Array.isArray(value.content.typeBreakdown) &&
    value.content.typeBreakdown.every(isLabelCount) &&
    Array.isArray(value.content.statusBreakdown) &&
    value.content.statusBreakdown.every(isLabelCount);

  const practiceOk =
    [
      value.practice.totalAttempts,
      value.practice.submittedAttempts,
      value.practice.inProgressAttempts,
      value.practice.abandonedAttempts,
    ].every(isCount) &&
    isNullable(value.practice.averageAccuracyPercent, isCount) &&
    Array.isArray(value.practice.categoryBreakdown) &&
    value.practice.categoryBreakdown.every(isCategoryAttemptStats) &&
    Array.isArray(value.practice.dailyAttempts) &&
    value.practice.dailyAttempts.every(isDailyAttemptStats);

  return usersOk && contentOk && practiceOk;
}
