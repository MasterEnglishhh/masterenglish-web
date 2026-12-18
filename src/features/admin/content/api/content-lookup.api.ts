import { z } from "zod";
import { requestJson, type PageResponse } from "@/lib/http/http";
import { toApiResult, type ApiResult } from "@/lib/http/result";
import {
  contentRefSchema,
  contentSourcePageSchema,
  contentSourceSchema,
  grammarTopicOptionSchema,
  publishedSenseSchema,
  type ContentRef,
  type ContentSource,
  type GrammarTopicOption,
  type PublishedSense,
} from "../model/content.model";

export type { ContentRef, ContentSource, GrammarTopicOption, PublishedSense };

const ADMIN_RESULT_OPTIONS = {
  fallback5xxMessage: "Dịch vụ quản trị đang gián đoạn. Vui lòng thử lại sau.",
};

export interface CreateSourcePayload {
  title: string;
  sourceType: "SELF_AUTHORED" | "EXTERNAL";
  sourceUrl?: string;
  author?: string;
  licenseCode?: string;
  licenseUrl?: string;
  attribution?: string;
  permissionNote?: string;
}

export interface UpdateSourcePayload {
  title: string;
  sourceType: "SELF_AUTHORED" | "EXTERNAL";
  sourceUrl?: string | null;
  author?: string | null;
  licenseCode?: string | null;
  licenseUrl?: string | null;
  attribution?: string | null;
  permissionNote?: string | null;
  status: "ACTIVE" | "ARCHIVED";
}

export interface SourceDraft {
  title: string;
  licenseCode: string;
  attribution: string;
  sourceType?: "SELF_AUTHORED" | "EXTERNAL";
  sourceUrl?: string;
  author?: string;
  licenseUrl?: string;
  permissionNote?: string;
}

/** Chỉ gửi trường có giá trị; loại mặc định là nguồn bên ngoài. */
export function toCreatePayload(draft: SourceDraft): CreateSourcePayload {
  const filled = (
    [
      "sourceUrl",
      "author",
      "licenseCode",
      "licenseUrl",
      "attribution",
      "permissionNote",
    ] as const
  ).flatMap((key) => (draft[key]?.trim() ? [[key, draft[key]!.trim()]] : []));
  return {
    title: draft.title.trim(),
    sourceType: draft.sourceType ?? "EXTERNAL",
    ...Object.fromEntries(filled),
  };
}

/** Khi thêm mới, theo đúng điều kiện máy chủ cho xuất bản; khi sửa, không ép bổ sung nguồn cũ. */
export function sourceDraftError(
  draft: SourceDraft,
  mode: "add" | "edit"
): string | null {
  if (!draft.title.trim()) return "Vui lòng nhập tên nguồn.";
  if (
    [draft.sourceUrl, draft.licenseUrl].some(
      (url) => url?.trim() && !/^https?:\/\/\S+$/i.test(url.trim())
    )
  ) {
    return "URL phải bắt đầu bằng http:// hoặc https://.";
  }
  if (mode === "edit") return null;
  if (!draft.licenseCode.trim() && !draft.permissionNote?.trim()) {
    return "Nhập giấy phép hoặc ghi chú cấp phép.";
  }
  if (draft.sourceType !== "SELF_AUTHORED" && !draft.attribution.trim()) {
    return "Nguồn bên ngoài cần dòng ghi công.";
  }
  return null;
}

const edited = (
  draft: string | undefined,
  current: string | null | undefined
) => (draft === undefined ? (current ?? null) : draft.trim() || null);

/** Gửi lại mọi metadata đang có: API thay thế toàn bộ, trường thiếu sẽ thành null. */
export function toUpdatePayload(
  source: ContentSource,
  draft: SourceDraft
): UpdateSourcePayload {
  return {
    title: draft.title.trim(),
    sourceType:
      draft.sourceType ??
      (source.sourceType as UpdateSourcePayload["sourceType"]),
    sourceUrl: edited(draft.sourceUrl, source.sourceUrl),
    author: edited(draft.author, source.author),
    licenseCode: draft.licenseCode.trim() || null,
    licenseUrl: edited(draft.licenseUrl, source.licenseUrl),
    attribution: draft.attribution.trim() || null,
    permissionNote: edited(draft.permissionNote, source.permissionNote),
    status: source.status as UpdateSourcePayload["status"],
  };
}

/** Chỉ mở form sửa khi API đã trả metadata; API cũ thiếu các trường này nên sửa sẽ xóa chúng. */
export function canEditSource(source: ContentSource): boolean {
  return (
    "attribution" in source &&
    "licenseUrl" in source &&
    "permissionNote" in source
  );
}

