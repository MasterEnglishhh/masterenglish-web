import type { PageResponse } from "../../../lib/http/http.ts";
import { isPageResponse, isRecord, isUuid } from "../../../lib/http/api-validation.ts";
import { requestWithAuth, type AdminResult } from "./admin-client.ts";
import { isContentSource } from "./admin-validation.ts";

export interface ContentSource {
  id: string;
  title: string;
  sourceType: string;
  sourceUrl?: string | null;
  author?: string | null;
  licenseCode: string | null;
  licenseUrl?: string | null;
  attribution?: string | null;
  permissionNote?: string | null;
  aiProcessingAllowed?: boolean;
  status: string;
}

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
  const filled = (["sourceUrl", "author", "licenseCode", "licenseUrl", "attribution", "permissionNote"] as const)
    .flatMap((key) => (draft[key]?.trim() ? [[key, draft[key]!.trim()]] : []));
  return { title: draft.title.trim(), sourceType: draft.sourceType ?? "EXTERNAL", ...Object.fromEntries(filled) };
}

/** Khi thêm mới, theo đúng điều kiện máy chủ cho xuất bản; khi sửa, không ép bổ sung nguồn cũ. */
export function sourceDraftError(draft: SourceDraft, mode: "add" | "edit"): string | null {
  if (!draft.title.trim()) return "Vui lòng nhập tên nguồn.";
  if ([draft.sourceUrl, draft.licenseUrl].some((url) => url?.trim() && !/^https?:\/\/\S+$/i.test(url.trim())))
    return "URL phải bắt đầu bằng http:// hoặc https://.";
  if (mode === "edit") return null;
  if (!draft.licenseCode.trim() && !draft.permissionNote?.trim()) return "Nhập giấy phép hoặc ghi chú cấp phép.";
  if (draft.sourceType !== "SELF_AUTHORED" && !draft.attribution.trim()) return "Nguồn bên ngoài cần dòng ghi công.";
  return null;
}

/** Trường người dùng không đụng tới giữ giá trị cũ; để trống thì xóa. */
const edited = (draft: string | undefined, current: string | null | undefined) =>
  draft === undefined ? current ?? null : draft.trim() || null;

/** Gửi lại mọi metadata đang có: API thay thế toàn bộ, trường thiếu sẽ thành null. */
export function toUpdatePayload(source: ContentSource, draft: SourceDraft): UpdateSourcePayload {
  return {
    title: draft.title.trim(),
    sourceType: draft.sourceType ?? (source.sourceType as UpdateSourcePayload["sourceType"]),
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
  return "attribution" in source && "licenseUrl" in source && "permissionNote" in source;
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
export function visibleSources(sources: ContentSource[], selectedId: string): ContentSource[] {
  return sources.filter((source) => source.status !== "ARCHIVED" || source.id === selectedId);
}

/** Một nghĩa của từ đã xuất bản, đủ thông tin để chọn vào bộ thẻ. */
export interface PublishedSense {
  senseId: string;
  lemma: string;
  partOfSpeech: string;
  cefrLevel: string;
  meaningVi: string;
}

export function fetchContentSources(): Promise<AdminResult<PageResponse<ContentSource>>> {
  return requestWithAuth<PageResponse<ContentSource>>("/api/v1/admin/content/sources?size=100", {
    validate: (data) => isPageResponse(data, isContentSource),
  });
}

export function createContentSource(payload: CreateSourcePayload): Promise<AdminResult<ContentSource>> {
  return requestWithAuth<ContentSource>("/api/v1/admin/content/sources", {
    method: "POST", body: payload, validate: isContentSource,
  });
}

export function updateContentSource(
  sourceId: string,
  payload: UpdateSourcePayload
): Promise<AdminResult<ContentSource>> {
  return requestWithAuth<ContentSource>(
    `/api/v1/admin/content/sources/${encodeURIComponent(sourceId)}`,
    { method: "PUT", body: payload, validate: isContentSource }
  );
}

const isPublishedSense = (value: unknown): value is PublishedSense =>
  isRecord(value) && isUuid(value.senseId) &&
  [value.lemma, value.partOfSpeech, value.cefrLevel, value.meaningVi].every((field) => typeof field === "string");

const arrayOf = <T,>(guard: (value: unknown) => value is T) => (data: unknown): data is T[] =>
  Array.isArray(data) && data.every(guard);

/** Tìm trong các từ đã xuất bản: bộ thẻ chỉ nhận được nghĩa của từ đã xuất bản. */
export function searchPublishedSenses(query: string): Promise<AdminResult<PublishedSense[]>> {
  return requestWithAuth<PublishedSense[]>(
    `/api/v1/admin/content/lookup/senses?q=${encodeURIComponent(query.trim())}`,
    { validate: arrayOf(isPublishedSense) }
  );
}

/** Chủ điểm ngữ pháp đã xuất bản: chỉ chúng gắn được vào bài học và câu hỏi. */
export interface GrammarTopicOption {
  id: string;
  name: string;
  slug: string;
}

const isTopic = (value: unknown): value is GrammarTopicOption =>
  isRecord(value) && isUuid(value.id) && typeof value.name === "string" && typeof value.slug === "string";

export function fetchGrammarTopics(): Promise<AdminResult<GrammarTopicOption[]>> {
  return requestWithAuth<GrammarTopicOption[]>("/api/v1/admin/content/lookup/topics", {
    validate: arrayOf(isTopic),
  });
}

/** Tên và trạng thái của mục được tham chiếu bằng id trong snapshot. */
export interface ContentRef {
  id: string;
  kind: "ITEM" | "SENSE";
  type: string;
  title: string;
  status: string | null;
}

const isRef = (value: unknown): value is ContentRef =>
  isRecord(value) && isUuid(value.id) && (value.kind === "ITEM" || value.kind === "SENSE") &&
  typeof value.title === "string" && typeof value.type === "string";

export const MAX_REF_IDS = 300;

export function fetchContentRefs(ids: string[]): Promise<AdminResult<ContentRef[]>> {
  return requestWithAuth<ContentRef[]>("/api/v1/admin/content/lookup/refs", {
    method: "POST",
    body: { ids: ids.slice(0, MAX_REF_IDS) },
    validate: arrayOf(isRef),
  });
}

/** Ảnh hoặc audio xem trực tiếp; máy chủ chuyển hướng sang URL ký sẵn ngắn hạn. */
export const mediaContentUrl = (id: string) =>
  `/api/v1/admin/media/assets/${encodeURIComponent(id)}/content`;

const AI_PERMISSION_REASON_MAX = 500;

/** Cấp (allowed: true) hoặc thu hồi (false) quyền AI của nguồn. Lý do 1–500 ký tự; backend trả 204. */
export function setContentSourceAiPermission(
  sourceId: string,
  body: { allowed: boolean; reason: string }
): Promise<AdminResult<void>> {
  const reason = body.reason.trim();
  if (reason.length === 0 || reason.length > AI_PERMISSION_REASON_MAX) {
    const failure: AdminResult<void> = {
      success: false,
      error: {
        code: "VALIDATION_ERROR",
        message: "Lý do phải có từ 1 đến 500 ký tự.",
        status: 400,
      },
    };
    return Promise.resolve(failure);
  }
  return requestWithAuth<void>(
    `/api/v1/admin/content/sources/${encodeURIComponent(sourceId)}/ai-permission`,
    {
      method: "PUT",
      body: { allowed: body.allowed, reason },
      validate: (data) => data === undefined,
    }
  );
}
