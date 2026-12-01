import type { PageResponse } from "../../../lib/http.ts";
import { isPageResponse, isRecord, isUuid } from "../../../lib/api-validation.ts";
import { requestWithAuth, type AdminResult } from "./admin-client.ts";

export interface ImportJobView {
  id: string;
  module: string;
  namespace: string;
  originalFilename: string;
  status: string;
  totalRows: number;
  validRows: number;
  errorRows: number;
  createdAt: string;
  updatedAt?: string | null;
}

export interface ImportJobRowView {
  id?: string;
  rowNumber: number;
  status: string;
  externalKey?: string | null;
  errorMessage?: string | null;
}

export interface ConfirmImportJobResult {
  jobId?: string;
  status?: string;
  createdCount?: number;
  updatedCount?: number;
  skippedCount?: number;
}

const isImportJob = (v: unknown): v is ImportJobView =>
  isRecord(v) && isUuid(v.id) && typeof v.status === "string";

const isImportRow = (v: unknown): v is ImportJobRowView =>
  isRecord(v) && typeof v.rowNumber === "number" && typeof v.status === "string";

export function createImportJob(input: {
  file: File | Blob;
  filename?: string;
  module: "VOCABULARY" | "QUESTION_BANK";
  requestId: string;
  namespace?: string;
}): Promise<AdminResult<ImportJobView>> {
  const form = new FormData();
  form.append("file", input.file, input.filename);
  form.append("module", input.module);
  form.append("requestId", input.requestId);
  form.append("namespace", (input.namespace || "default").trim() || "default");
  return requestWithAuth<ImportJobView>("/api/v1/admin/import/jobs", {
    method: "POST",
    body: form,
    validate: isImportJob,
  });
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
    { method: "POST", validate: isRecord }
  );
}
