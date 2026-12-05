import {
  isPageResponse,
  isRecord,
  isUuid,
} from "../../../lib/api-validation.ts";
import type { PageResponse } from "../../../lib/http.ts";
import { requestWithAuth, type AdminResult } from "./admin-client.ts";

const MiB = 1024 * 1024;

export interface ReserveMediaUploadPayload {
  fileName: string;
  sizeBytes: number;
  mimeType: string;
  sourceId?: string | null;
}

export interface UploadRequestView {
  uploadRequestId: string;
  mediaId?: string | null;
  status: string;
  expiresAt?: string | null;
}

export interface StageResult {
  uploadRequestId: string;
  mediaId: string | null;
  sizeBytes: number;
  sha256Checksum: string;
  status: string;
}

export interface CompleteResult {
  uploadRequestId: string;
  mediaId?: string | null;
  status: string;
}

export interface UploadStatusView {
  uploadRequestId: string;
  mediaId?: string | null;
  status: string;
  failureCode: string | null;
}

export interface MediaAssetView {
  id: string;
  mediaType?: string;
  mimeType?: string;
  originalFilename?: string;
  fileSizeBytes?: number;
  width?: number | null;
  height?: number | null;
  durationMs?: number | null;
  createdAt?: string;
  status: string;
}

const isUploadReq = (v: unknown): v is UploadRequestView =>
  isRecord(v) && isUuid(v.uploadRequestId) && typeof v.status === "string";

const isStageResult = (v: unknown): v is StageResult =>
  isRecord(v) &&
  isUuid(v.uploadRequestId) &&
  typeof v.sizeBytes === "number" &&
  typeof v.status === "string";

const isMediaAsset = (v: unknown): v is MediaAssetView =>
  isRecord(v) && isUuid(v.id) && typeof v.status === "string";

/** Giới hạn cỡ tệp theo loại: ảnh 5 MiB, âm thanh 20 MiB, loại khác null. */
export function mediaSizeLimit(mimeType: string): number | null {
  if (mimeType.startsWith("image/")) return 5 * MiB;
  if (mimeType.startsWith("audio/")) return 20 * MiB;
  return null;
}

/** Lỗi phía trình duyệt khi tệp sai loại hoặc quá cỡ; null nếu được phép đặt chỗ. */
export function mediaFileProblem(file: {
  type: string;
  size: number;
}): string | null {
  const limit = mediaSizeLimit(file.type);
  if (limit === null) return "Chỉ nhận tệp ảnh hoặc âm thanh.";
  if (file.size > limit)
    return `Tệp vượt quá giới hạn ${limit / MiB} MiB cho ${
      file.type.startsWith("audio/") ? "âm thanh" : "ảnh"
    }.`;
  return null;
}

export function reserveMediaUpload(
  payload: ReserveMediaUploadPayload
): Promise<AdminResult<UploadRequestView>> {
  return requestWithAuth<UploadRequestView>(
    "/api/v1/admin/media/upload-requests",
    {
      method: "POST",
      body: payload,
      validate: isUploadReq,
    }
  );
}

export function stageMediaBytes(
  uploadRequestId: string,
  file: Blob | ArrayBuffer,
  contentType: string
): Promise<AdminResult<StageResult>> {
  return requestWithAuth<StageResult>(
    `/api/v1/admin/media/upload-requests/${encodeURIComponent(uploadRequestId)}/bytes`,
    {
      method: "PUT",
      body: file,
      headers: { "Content-Type": contentType },
      timeoutMs: 120_000,
      validate: isStageResult,
    }
  );
}

export function completeMediaUpload(
  uploadRequestId: string,
  sync = true
): Promise<AdminResult<CompleteResult>> {
  return requestWithAuth<CompleteResult>(
    `/api/v1/admin/media/upload-requests/${encodeURIComponent(uploadRequestId)}/complete?sync=${sync}`,
    {
      method: "POST",
      validate: (v) =>
        isRecord(v) &&
        isUuid(v.uploadRequestId) &&
        typeof v.status === "string",
    }
  );
}

export function fetchMediaUploadStatus(
  uploadRequestId: string
): Promise<AdminResult<UploadStatusView>> {
  return requestWithAuth<UploadStatusView>(
    `/api/v1/admin/media/upload-requests/${encodeURIComponent(uploadRequestId)}`,
    {
      validate: (v) =>
        isRecord(v) &&
        isUuid(v.uploadRequestId) &&
        typeof v.status === "string",
    }
  );
}

export function fetchMediaAssets(
  page = 0,
  size = 12,
  filter: { mediaType?: string; search?: string } = {}
): Promise<AdminResult<PageResponse<MediaAssetView>>> {
  const params = new URLSearchParams({
    page: String(page),
    size: String(size),
  });
  if (filter.mediaType) params.set("mediaType", filter.mediaType);
  if (filter.search?.trim()) params.set("search", filter.search.trim());
  return requestWithAuth<PageResponse<MediaAssetView>>(
    `/api/v1/admin/media/assets?${params}`,
    { validate: (d) => isPageResponse(d, isMediaAsset) }
  );
}

export function fetchMediaAsset(
  assetId: string
): Promise<AdminResult<MediaAssetView>> {
  return requestWithAuth<MediaAssetView>(
    `/api/v1/admin/media/assets/${encodeURIComponent(assetId)}`,
    { validate: isMediaAsset }
  );
}

export function archiveMediaAsset(
  assetId: string
): Promise<AdminResult<MediaAssetView>> {
  return requestWithAuth<MediaAssetView>(
    `/api/v1/admin/media/assets/${encodeURIComponent(assetId)}/archive`,
    { method: "POST", validate: isMediaAsset }
  );
}
