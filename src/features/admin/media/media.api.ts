import { requestJson, type PageResponse } from "@/lib/http/http";
import { toApiResult, type ApiResult } from "@/lib/http/result";
import {
  completeResultSchema,
  mediaAssetPageSchema,
  mediaAssetViewSchema,
  mediaFileProblem,
  stageResultSchema,
  uploadRequestViewSchema,
  uploadStatusViewSchema,
  type CompleteResult,
  type MediaAssetView,
  type ReserveMediaUploadPayload,
  type StageResult,
  type UploadRequestView,
  type UploadStatusView,
} from "./media.model";

export type {
  CompleteResult,
  MediaAssetView,
  ReserveMediaUploadPayload,
  StageResult,
  UploadRequestView,
  UploadStatusView,
};
export { mediaFileProblem, mediaSizeLimit } from "./media.model";

const ADMIN_RESULT_OPTIONS = {
  fallback5xxMessage: "Dịch vụ quản trị đang gián đoạn. Vui lòng thử lại sau.",
};

export async function reserveMediaUpload(
  payload: ReserveMediaUploadPayload
): Promise<ApiResult<UploadRequestView>> {
  const outcome = await requestJson<UploadRequestView>(
    "/api/v1/admin/media/upload-requests",
    {
      method: "POST",
      body: payload,
      validate: (data) => uploadRequestViewSchema.safeParse(data).success,
    }
  );
  return toApiResult(outcome, ADMIN_RESULT_OPTIONS);
}

export async function stageMediaBytes(
  uploadRequestId: string,
  file: Blob | ArrayBuffer,
  contentType: string
): Promise<ApiResult<StageResult>> {
  const outcome = await requestJson<StageResult>(
    `/api/v1/admin/media/upload-requests/${encodeURIComponent(uploadRequestId)}/bytes`,
    {
      method: "PUT",
      body: file,
      headers: { "Content-Type": contentType },
      timeoutMs: 120_000,
      validate: (data) => stageResultSchema.safeParse(data).success,
    }
  );
  return toApiResult(outcome, ADMIN_RESULT_OPTIONS);
}

export async function completeMediaUpload(
  uploadRequestId: string,
  sync = true
): Promise<ApiResult<CompleteResult>> {
  const outcome = await requestJson<CompleteResult>(
    `/api/v1/admin/media/upload-requests/${encodeURIComponent(uploadRequestId)}/complete?sync=${sync}`,
    {
      method: "POST",
      validate: (data) => completeResultSchema.safeParse(data).success,
    }
  );
  return toApiResult(outcome, ADMIN_RESULT_OPTIONS);
}

export async function fetchMediaUploadStatus(
  uploadRequestId: string
): Promise<ApiResult<UploadStatusView>> {
  const outcome = await requestJson<UploadStatusView>(
    `/api/v1/admin/media/upload-requests/${encodeURIComponent(uploadRequestId)}`,
    {
      validate: (data) => uploadStatusViewSchema.safeParse(data).success,
    }
  );
  return toApiResult(outcome, ADMIN_RESULT_OPTIONS);
}

export async function fetchMediaAssets(
  page = 0,
  size = 12,
  filter: { mediaType?: string; search?: string } = {}
): Promise<ApiResult<PageResponse<MediaAssetView>>> {
  const params = new URLSearchParams({
    page: String(page),
    size: String(size),
  });
  if (filter.mediaType) params.set("mediaType", filter.mediaType);
  if (filter.search?.trim()) params.set("search", filter.search.trim());
  const outcome = await requestJson<PageResponse<MediaAssetView>>(
    `/api/v1/admin/media/assets?${params}`,
    { validate: (data) => mediaAssetPageSchema.safeParse(data).success }
  );
  return toApiResult(outcome, ADMIN_RESULT_OPTIONS);
}

export async function fetchMediaAsset(
  assetId: string
): Promise<ApiResult<MediaAssetView>> {
  const outcome = await requestJson<MediaAssetView>(
    `/api/v1/admin/media/assets/${encodeURIComponent(assetId)}`,
    { validate: (data) => mediaAssetViewSchema.safeParse(data).success }
  );
  return toApiResult(outcome, ADMIN_RESULT_OPTIONS);
}

