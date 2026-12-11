import { isRecord, isUuid } from "@/lib/http/api-validation";

const isString = (value: unknown): value is string => typeof value === "string";
const isCount = (value: unknown) =>
  typeof value === "number" && Number.isInteger(value) && value >= 0;
const isDate = (value: unknown) =>
  isString(value) && Number.isFinite(Date.parse(value));
const isNullable = (value: unknown, check: (value: unknown) => boolean) =>
  value == null || check(value);
const isOneOf = (value: unknown, ...choices: string[]) =>
  isString(value) && choices.includes(value);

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
