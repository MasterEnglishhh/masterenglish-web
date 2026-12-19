import { z } from "zod";
import type { PageResponse } from "@/lib/http/http";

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

const nonNegativeInt = z.number().int().min(0);

export const uploadRequestViewSchema: z.ZodType<UploadRequestView> = z.object({
  uploadRequestId: z.string().uuid(),
  mediaId: z.string().uuid().nullish(),
  status: z.string(),
  expiresAt: z.string().nullish(),
});

export const stageResultSchema: z.ZodType<StageResult> = z.object({
  uploadRequestId: z.string().uuid(),
  mediaId: z.string().uuid().nullable(),
  sizeBytes: z.number(),
  sha256Checksum: z.string(),
  status: z.string(),
});

export const completeResultSchema: z.ZodType<CompleteResult> = z.object({
  uploadRequestId: z.string().uuid(),
  mediaId: z.string().uuid().nullish(),
  status: z.string(),
});

export const uploadStatusViewSchema: z.ZodType<UploadStatusView> = z.object({
  uploadRequestId: z.string().uuid(),
  mediaId: z.string().uuid().nullish(),
  status: z.string(),
  failureCode: z.string().nullable(),
});

export const mediaAssetViewSchema: z.ZodType<MediaAssetView> = z.object({
  id: z.string().uuid(),
  mediaType: z.string().optional(),
  mimeType: z.string().optional(),
  originalFilename: z.string().optional(),
  fileSizeBytes: z.number().optional(),
  width: z.number().nullish(),
  height: z.number().nullish(),
  durationMs: z.number().nullish(),
  createdAt: z.string().optional(),
  status: z.string(),
});

export const mediaAssetPageSchema: z.ZodType<PageResponse<MediaAssetView>> =
  z.object({
    items: z.array(mediaAssetViewSchema),
    page: nonNegativeInt,
    size: nonNegativeInt,
    totalItems: nonNegativeInt,
    totalPages: nonNegativeInt,
    hasNext: z.boolean(),
  });

export const MEDIA_STATUS_LABELS: Record<string, string> = {
  READY: "Sẵn sàng",
  PROCESSING: "Đang xử lý",
  FAILED: "Lỗi",
  ARCHIVED: "Lưu trữ",
};

export function mediaContentUrl(id: string): string {
  return `/api/v1/admin/media/assets/${encodeURIComponent(id)}/content`;
}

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
  if (file.size > limit) {
    return `Tệp vượt quá giới hạn ${limit / MiB} MiB cho ${
      file.type.startsWith("audio/") ? "âm thanh" : "ảnh"
    }.`;
  }
  return null;
}
