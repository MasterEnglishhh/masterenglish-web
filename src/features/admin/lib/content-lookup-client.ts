import type { PageResponse } from "../../../lib/http.ts";
import { isPageResponse, isRecord, isUuid } from "../../../lib/api-validation.ts";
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

/** Một nghĩa của từ đã xuất bản, đủ thông tin để chọn vào bộ thẻ. */
export interface PublishedSense {
  senseId: string;
  lemma: string;
  partOfSpeech: string;
  cefrLevel: string;
  meaningVi: string;
}

interface WordWithSenses {
  lemma: string;
  senses: { id: string; partOfSpeech: string; cefrLevel: string; meaningVi: string }[];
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

function isWordWithSenses(value: unknown) {
  return isRecord(value) && typeof value.lemma === "string" && Array.isArray(value.senses) &&
    value.senses.every((sense) => isRecord(sense) && isUuid(sense.id) &&
      [sense.partOfSpeech, sense.cefrLevel, sense.meaningVi].every((field) => typeof field === "string"));
}

/** Tìm trong các từ đã xuất bản: bộ thẻ chỉ nhận được nghĩa của từ đã xuất bản. */
export async function searchPublishedSenses(query: string): Promise<AdminResult<PublishedSense[]>> {
  const res = await requestWithAuth<PageResponse<WordWithSenses>>(
    `/api/v1/vocabulary/words?q=${encodeURIComponent(query.trim())}&size=10`,
    { validate: (data) => isPageResponse(data, isWordWithSenses) }
  );
  if (!res.success) return res;
  return {
    success: true,
    data: res.data.items.flatMap((word) =>
      word.senses.map((sense) => ({
        senseId: sense.id,
        lemma: word.lemma,
        partOfSpeech: sense.partOfSpeech,
        cefrLevel: sense.cefrLevel,
        meaningVi: sense.meaningVi,
      }))
    ),
  };
}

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