export async function archiveMediaAsset(
  assetId: string
): Promise<ApiResult<MediaAssetView>> {
  const outcome = await requestJson<MediaAssetView>(
    `/api/v1/admin/media/assets/${encodeURIComponent(assetId)}/archive`,
    {
      method: "POST",
      validate: (data) => mediaAssetViewSchema.safeParse(data).success,
    }
  );
  return toApiResult(outcome, ADMIN_RESULT_OPTIONS);
}

export interface UploadMediaOptions {
  expectedType?: "IMAGE" | "AUDIO";
  sourceId?: string | null;
  pollDelayMs?: number;
  maxPolls?: number;
  onStep?: (stepLabel: string) => void;
}

const mediaClientError = (
  code: string,
  message: string,
  status = 0,
  retryable = false
): ApiResult<MediaAssetView> => ({
  ok: false,
  error: { code, message, status, retryable },
});

/** Đặt chỗ, đẩy byte và hoàn tất đồng bộ một tệp media để dùng ngay trong form. */
export async function uploadMediaAsset(
  file: File,
  options: UploadMediaOptions = {}
): Promise<ApiResult<MediaAssetView>> {
  const problem = mediaFileProblem(file);
  if (problem) return mediaClientError("CLIENT_VALIDATION", problem);
  if (options.expectedType === "IMAGE" && !file.type.startsWith("image/")) {
    return mediaClientError("CLIENT_VALIDATION", "Vui lòng chọn tệp ảnh.");
  }
  if (options.expectedType === "AUDIO" && !file.type.startsWith("audio/")) {
    return mediaClientError("CLIENT_VALIDATION", "Vui lòng chọn tệp âm thanh.");
  }

  options.onStep?.("1/3 Đang khởi tạo tải lên...");
  const reserved = await reserveMediaUpload({
    fileName: file.name,
    sizeBytes: file.size,
    mimeType: file.type,
    ...(options.sourceId ? { sourceId: options.sourceId } : {}),
  });
  if (!reserved.ok) return reserved;

  const uploadId = reserved.data.uploadRequestId;
  options.onStep?.("2/3 Đang tải tệp lên...");
  const staged = await stageMediaBytes(uploadId, file, file.type);
  if (!staged.ok) return staged;

  options.onStep?.("3/3 Đang hoàn tất và kiểm tra...");
  const completed = await completeMediaUpload(uploadId, false);
  if (!completed.ok) return completed;

  const maxPolls = options.maxPolls ?? 45;
  const pollDelayMs = options.pollDelayMs ?? 800;
  let statusRes = await fetchMediaUploadStatus(uploadId);
  for (
    let attempt = 0;
    attempt < maxPolls &&
    statusRes.ok &&
    (statusRes.data.status === "VERIFYING" ||
      statusRes.data.status === "PENDING");
    attempt += 1
  ) {
    if (pollDelayMs > 0) {
      await new Promise((resolve) => setTimeout(resolve, pollDelayMs));
    }
    statusRes = await fetchMediaUploadStatus(uploadId);
  }
  if (statusRes.ok && statusRes.data.status !== "READY") {
    return mediaClientError(
      statusRes.data.failureCode ?? "UPLOAD_FAILED",
      statusRes.data.failureCode
        ? `Tải lên thất bại (${statusRes.data.failureCode}).`
        : `Tệp chưa sẵn sàng (${statusRes.data.status}).`,
      422,
      true
    );
  }

  const mediaId =
    (statusRes.ok ? statusRes.data.mediaId : null) ??
    completed.data.mediaId ??
    reserved.data.mediaId;
  if (!mediaId) {
    return mediaClientError(
      "UPLOAD_FAILED",
      "Không nhận được mã tệp sau khi tải lên.",
      500,
      true
    );
  }

  const asset = await fetchMediaAsset(mediaId);
  if (!asset.ok) return asset;
  if (asset.data.status !== "READY") {
    return mediaClientError(
      "ASSET_NOT_READY",
      `Tệp đang ở trạng thái ${asset.data.status}, chưa sẵn sàng dùng.`,
      422,
      true
    );
  }
  return asset;
}
