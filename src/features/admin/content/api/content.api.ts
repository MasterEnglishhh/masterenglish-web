import { requestJson, type PageResponse } from "@/lib/http/http";
import { toApiResult, type ApiResult } from "@/lib/http/result";
import {
  adminContentDetailSchema,
  adminMessageSchema,
  adminRevisionHistoryPageSchema,
  adminRevisionSchema,
  adminValidationResultSchema,
  bundleResultSchema,
  contentItemPageSchema,
  contentItemSchema,
  type AdminContentDetail,
  type AdminRevisionDto,
  type AdminRevisionHistory,
  type AdminValidationResult,
  type BundleIssue,
  type BundleResult,
  type ContentFilterState,
  type ContentItem,
  type CreateDeckDraftPayload,
  type CreateRevisionFromPublishedPayload,
  type CreateStructuredDraftPayload,
  type CreateWordDraftPayload,
  type UpdateRevisionDraftPayload,
} from "../model/content.model";

export type { BundleIssue, BundleResult };

const ADMIN_RESULT_OPTIONS = {
  fallback5xxMessage: "Dịch vụ quản trị đang gián đoạn. Vui lòng thử lại sau.",
};

export async function fetchContentItems(
  filter: ContentFilterState
): Promise<ApiResult<PageResponse<ContentItem>>> {
  const params = new URLSearchParams();
  if (filter.search && filter.search.trim()) {
    params.set("search", filter.search.trim());
  }
  if (filter.contentType && filter.contentType !== "ALL") {
    params.set("contentType", filter.contentType);
  }
  if (filter.status && filter.status !== "ALL") {
    params.set("status", filter.status);
  }
  const page0 = Math.max(0, (filter.page || 1) - 1);
  params.set("page", page0.toString());
  params.set("size", (filter.pageSize || 10).toString());

  const outcome = await requestJson<PageResponse<ContentItem>>(
    `/api/v1/admin/content/items?${params.toString()}`,
    { validate: (data) => contentItemPageSchema.safeParse(data).success }
  );
  return toApiResult(outcome, ADMIN_RESULT_OPTIONS);
}

export async function createWordDraft(
  payload: CreateWordDraftPayload
): Promise<ApiResult<ContentItem>> {
  const outcome = await requestJson<ContentItem>(
    "/api/v1/admin/content/words",
    {
      method: "POST",
      body: payload,
      validate: (data) => contentItemSchema.safeParse(data).success,
    }
  );
  return toApiResult(outcome, ADMIN_RESULT_OPTIONS);
}

export async function createDeckDraft(
  payload: CreateDeckDraftPayload
): Promise<ApiResult<ContentItem>> {
  const outcome = await requestJson<ContentItem>(
    "/api/v1/admin/content/decks",
    {
      method: "POST",
      body: payload,
      validate: (data) => contentItemSchema.safeParse(data).success,
    }
  );
  return toApiResult(outcome, ADMIN_RESULT_OPTIONS);
}

export async function submitContentRevision(
  revisionId: string
): Promise<ApiResult<AdminRevisionDto>> {
  const outcome = await requestJson<AdminRevisionDto>(
    `/api/v1/admin/content/revisions/${encodeURIComponent(revisionId)}/submit`,
    {
      method: "POST",
      validate: (data) => adminRevisionSchema.safeParse(data).success,
    }
  );
  return toApiResult(outcome, ADMIN_RESULT_OPTIONS);
}

export async function approveContentRevision(
  revisionId: string,
  reviewNote?: string
): Promise<ApiResult<AdminRevisionDto>> {
  const outcome = await requestJson<AdminRevisionDto>(
    `/api/v1/admin/content/revisions/${encodeURIComponent(revisionId)}/approve`,
    {
      method: "POST",
      body: { reviewNote: reviewNote || "Approved" },
      validate: (data) => adminRevisionSchema.safeParse(data).success,
    }
  );
  return toApiResult(outcome, ADMIN_RESULT_OPTIONS);
}

export async function rejectContentRevision(
  revisionId: string,
  reviewNote: string
): Promise<ApiResult<AdminRevisionDto>> {
  const outcome = await requestJson<AdminRevisionDto>(
    `/api/v1/admin/content/revisions/${encodeURIComponent(revisionId)}/reject`,
    {
      method: "POST",
      body: { reviewNote },
      validate: (data) => adminRevisionSchema.safeParse(data).success,
    }
  );
  return toApiResult(outcome, ADMIN_RESULT_OPTIONS);
}

export async function publishContentRevision(
  revisionId: string
): Promise<ApiResult<AdminRevisionDto>> {
  const outcome = await requestJson<AdminRevisionDto>(
    `/api/v1/admin/content/revisions/${encodeURIComponent(revisionId)}/publish`,
    {
      method: "POST",
      validate: (data) => adminRevisionSchema.safeParse(data).success,
    }
  );
  return toApiResult(outcome, ADMIN_RESULT_OPTIONS);
}

export async function archiveContentItem(
  itemId: string,
  reason = "Lưu trữ nội dung"
): Promise<ApiResult<{ message: string }>> {
  const outcome = await requestJson<{ message: string }>(
    `/api/v1/admin/content/items/${encodeURIComponent(itemId)}/archive`,
    {
      method: "POST",
      body: { reason },
      validate: (data) => adminMessageSchema.safeParse(data).success,
    }
  );
  return toApiResult(outcome, ADMIN_RESULT_OPTIONS);
}

export async function fetchContentItemDetail(
  itemId: string
): Promise<ApiResult<AdminContentDetail>> {
  const outcome = await requestJson<AdminContentDetail>(
    `/api/v1/admin/content/items/${encodeURIComponent(itemId)}`,
    { validate: (data) => adminContentDetailSchema.safeParse(data).success }
  );
  return toApiResult(outcome, ADMIN_RESULT_OPTIONS);
}

