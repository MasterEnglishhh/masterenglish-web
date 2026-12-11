import type { PageResponse } from "../../../lib/http/http.ts";
import { isPageResponse, isRecord } from "../../../lib/http/api-validation.ts";
import { requestWithAuth, type AdminResult } from "./admin-client.ts";
import {
  isAdminContentDetail,
  isAdminMessage,
  isAdminRevision,
  isAdminRevisionHistory,
  isAdminValidationResult,
  isContentItem,
} from "./admin-validation.ts";
import type {
  AdminContentDetail,
  AdminRevisionDto,
  AdminRevisionHistory,
  AdminValidationResult,
  ContentItem,
  CreateRevisionFromPublishedPayload,
  CreateStructuredDraftPayload,
  UpdateRevisionDraftPayload,
} from "../types/content-ops";

export function fetchContentItemDetail(
  itemId: string
): Promise<AdminResult<AdminContentDetail>> {
  return requestWithAuth<AdminContentDetail>(
    `/api/v1/admin/content/items/${encodeURIComponent(itemId)}`,
    { validate: isAdminContentDetail }
  );
}

export function fetchContentRevisions(
  itemId: string,
  page = 0,
  size = 10
): Promise<AdminResult<PageResponse<AdminRevisionHistory>>> {
  const params = new URLSearchParams({
    page: String(page),
    size: String(size),
  });
  return requestWithAuth<PageResponse<AdminRevisionHistory>>(
    `/api/v1/admin/content/items/${encodeURIComponent(itemId)}/revisions?${params}`,
    { validate: (data) => isPageResponse(data, isAdminRevisionHistory) }
  );
}

export function createGrammarTopicDraft(
  payload: CreateStructuredDraftPayload
): Promise<AdminResult<ContentItem>> {
  return requestWithAuth<ContentItem>("/api/v1/admin/content/grammar/topics", {
    method: "POST",
    body: payload,
    validate: isContentItem,
  });
}

export function createGrammarLessonDraft(
  payload: CreateStructuredDraftPayload
): Promise<AdminResult<ContentItem>> {
  return requestWithAuth<ContentItem>("/api/v1/admin/content/grammar/lessons", {
    method: "POST",
    body: payload,
    validate: isContentItem,
  });
}

export function createQuestionDraft(
  payload: CreateStructuredDraftPayload
): Promise<AdminResult<ContentItem>> {
  return requestWithAuth<ContentItem>("/api/v1/admin/content/questions", {
    method: "POST",
    body: payload,
    validate: isContentItem,
  });
}

export function createQuestionGroupDraft(
  payload: CreateStructuredDraftPayload
): Promise<AdminResult<ContentItem>> {
  return requestWithAuth<ContentItem>("/api/v1/admin/content/question-groups", {
    method: "POST",
    body: payload,
    validate: isContentItem,
  });
}

export function createPracticeSetDraft(
  payload: CreateStructuredDraftPayload
): Promise<AdminResult<ContentItem>> {
  return requestWithAuth<ContentItem>("/api/v1/admin/content/practice-sets", {
    method: "POST",
    body: payload,
    validate: isContentItem,
  });
}

export function updateDraftRevision(
  revisionId: string,
  payload: UpdateRevisionDraftPayload
): Promise<AdminResult<AdminRevisionDto>> {
  return requestWithAuth<AdminRevisionDto>(
    `/api/v1/admin/content/revisions/${encodeURIComponent(revisionId)}`,
    {
      method: "PUT",
      body: payload,
      validate: isAdminRevision,
    }
  );
}

export function createRevisionFromPublished(
  itemId: string,
  payload: CreateRevisionFromPublishedPayload = {}
): Promise<AdminResult<AdminRevisionDto>> {
  return requestWithAuth<AdminRevisionDto>(
    `/api/v1/admin/content/items/${encodeURIComponent(itemId)}/revisions`,
    {
      method: "POST",
      body: payload,
      validate: isAdminRevision,
    }
  );
}

export function validateContentRevision(
  revisionId: string
): Promise<AdminResult<AdminValidationResult>> {
  return requestWithAuth<AdminValidationResult>(
    `/api/v1/admin/content/revisions/${encodeURIComponent(revisionId)}/validate`,
    {
      method: "POST",
      validate: isAdminValidationResult,
    }
  );
}

export function unpublishContentItem(
  itemId: string,
  reason = "Ngừng xuất bản nội dung"
): Promise<AdminResult<{ message: string }>> {
  return requestWithAuth<{ message: string }>(
    `/api/v1/admin/content/items/${encodeURIComponent(itemId)}/unpublish`,
    {
      method: "POST",
      body: { reason },
      validate: isAdminMessage,
    }
  );
}

export interface BundleIssue {
  itemId: string;
  contentType: string;
  code: string;
  message: string;
}

export interface BundleResult {
  success: boolean;
  processed: number;
  issues: BundleIssue[];
}

export const isBundleResult = (value: unknown): value is BundleResult =>
  isRecord(value) &&
  typeof value.success === "boolean" &&
  typeof value.processed === "number" &&
  Array.isArray(value.issues) &&
  value.issues.every(
    (issue) => isRecord(issue) && typeof issue.code === "string" && typeof issue.message === "string"
  );

/** Gửi duyệt hoặc duyệt kèm xuất bản mọi mục thuộc một bộ đề. */
export function runSetBundle(
  setId: string,
  action: "submit" | "publish"
): Promise<AdminResult<BundleResult>> {
  return requestWithAuth<BundleResult>(
    `/api/v1/admin/content/practice-sets/${encodeURIComponent(setId)}/bundle/${action}`,
    { method: "POST", validate: isBundleResult }
  );
}
