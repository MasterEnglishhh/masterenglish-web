import { requestJson, type PageResponse } from "@/lib/http/http";
import { toApiResult, type ApiResult } from "@/lib/http/result";
import {
  confirmImportJobResultSchema,
  importBundleResultSchema,
  importJobPageSchema,
  importJobRowPageSchema,
  importJobSchema,
  type ConfirmImportJobResult,
  type ImportBundleResult,
  type ImportJobRowView,
  type ImportJobView,
  type ImportReviewAction,
} from "./import.model";

export type {
  ConfirmImportJobResult,
  ImportBundleResult,
  ImportJobRowView,
  ImportJobStatus,
  ImportJobView,
  ImportReviewAction,
  ImportReviewItem,
  ImportRowIssue,
  ImportRowStatus,
  RowError,
} from "./import.model";
export { canConfirmImport, rowErrors } from "./import.model";

const ADMIN_RESULT_OPTIONS = {
  fallback5xxMessage: "Dịch vụ quản trị đang gián đoạn. Vui lòng thử lại sau.",
};

export async function createImportJob(input: {
  file: File | Blob;
  filename?: string;
  module: "VOCABULARY" | "QUESTION_BANK";
  requestId: string;
  namespace?: string;
  sourceId?: string;
  defaultTopicId?: string;
}): Promise<ApiResult<ImportJobView>> {
  const form = new FormData();
  form.append("file", input.file, input.filename);
  form.append("module", input.module);
  form.append("requestId", input.requestId);
  form.append("namespace", (input.namespace || "default").trim() || "default");
  if (input.sourceId?.trim()) form.append("sourceId", input.sourceId.trim());
  if (input.defaultTopicId?.trim()) {
    form.append("defaultTopicId", input.defaultTopicId.trim());
  }
  const outcome = await requestJson<ImportJobView>(
    "/api/v1/admin/import/jobs",
    {
      method: "POST",
      body: form,
      timeoutMs: 120_000,
      validate: (data) => importJobSchema.safeParse(data).success,
    }
  );
  return toApiResult(outcome, ADMIN_RESULT_OPTIONS);
}

export async function fetchImportJobs(
  page = 0,
  size = 10
): Promise<ApiResult<PageResponse<ImportJobView>>> {
  const outcome = await requestJson<PageResponse<ImportJobView>>(
    `/api/v1/admin/import/jobs?page=${page}&size=${size}`,
    { validate: (data) => importJobPageSchema.safeParse(data).success }
  );
  return toApiResult(outcome, ADMIN_RESULT_OPTIONS);
}

export async function fetchImportJob(
  jobId: string
): Promise<ApiResult<ImportJobView>> {
  const outcome = await requestJson<ImportJobView>(
    `/api/v1/admin/import/jobs/${encodeURIComponent(jobId)}`,
    { validate: (data) => importJobSchema.safeParse(data).success }
  );
  return toApiResult(outcome, ADMIN_RESULT_OPTIONS);
}

export async function fetchImportJobRows(
  jobId: string,
  params: { status?: string; page?: number; size?: number } = {}
): Promise<ApiResult<PageResponse<ImportJobRowView>>> {
  const q = new URLSearchParams();
  if (params.status && params.status !== "ALL") q.set("status", params.status);
  q.set("page", String(params.page ?? 0));
  q.set("size", String(params.size ?? 20));
  const outcome = await requestJson<PageResponse<ImportJobRowView>>(
    `/api/v1/admin/import/jobs/${encodeURIComponent(jobId)}/rows?${q}`,
    { validate: (data) => importJobRowPageSchema.safeParse(data).success }
  );
  return toApiResult(outcome, ADMIN_RESULT_OPTIONS);
}

export async function confirmImportJob(
  jobId: string
): Promise<ApiResult<ConfirmImportJobResult>> {
  const outcome = await requestJson<ConfirmImportJobResult>(
    `/api/v1/admin/import/jobs/${encodeURIComponent(jobId)}/confirm`,
    {
      method: "POST",
      timeoutMs: 120_000,
      validate: (data) => confirmImportJobResultSchema.safeParse(data).success,
    }
  );
  return toApiResult(outcome, ADMIN_RESULT_OPTIONS);
}

export async function reviewImportJob(
  jobId: string,
  action: ImportReviewAction
): Promise<ApiResult<ImportBundleResult>> {
  const outcome = await requestJson<ImportBundleResult>(
    `/api/v1/admin/import/jobs/${encodeURIComponent(jobId)}/review/${action}`,
    {
      method: "POST",
      timeoutMs: 120_000,
      validate: (data) => importBundleResultSchema.safeParse(data).success,
    }
  );
  return toApiResult(outcome, ADMIN_RESULT_OPTIONS);
}
