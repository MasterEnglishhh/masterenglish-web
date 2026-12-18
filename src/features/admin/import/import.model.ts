import { z } from "zod";
import type { PageResponse } from "@/lib/http/http";

export const JOB_STATUSES = [
  "UPLOADING",
  "DRY_RUN",
  "READY",
  "PROCESSING",
  "COMPLETED",
  "PARTIAL_SUCCESS",
  "FAILED",
  "EXPIRED",
] as const;

export const importJobStatusSchema = z.enum(JOB_STATUSES);
export type ImportJobStatus = z.infer<typeof importJobStatusSchema>;

export type ImportRowStatus =
  "VALID" | "INVALID" | "PENDING" | "SUCCESS" | "FAILED" | "SKIPPED";

export interface ImportJobView {
  id: string;
  createdBy?: string;
  importType: string;
  importNamespace: string;
  originalFilename: string;
  status: ImportJobStatus;
  totalRows: number;
  successRows: number;
  failedRows: number;
  skippedRows: number;
  failureCode: string | null;
  createdAt: string;
}

export interface ImportRowIssue {
  field: string;
  message: string;
  hint?: string;
}

export interface ImportReviewItem {
  itemId: string;
  contentType?: string | null;
  title?: string | null;
  status: string;
  data: Record<string, unknown>;
}

export interface ImportJobRowView {
  rowNumber: number;
  externalKey: string | null;
  status: ImportRowStatus;
  resultContentItemId?: string | null;
  errors: string | null;
  preview?: Record<string, unknown> | null;
  reviewItems?: ImportReviewItem[];
  publishIssues?: ImportRowIssue[];
}

export type ImportReviewAction = "submit" | "approve" | "publish";

export interface ConfirmImportJobResult {
  jobId: string;
  status: ImportJobStatus;
  totalRows: number;
  successRows: number;
  failedRows: number;
  skippedRows: number;
}

export interface RowError {
  field: string;
  message: string;
}

export interface ImportBundleResult {
  success: boolean;
  processed: number;
  issues: {
    itemId?: string;
    contentType?: string;
    code: string;
    message: string;
  }[];
}

const nonNegativeInt = z.number().int().min(0);

export const importJobSchema: z.ZodType<ImportJobView> = z.object({
  id: z.string().uuid(),
  createdBy: z.string().optional(),
  importType: z.string(),
  importNamespace: z.string(),
  originalFilename: z.string(),
  status: importJobStatusSchema,
  totalRows: z.number(),
  successRows: z.number(),
  failedRows: z.number(),
  skippedRows: z.number(),
  failureCode: z.string().nullable(),
  createdAt: z.string(),
});

export const importJobPageSchema: z.ZodType<PageResponse<ImportJobView>> =
  z.object({
    items: z.array(importJobSchema),
    page: nonNegativeInt,
    size: nonNegativeInt,
    totalItems: nonNegativeInt,
    totalPages: nonNegativeInt,
    hasNext: z.boolean(),
  });

export const importJobRowSchema: z.ZodType<ImportJobRowView> = z.object({
  rowNumber: z.number(),
  externalKey: z
    .string()
    .nullable()
    .optional()
    .transform((v) => v ?? null),
  status: z.enum([
    "VALID",
    "INVALID",
    "PENDING",
    "SUCCESS",
    "FAILED",
    "SKIPPED",
  ]),
  resultContentItemId: z.string().nullish(),
  errors: z.string().nullable(),
  preview: z.record(z.string(), z.unknown()).nullish(),
  reviewItems: z
    .array(
      z.object({
        itemId: z.string(),
        contentType: z.string().nullish(),
        title: z.string().nullish(),
        status: z.string(),
        data: z.record(z.string(), z.unknown()),
      })
    )
    .optional(),
  publishIssues: z
    .array(
      z.object({
        field: z.string(),
        message: z.string(),
        hint: z.string().optional(),
      })
    )
    .optional(),
});

export const importJobRowPageSchema: z.ZodType<PageResponse<ImportJobRowView>> =
  z.object({
    items: z.array(importJobRowSchema),
    page: nonNegativeInt,
    size: nonNegativeInt,
    totalItems: nonNegativeInt,
    totalPages: nonNegativeInt,
    hasNext: z.boolean(),
  });

export const confirmImportJobResultSchema: z.ZodType<ConfirmImportJobResult> =
  z.object({
    jobId: z.string().uuid(),
    status: importJobStatusSchema,
    totalRows: z.number(),
    successRows: z.number(),
    failedRows: z.number(),
    skippedRows: z.number(),
  });

export const importBundleResultSchema: z.ZodType<ImportBundleResult> = z.object(
  {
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
  }
);

const rowErrorSchema = z.object({
  field: z.string(),
  message: z.string(),
});

/** Đọc chuỗi JSON `errors` của một dòng; trả [] nếu không phải mảng lỗi. */
export function rowErrors(errors: string | null): RowError[] {
  if (!errors) return [];
  try {
    const parsed: unknown = JSON.parse(errors);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (item): item is RowError => rowErrorSchema.safeParse(item).success
    );
  } catch {
    return [];
  }
}

export function canConfirmImport(status: string): boolean {
  return status === "READY" || status === "PROCESSING";
}
