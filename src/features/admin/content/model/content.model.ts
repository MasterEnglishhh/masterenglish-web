// Theo hợp đồng backend: ContentAdminServiceImpl trả đủ 3 phân hệ học liệu.
export type ContentModule = "VOCABULARY" | "GRAMMAR" | "PRACTICE";

export type ContentType =
  | "WORD"
  | "DECK"
  | "GRAMMAR_TOPIC"
  | "GRAMMAR_LESSON"
  | "QUESTION"
  | "QUESTION_GROUP"
  | "PRACTICE_SET";

export type DraftContentType = "WORD" | "DECK";

export type ContentRevisionStatus =
  "DRAFT" | "IN_REVIEW" | "APPROVED" | "REJECTED" | "PUBLISHED" | "ARCHIVED";

/** Giá trị `status` mà `GET /admin/content/items` chấp nhận (không có REJECTED). */
export type ContentStatusFilter =
  Exclude<ContentRevisionStatus, "REJECTED"> | "ALL";

export interface ContentItem {
  id: string;
  title: string;
  code: string;
  module: ContentModule;
  type: ContentType;
  status: ContentRevisionStatus;
  versionNo: number;
  summary: string;
  author: string;
  reviewer?: string | null;
  updatedAt: string;
  level?: string | null;
  latestRevisionId?: string | null;
}

export interface ContentFilterState {
  search: string;
  contentType: ContentType | "ALL";
  status: ContentStatusFilter;
  page: number;
  pageSize: number;
}

export interface AdminRevisionDto {
  revisionId: string;
  contentItemId: string;
  status: ContentRevisionStatus;
  versionNo: number;
  reviewNote?: string | null;
  publishedAt?: string | null;
  updatedAt: string;
}

export interface CreateWordDraftPayload {
  lemma: string;
  partOfSpeech: string;
  cefrLevel: string;
  meaningVi: string;
  definitionEn?: string;
  ipa?: string;
  examplesEn?: string[];
  /** null: ví dụ cùng vị trí không có bản dịch. */
  examplesVi?: (string | null)[];
  changeSummary?: string;
  sourceId?: string;
  /** Nghĩa thứ 2 trở đi; các trường phẳng ở trên là nghĩa đầu tiên. */
  extraSenses?: {
    partOfSpeech: string;
    cefrLevel: string;
    meaningVi: string;
    definitionEn?: string;
    examplesEn?: string[];
    examplesVi?: (string | null)[];
  }[];
}

export interface CreateDeckDraftPayload {
  title: string;
  description?: string;
  level?: string;
  wordSenseIds?: string[];
  changeSummary?: string;
  sourceId?: string;
}

export interface AdminContentDetail {
  id: string;
  revisionId: string;
  contentType: ContentType;
  status: ContentRevisionStatus;
  versionNo: number;
  version: number;
  itemVersion: number;
  data: Record<string, unknown>;
  sourceIds: string[];
  changeSummary?: string | null;
  createdBy: string;
  reviewedBy?: string | null;
  reviewedAt?: string | null;
  reviewNote?: string | null;
  publishedAt?: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface AdminRevisionHistory {
  revisionId: string;
  contentItemId: string;
  versionNo: number;
  status: ContentRevisionStatus;
  version: number;
  changeSummary?: string | null;
  sourceIds: string[];
  createdBy: string;
  reviewedBy?: string | null;
  reviewedAt?: string | null;
  reviewNote?: string | null;
  publishedAt?: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface AdminValidationError {
  field: string;
  message: string;
}

export interface AdminValidationResult {
  valid: boolean;
  errors: AdminValidationError[];
}

export interface CreateStructuredDraftPayload {
  data: Record<string, unknown>;
  sourceIds: string[];
  changeSummary?: string;
}

export interface UpdateRevisionDraftPayload {
  expectedVersion: number;
  data: Record<string, unknown>;
  sourceIds: string[];
  changeSummary?: string;
}

export interface CreateRevisionFromPublishedPayload {
  baseRevisionId?: string;
  expectedItemVersion?: number;
  changeSummary?: string;
}
