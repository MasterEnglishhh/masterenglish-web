import {
  requestJson,
  type HttpOutcome,
  type PageResponse,
} from "@/lib/http/http";
import { isPageResponse } from "@/lib/http/api-validation";
import {
  isAdminMessage,
  isAdminRevision,
  isContentItem,
} from "./admin-validation";
import type {
  ContentFilterState,
  ContentItem,
  AdminRevisionDto,
  CreateWordDraftPayload,
  CreateDeckDraftPayload,
} from "../model/content.model";

export interface AdminClientError {
  code: string;
  message: string;
  status: number;
  retryable?: boolean;
}

export type AdminResult<T> =
  { success: true; data: T } | { success: false; error: AdminClientError };

export type { PageResponse };
export type {
  AdminRevisionDto,
  CreateWordDraftPayload,
  CreateDeckDraftPayload,
} from "../model/content.model";

function toResult<T>(outcome: HttpOutcome<T>): AdminResult<T> {
  if (outcome.ok) return { success: true, data: outcome.data };
  const { reason, status, problem } = outcome;
  const error = (
    code: string,
    message: string,
    retryable?: boolean
  ): AdminResult<T> => ({
    success: false,
    error: {
      code,
      message,
      status,
      ...(retryable === undefined ? {} : { retryable }),
    },
  });

  if (reason === "csrf")
    return error(
      "CSRF_UNAVAILABLE",
      "Không thể xác nhận phiên bảo mật. Vui lòng thử lại.",
      true
    );
  if (reason === "session")
    return error(
      "UNAUTHENTICATED",
      "Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại."
    );
  if (reason === "network")
    return error(
      "NETWORK_ERROR",
      "Lỗi kết nối máy chủ. Vui lòng kiểm tra đường truyền.",
      true
    );
  if (problem?.code === "INVALID_RESPONSE")
    return error(
      "INVALID_RESPONSE",
      "Máy chủ trả dữ liệu không đúng định dạng.",
      true
    );
  if (status >= 500)
    return error(
      "SERVICE_ERROR",
      "Dịch vụ quản trị đang gián đoạn. Vui lòng thử lại sau.",
      true
    );
  return error(
    problem?.code ?? "SERVICE_ERROR",
    problem?.detail ??
      problem?.message ??
      `Yêu cầu không thành công (${status}).`
  );
}

export async function requestWithAuth<T>(
  path: string,
  options?: Parameters<typeof requestJson>[1]
): Promise<AdminResult<T>> {
  return toResult(await requestJson<T>(path, options));
}

/* ==================== CONTENT OPS APIS ==================== */

export function fetchContentItems(
  filter: ContentFilterState
): Promise<AdminResult<PageResponse<ContentItem>>> {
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

  return requestWithAuth<PageResponse<ContentItem>>(
    `/api/v1/admin/content/items?${params.toString()}`,
    { validate: (data) => isPageResponse(data, isContentItem) }
  );
}

export function createWordDraft(
  payload: CreateWordDraftPayload
): Promise<AdminResult<ContentItem>> {
  return requestWithAuth<ContentItem>("/api/v1/admin/content/words", {
    method: "POST",
    body: payload,
    validate: isContentItem,
  });
}

export function createDeckDraft(
  payload: CreateDeckDraftPayload
): Promise<AdminResult<ContentItem>> {
  return requestWithAuth<ContentItem>("/api/v1/admin/content/decks", {
    method: "POST",
    body: payload,
    validate: isContentItem,
  });
}

export function submitContentRevision(
  revisionId: string
): Promise<AdminResult<AdminRevisionDto>> {
  return requestWithAuth<AdminRevisionDto>(
    `/api/v1/admin/content/revisions/${encodeURIComponent(revisionId)}/submit`,
    {
      method: "POST",
      validate: isAdminRevision,
    }
  );
}

export function approveContentRevision(
  revisionId: string,
  reviewNote?: string
): Promise<AdminResult<AdminRevisionDto>> {
  return requestWithAuth<AdminRevisionDto>(
    `/api/v1/admin/content/revisions/${encodeURIComponent(revisionId)}/approve`,
    {
      method: "POST",
      body: { reviewNote: reviewNote || "Approved" },
      validate: isAdminRevision,
    }
  );
}

export function rejectContentRevision(
  revisionId: string,
  reviewNote: string
): Promise<AdminResult<AdminRevisionDto>> {
  return requestWithAuth<AdminRevisionDto>(
    `/api/v1/admin/content/revisions/${encodeURIComponent(revisionId)}/reject`,
    {
      method: "POST",
      body: { reviewNote },
      validate: isAdminRevision,
    }
  );
}

export function publishContentRevision(
  revisionId: string
): Promise<AdminResult<AdminRevisionDto>> {
  return requestWithAuth<AdminRevisionDto>(
    `/api/v1/admin/content/revisions/${encodeURIComponent(revisionId)}/publish`,
    {
      method: "POST",
      validate: isAdminRevision,
    }
  );
}

export function archiveContentItem(
  itemId: string,
  reason = "Lưu trữ nội dung"
): Promise<AdminResult<{ message: string }>> {
  return requestWithAuth<{ message: string }>(
    `/api/v1/admin/content/items/${encodeURIComponent(itemId)}/archive`,
    {
      method: "POST",
      body: { reason },
      validate: isAdminMessage,
    }
  );
}
