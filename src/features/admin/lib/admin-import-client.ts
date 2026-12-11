import type { PageResponse } from "../../../lib/http/http.ts";
import {
  isPageResponse,
  isRecord,
  isUuid,
} from "../../../lib/http/api-validation.ts";
import { requestWithAuth, type AdminResult } from "./admin-client.ts";
import { isBundleResult, type BundleResult } from "./admin-content-client.ts";

const JOB_STATUSES = [
  "UPLOADING",
  "DRY_RUN",
  "READY",
  "PROCESSING",
  "COMPLETED",
  "PARTIAL_SUCCESS",
  "FAILED",
  "EXPIRED",
] as const;

export type ImportJobStatus = (typeof JOB_STATUSES)[number];
export type ImportRowStatus =
  | "VALID"
  | "INVALID"
  | "PENDING"
  | "SUCCESS"
  | "FAILED"
  | "SKIPPED";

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

const isCount = (v: unknown): v is number => typeof v === "number";

const isImportJob = (v: unknown): v is ImportJobView =>
  isRecord(v) &&
  isUuid(v.id) &&
  (JOB_STATUSES as readonly unknown[]).includes(v.status) &&
  isCount(v.totalRows) &&
  isCount(v.successRows) &&
  isCount(v.failedRows) &&
  isCount(v.skippedRows);

const isImportRow = (v: unknown): v is ImportJobRowView =>
  isRecord(v) && typeof v.rowNumber === "number" && typeof v.status === "string";

const isConfirmResult = (v: unknown): v is ConfirmImportJobResult =>
  isRecord(v) &&
  isUuid(v.jobId) &&
  (JOB_STATUSES as readonly unknown[]).includes(v.status) &&
  isCount(v.totalRows) &&
  isCount(v.successRows) &&
  isCount(v.failedRows) &&
  isCount(v.skippedRows);

const isRowError = (v: unknown): v is RowError =>
  isRecord(v) && typeof v.field === "string" && typeof v.message === "string";

/** Đọc chuỗi JSON `errors` của một dòng; trả [] nếu không phải mảng lỗi. */
export function rowErrors(errors: string | null): RowError[] {
  if (!errors) return [];
  try {
    const parsed: unknown = JSON.parse(errors);
    return Array.isArray(parsed) ? parsed.filter(isRowError) : [];
  } catch {
    return [];
  }
}

export function canConfirmImport(status: string): boolean {
  return status === "READY" || status === "PROCESSING";
}

export function createImportJob(input: {
  file: File | Blob;
  filename?: string;
  module: "VOCABULARY" | "QUESTION_BANK";
  requestId: string;
  namespace?: string;
  sourceId?: string;
  defaultTopicId?: string;
}): Promise<AdminResult<ImportJobView>> {
  const form = new FormData();
  form.append("file", input.file, input.filename);
  form.append("module", input.module);
  form.append("requestId", input.requestId);
  form.append("namespace", (input.namespace || "default").trim() || "default");
  if (input.sourceId?.trim()) form.append("sourceId", input.sourceId.trim());
  if (input.defaultTopicId?.trim()) {
    form.append("defaultTopicId", input.defaultTopicId.trim());
  }
  return requestWithAuth<ImportJobView>("/api/v1/admin/import/jobs", {
    method: "POST",
    body: form,
    timeoutMs: 120_000,
    validate: isImportJob,
  });
}

export function fetchImportJobs(
  page = 0,
  size = 10
): Promise<AdminResult<PageResponse<ImportJobView>>> {
  return requestWithAuth<PageResponse<ImportJobView>>(
    `/api/v1/admin/import/jobs?page=${page}&size=${size}`,
    { validate: (d) => isPageResponse(d, isImportJob) }
  );
}

export function fetchImportJob(
  jobId: string
): Promise<AdminResult<ImportJobView>> {
  return requestWithAuth<ImportJobView>(
    `/api/v1/admin/import/jobs/${encodeURIComponent(jobId)}`,
    { validate: isImportJob }
  );
}

export function fetchImportJobRows(
  jobId: string,
  params: { status?: string; page?: number; size?: number } = {}
): Promise<AdminResult<PageResponse<ImportJobRowView>>> {
  const q = new URLSearchParams();
  if (params.status && params.status !== "ALL") q.set("status", params.status);
  q.set("page", String(params.page ?? 0));
  q.set("size", String(params.size ?? 20));
  return requestWithAuth<PageResponse<ImportJobRowView>>(
    `/api/v1/admin/import/jobs/${encodeURIComponent(jobId)}/rows?${q}`,
    { validate: (d) => isPageResponse(d, isImportRow) }
  );
}

export function confirmImportJob(
  jobId: string
): Promise<AdminResult<ConfirmImportJobResult>> {
  return requestWithAuth<ConfirmImportJobResult>(
    `/api/v1/admin/import/jobs/${encodeURIComponent(jobId)}/confirm`,
    { method: "POST", timeoutMs: 120_000, validate: isConfirmResult }
  );
}

export function reviewImportJob(
  jobId: string,
  action: ImportReviewAction
): Promise<AdminResult<BundleResult>> {
  return requestWithAuth<BundleResult>(
    `/api/v1/admin/import/jobs/${encodeURIComponent(jobId)}/review/${action}`,
    { method: "POST", timeoutMs: 120_000, validate: isBundleResult }
  );
}