export async function fetchContentRevisions(
  itemId: string,
  page = 0,
  size = 10
): Promise<ApiResult<PageResponse<AdminRevisionHistory>>> {
  const params = new URLSearchParams({
    page: String(page),
    size: String(size),
  });
  const outcome = await requestJson<PageResponse<AdminRevisionHistory>>(
    `/api/v1/admin/content/items/${encodeURIComponent(itemId)}/revisions?${params}`,
    {
      validate: (data) =>
        adminRevisionHistoryPageSchema.safeParse(data).success,
    }
  );
  return toApiResult(outcome, ADMIN_RESULT_OPTIONS);
}

export async function createGrammarTopicDraft(
  payload: CreateStructuredDraftPayload
): Promise<ApiResult<ContentItem>> {
  const outcome = await requestJson<ContentItem>(
    "/api/v1/admin/content/grammar/topics",
    {
      method: "POST",
      body: payload,
      validate: (data) => contentItemSchema.safeParse(data).success,
    }
  );
  return toApiResult(outcome, ADMIN_RESULT_OPTIONS);
}

export async function createGrammarLessonDraft(
  payload: CreateStructuredDraftPayload
): Promise<ApiResult<ContentItem>> {
  const outcome = await requestJson<ContentItem>(
    "/api/v1/admin/content/grammar/lessons",
    {
      method: "POST",
      body: payload,
      validate: (data) => contentItemSchema.safeParse(data).success,
    }
  );
  return toApiResult(outcome, ADMIN_RESULT_OPTIONS);
}

export async function createQuestionDraft(
  payload: CreateStructuredDraftPayload
): Promise<ApiResult<ContentItem>> {
  const outcome = await requestJson<ContentItem>(
    "/api/v1/admin/content/questions",
    {
      method: "POST",
      body: payload,
      validate: (data) => contentItemSchema.safeParse(data).success,
    }
  );
  return toApiResult(outcome, ADMIN_RESULT_OPTIONS);
}

export async function createQuestionGroupDraft(
  payload: CreateStructuredDraftPayload
): Promise<ApiResult<ContentItem>> {
  const outcome = await requestJson<ContentItem>(
    "/api/v1/admin/content/question-groups",
    {
      method: "POST",
      body: payload,
      validate: (data) => contentItemSchema.safeParse(data).success,
    }
  );
  return toApiResult(outcome, ADMIN_RESULT_OPTIONS);
}

export async function createPracticeSetDraft(
  payload: CreateStructuredDraftPayload
): Promise<ApiResult<ContentItem>> {
  const outcome = await requestJson<ContentItem>(
    "/api/v1/admin/content/practice-sets",
    {
      method: "POST",
      body: payload,
      validate: (data) => contentItemSchema.safeParse(data).success,
    }
  );
  return toApiResult(outcome, ADMIN_RESULT_OPTIONS);
}

export async function updateDraftRevision(
  revisionId: string,
  payload: UpdateRevisionDraftPayload
): Promise<ApiResult<AdminRevisionDto>> {
  const outcome = await requestJson<AdminRevisionDto>(
    `/api/v1/admin/content/revisions/${encodeURIComponent(revisionId)}`,
    {
      method: "PUT",
      body: payload,
      validate: (data) => adminRevisionSchema.safeParse(data).success,
    }
  );
  return toApiResult(outcome, ADMIN_RESULT_OPTIONS);
}

export async function createRevisionFromPublished(
  itemId: string,
  payload: CreateRevisionFromPublishedPayload = {}
): Promise<ApiResult<AdminRevisionDto>> {
  const outcome = await requestJson<AdminRevisionDto>(
    `/api/v1/admin/content/items/${encodeURIComponent(itemId)}/revisions`,
    {
      method: "POST",
      body: payload,
      validate: (data) => adminRevisionSchema.safeParse(data).success,
    }
  );
  return toApiResult(outcome, ADMIN_RESULT_OPTIONS);
}

export async function validateContentRevision(
  revisionId: string
): Promise<ApiResult<AdminValidationResult>> {
  const outcome = await requestJson<AdminValidationResult>(
    `/api/v1/admin/content/revisions/${encodeURIComponent(revisionId)}/validate`,
    {
      method: "POST",
      validate: (data) => adminValidationResultSchema.safeParse(data).success,
    }
  );
  return toApiResult(outcome, ADMIN_RESULT_OPTIONS);
}

export async function unpublishContentItem(
  itemId: string,
  reason = "Ngừng xuất bản nội dung"
): Promise<ApiResult<{ message: string }>> {
  const outcome = await requestJson<{ message: string }>(
    `/api/v1/admin/content/items/${encodeURIComponent(itemId)}/unpublish`,
    {
      method: "POST",
      body: { reason },
      validate: (data) => adminMessageSchema.safeParse(data).success,
    }
  );
  return toApiResult(outcome, ADMIN_RESULT_OPTIONS);
}

/** Gửi duyệt hoặc duyệt kèm xuất bản mọi mục thuộc một bộ đề. */
export async function runSetBundle(
  setId: string,
  action: "submit" | "publish"
): Promise<ApiResult<BundleResult>> {
  const outcome = await requestJson<BundleResult>(
    `/api/v1/admin/content/practice-sets/${encodeURIComponent(setId)}/bundle/${action}`,
    {
      method: "POST",
      validate: (data) => bundleResultSchema.safeParse(data).success,
    }
  );
  return toApiResult(outcome, ADMIN_RESULT_OPTIONS);
}
