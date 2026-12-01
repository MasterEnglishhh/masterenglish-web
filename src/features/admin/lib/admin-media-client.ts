import { isRecord, isUuid } from "../../../lib/api-validation.ts";
import { requestWithAuth, type AdminResult } from "./admin-client.ts";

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
  uploadRequestId?: string;
  status?: string;
  stagedSizeBytes?: number;
  stagedSha256?: string | null;
}

export interface CompleteResult {
  uploadRequestId: string;
  mediaId?: string | null;
  status: string;
  stagedSizeBytes?: number;
  stagedSha256?: string | null;
}

export interface UploadStatusView {
  uploadRequestId: string;
  mediaId?: string | null;
  status: string;
  failureReason?: string | null;
}

export interface MediaAssetView {
  id: string;
  mediaType?: string;
  mimeType?: string;
  originalFilename?: string;
  fileSizeBytes?: number;
  status: string;
}

const isUploadReq = (v: unknown): v is UploadRequestView =>
  isRecord(v) && isUuid(v.uploadRequestId) && typeof v.status === "string";

const isMediaAsset = (v: unknown): v is MediaAssetView =>
  isRecord(v) && isUuid(v.id) && typeof v.status === "string";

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
      validate: isRecord,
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
