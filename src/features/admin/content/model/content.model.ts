import { z } from "zod";
import type { PageResponse } from "@/lib/http/http";

// Theo hợp đồng backend: ContentAdminServiceImpl trả đủ 3 phân hệ học liệu.
export const CONTENT_MODULES = ["VOCABULARY", "GRAMMAR", "PRACTICE"] as const;
export type ContentModule = (typeof CONTENT_MODULES)[number];

export const CONTENT_TYPES = [
  "WORD",
  "DECK",
  "GRAMMAR_TOPIC",
  "GRAMMAR_LESSON",
  "QUESTION",
  "QUESTION_GROUP",
  "PRACTICE_SET",
] as const;
export type ContentType = (typeof CONTENT_TYPES)[number];

export type DraftContentType = "WORD" | "DECK";

export const CONTENT_REVISION_STATUSES = [
  "DRAFT",
  "IN_REVIEW",
  "APPROVED",
  "REJECTED",
  "PUBLISHED",
  "ARCHIVED",
] as const;
export type ContentRevisionStatus = (typeof CONTENT_REVISION_STATUSES)[number];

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

export interface BundleIssue {
  itemId?: string;
  contentType?: string;
  code: string;
  message: string;
}

export interface BundleResult {
  success: boolean;
  processed: number;
  issues: BundleIssue[];
}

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

export interface PublishedSense {
  senseId: string;
  lemma: string;
  partOfSpeech: string;
  cefrLevel: string;
  meaningVi: string;
}

export interface GrammarTopicOption {
  id: string;
  name: string;
  slug: string;
}

export interface ContentRef {
  id: string;
  kind: "ITEM" | "SENSE";
  type: string;
  title: string;
  status: string | null;
}

const nonNegativeInt = z.number().int().min(0);
const isoDateString = z
  .string()
  .refine((value) => Number.isFinite(Date.parse(value)));

function makePageSchema<T>(
  itemSchema: z.ZodType<T>
): z.ZodType<PageResponse<T>> {
  return z.object({
    items: z.array(itemSchema),
    page: nonNegativeInt,
    size: nonNegativeInt,
    totalItems: nonNegativeInt,
    totalPages: nonNegativeInt,
    hasNext: z.boolean(),
  });
}

export const contentItemSchema: z.ZodType<ContentItem> = z.object({
  id: z.string().uuid(),
  title: z.string(),
  code: z.string(),
  module: z.enum(CONTENT_MODULES),
  type: z.enum(CONTENT_TYPES),
  status: z.enum(CONTENT_REVISION_STATUSES),
  versionNo: nonNegativeInt,
  summary: z.string(),
  author: z.string(),
  reviewer: z.string().nullish(),
  updatedAt: isoDateString,
  level: z.string().nullish(),
  latestRevisionId: z.string().uuid().nullish(),
});

export const contentItemPageSchema = makePageSchema(contentItemSchema);

export const adminRevisionSchema: z.ZodType<AdminRevisionDto> = z.object({
  revisionId: z.string().uuid(),
  contentItemId: z.string().uuid(),
  status: z.enum(CONTENT_REVISION_STATUSES),
  versionNo: nonNegativeInt,
  reviewNote: z.string().nullish(),
  publishedAt: isoDateString.nullish(),
  updatedAt: isoDateString,
});

export const adminContentDetailSchema: z.ZodType<AdminContentDetail> = z.object(
  {
    id: z.string().uuid(),
    revisionId: z.string().uuid(),
    contentType: z.enum(CONTENT_TYPES),
    status: z.enum(CONTENT_REVISION_STATUSES),
    versionNo: nonNegativeInt,
    version: nonNegativeInt,
    itemVersion: nonNegativeInt,
    data: z.record(z.string(), z.unknown()),
    sourceIds: z.array(z.string().uuid()),
    changeSummary: z.string().nullish(),
    createdBy: z.string().uuid(),
    reviewedBy: z.string().uuid().nullish(),
    reviewedAt: isoDateString.nullish(),
    reviewNote: z.string().nullish(),
    publishedAt: isoDateString.nullish(),
    createdAt: isoDateString,
    updatedAt: isoDateString,
  }
);

export const adminRevisionHistorySchema: z.ZodType<AdminRevisionHistory> =
  z.object({
    revisionId: z.string().uuid(),
    contentItemId: z.string().uuid(),
    versionNo: nonNegativeInt,
    status: z.enum(CONTENT_REVISION_STATUSES),
    version: nonNegativeInt,
    changeSummary: z.string().nullish(),
    sourceIds: z.array(z.string().uuid()),
    createdBy: z.string().uuid(),
    reviewedBy: z.string().uuid().nullish(),
    reviewedAt: isoDateString.nullish(),
    reviewNote: z.string().nullish(),
    publishedAt: isoDateString.nullish(),
    createdAt: isoDateString,
    updatedAt: isoDateString,
  });

export const adminRevisionHistoryPageSchema = makePageSchema(
  adminRevisionHistorySchema
);

export const adminValidationResultSchema: z.ZodType<AdminValidationResult> =
  z.object({
    valid: z.boolean(),
    errors: z.array(
      z.object({
        field: z.string(),
        message: z.string(),
      })
    ),
  });

export const adminMessageSchema = z.object({
  message: z.string(),
});

export const bundleResultSchema: z.ZodType<BundleResult> = z.object({
  success: z.boolean(),
  processed: z.number(),
  issues: z.array(
    z.object({
      itemId: z.string().optional(),
      contentType: z.string().optional(),
      code: z.string(),
      message: z.string(),
    })
  ),
});

export const contentSourceSchema: z.ZodType<ContentSource> = z.object({
  id: z.string().uuid(),
  title: z.string(),
  sourceType: z.string(),
  sourceUrl: z.string().nullish(),
  author: z.string().nullish(),
  licenseCode: z.string().nullable(),
  licenseUrl: z.string().nullish(),
  attribution: z.string().nullish(),
  permissionNote: z.string().nullish(),
  aiProcessingAllowed: z.boolean().optional(),
  status: z.string(),
});

export const contentSourcePageSchema = makePageSchema(contentSourceSchema);

export const publishedSenseSchema: z.ZodType<PublishedSense> = z.object({
  senseId: z.string().uuid(),
  lemma: z.string(),
  partOfSpeech: z.string(),
  cefrLevel: z.string(),
  meaningVi: z.string(),
});

export const grammarTopicOptionSchema: z.ZodType<GrammarTopicOption> = z.object(
  {
    id: z.string().uuid(),
    name: z.string(),
    slug: z.string(),
  }
);

export const contentRefSchema: z.ZodType<ContentRef> = z.object({
  id: z.string().uuid(),
  kind: z.enum(["ITEM", "SENSE"]),
  type: z.string(),
  title: z.string(),
  status: z.string().nullable(),
});
