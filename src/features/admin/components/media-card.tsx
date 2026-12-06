import type { MediaAssetView } from "../lib/admin-media-client";
import { MediaPreview } from "./content/media-preview";

const STATUS_LABELS: Record<string, string> = {
  READY: "Sẵn sàng",
  PROCESSING: "Đang xử lý",
  FAILED: "Lỗi",
  ARCHIVED: "Lưu trữ",
};

export function MediaCard({
  asset,
  busy,
  confirming,
  onArchive,
}: {
  asset: MediaAssetView;
  busy: boolean;
  confirming: boolean;
  onArchive: (asset: MediaAssetView) => void;
}) {
  return (
    <div className="admin-preview-meta">
      <p className="admin-media-name">
        <strong>{asset.originalFilename ?? asset.id}</strong>{" "}
        <span className="admin-badge">
          {STATUS_LABELS[asset.status] ?? asset.status}
        </span>
      </p>
      <p className="admin-modal-note">
        {asset.mimeType ?? asset.mediaType ?? "Chưa rõ loại"} ·{" "}
        {((asset.fileSizeBytes ?? 0) / 1024).toFixed(0)} KB
        {asset.width && asset.height ? ` · ${asset.width}×${asset.height}` : ""}
        {asset.durationMs
          ? ` · ${(asset.durationMs / 1000).toFixed(1)} giây`
          : ""}
        {asset.createdAt
          ? ` · ${new Date(asset.createdAt).toLocaleDateString("vi-VN")}`
          : ""}
      </p>
      {/* Chỉ tệp đã xử lý xong mới có bản để xem. */}
      {(asset.status === "READY" || asset.status === "ARCHIVED") && asset.mediaType && (
        <MediaPreview id={asset.id} mediaType={asset.mediaType} alt={asset.originalFilename ?? undefined} />
      )}
      <p className="admin-modal-note">
        Mã: <code className="admin-code">{asset.id}</code>
      </p>
      {/* Chỉ tệp READY mới lưu trữ được; trạng thái khác bị backend từ chối. */}
      {asset.status === "READY" && (
        <button
          type="button"
          className="btn-danger-soft btn-sm"
          disabled={busy}
          onClick={() => onArchive(asset)}
        >
          {confirming ? "Xác nhận lưu trữ" : "Lưu trữ"}
        </button>
      )}
    </div>
  );
}