/** Giữ nguyên toàn bộ metadata hiện có và chuyển trạng thái nguồn sang ARCHIVED. */
export function toArchivePayload(source: ContentSource): UpdateSourcePayload {
  return {
    title: source.title.trim(),
    sourceType: source.sourceType as UpdateSourcePayload["sourceType"],
    sourceUrl: source.sourceUrl ?? null,
    author: source.author ?? null,
    licenseCode: source.licenseCode ?? null,
    licenseUrl: source.licenseUrl ?? null,
    attribution: source.attribution ?? null,
    permissionNote: source.permissionNote ?? null,
    status: "ARCHIVED",
  };
}

/** Ẩn nguồn đã lưu trữ khỏi danh sách chọn mới, nhưng vẫn giữ nếu bản thảo hiện tại đang gắn nguồn đó. */
export function visibleSources(
  sources: ContentSource[],
  selectedId: string
): ContentSource[] {
  return sources.filter(
    (source) => source.status !== "ARCHIVED" || source.id === selectedId
  );
}

export async function fetchContentSources(): Promise<
  ApiResult<PageResponse<ContentSource>>
> {
  const outcome = await requestJson<PageResponse<ContentSource>>(
    "/api/v1/admin/content/sources?size=100",
    { validate: (data) => contentSourcePageSchema.safeParse(data).success }
  );
  return toApiResult(outcome, ADMIN_RESULT_OPTIONS);
}

export async function createContentSource(
  payload: CreateSourcePayload
): Promise<ApiResult<ContentSource>> {
  const outcome = await requestJson<ContentSource>(
    "/api/v1/admin/content/sources",
    {
      method: "POST",
      body: payload,
      validate: (data) => contentSourceSchema.safeParse(data).success,
    }
  );
  return toApiResult(outcome, ADMIN_RESULT_OPTIONS);
}

export async function updateContentSource(
  sourceId: string,
  payload: UpdateSourcePayload
): Promise<ApiResult<ContentSource>> {
  const outcome = await requestJson<ContentSource>(
    `/api/v1/admin/content/sources/${encodeURIComponent(sourceId)}`,
    {
      method: "PUT",
      body: payload,
      validate: (data) => contentSourceSchema.safeParse(data).success,
    }
  );
  return toApiResult(outcome, ADMIN_RESULT_OPTIONS);
}

const publishedSenseListSchema = z.array(publishedSenseSchema);
const grammarTopicListSchema = z.array(grammarTopicOptionSchema);
const contentRefListSchema = z.array(contentRefSchema);

/** Tìm trong các từ đã xuất bản: bộ thẻ chỉ nhận được nghĩa của từ đã xuất bản. */
export async function searchPublishedSenses(
  query: string
): Promise<ApiResult<PublishedSense[]>> {
  const outcome = await requestJson<PublishedSense[]>(
    `/api/v1/admin/content/lookup/senses?q=${encodeURIComponent(query.trim())}`,
    { validate: (data) => publishedSenseListSchema.safeParse(data).success }
  );
  return toApiResult(outcome, ADMIN_RESULT_OPTIONS);
}

export async function fetchGrammarTopics(): Promise<
  ApiResult<GrammarTopicOption[]>
> {
  const outcome = await requestJson<GrammarTopicOption[]>(
    "/api/v1/admin/content/lookup/topics",
    { validate: (data) => grammarTopicListSchema.safeParse(data).success }
  );
  return toApiResult(outcome, ADMIN_RESULT_OPTIONS);
}

export const MAX_REF_IDS = 300;

export async function fetchContentRefs(
  ids: string[]
): Promise<ApiResult<ContentRef[]>> {
  const outcome = await requestJson<ContentRef[]>(
    "/api/v1/admin/content/lookup/refs",
    {
      method: "POST",
      body: { ids: ids.slice(0, MAX_REF_IDS) },
      validate: (data) => contentRefListSchema.safeParse(data).success,
    }
  );
  return toApiResult(outcome, ADMIN_RESULT_OPTIONS);
}

const AI_PERMISSION_REASON_MAX = 500;

/** Cấp (allowed: true) hoặc thu hồi (false) quyền AI của nguồn. Lý do 1–500 ký tự; backend trả 204. */
export async function setContentSourceAiPermission(
  sourceId: string,
  body: { allowed: boolean; reason: string }
): Promise<ApiResult<void>> {
  const reason = body.reason.trim();
  if (reason.length === 0 || reason.length > AI_PERMISSION_REASON_MAX) {
    return {
      ok: false,
      error: {
        code: "VALIDATION_ERROR",
        message: "Lý do phải có từ 1 đến 500 ký tự.",
        status: 400,
        retryable: false,
      },
    };
  }
  const outcome = await requestJson<void>(
    `/api/v1/admin/content/sources/${encodeURIComponent(sourceId)}/ai-permission`,
    {
      method: "PUT",
      body: { allowed: body.allowed, reason },
      validate: (data) => data === undefined,
    }
  );
  return toApiResult(outcome, ADMIN_RESULT_OPTIONS);
}
