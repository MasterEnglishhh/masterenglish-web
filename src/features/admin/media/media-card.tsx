import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { MEDIA_STATUS_LABELS, type MediaAssetView } from "./media.model";
import { MediaPreview } from "./media-preview";

const STATUS_VARIANTS: Record<string, "success" | "warning" | "danger" | "neutral"> = {
  READY: "success",
  PROCESSING: "warning",
  FAILED: "danger",
  ARCHIVED: "neutral",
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
    <div className="flex flex-col gap-2 rounded-card-md border border-border-subtle bg-white/85 p-4">
      <p className="flex flex-wrap items-center gap-2 text-sm text-ink">
        <strong className="break-all">{asset.originalFilename ?? asset.id}</strong>
        <Badge variant={STATUS_VARIANTS[asset.status] ?? "neutral"}>
          {MEDIA_STATUS_LABELS[asset.status] ?? asset.status}
        </Badge>
      </p>
      <p className="text-xs text-text-muted">
        {asset.mimeType ?? asset.mediaType ?? "Chưa rõ loại"} ·{" "}
        {((asset.fileSizeBytes ?? 0) / 1024).toFixed(0)} KB
        {asset.width && asset.height ? ` · ${asset.width}×${asset.height}` : ""}
        {asset.durationMs ? ` · ${(asset.durationMs / 1000).toFixed(1)} giây` : ""}
      </p>
      <p className="text-xs text-text-muted">
        Media UUID:{" "}
        <code className="break-all rounded bg-lavender/40 px-1.5 py-0.5 font-mono text-[11px] text-indigo-deep">
          {asset.id}
        </code>
      </p>
      {asset.status === "READY" && asset.mediaType && (
        <MediaPreview
          id={asset.id}
          mediaType={asset.mediaType}
          alt={asset.originalFilename}
        />
      )}
      {asset.status !== "ARCHIVED" && (
        <div className="mt-2 flex flex-wrap gap-2">
          <Button
            variant={confirming ? "danger" : "ghost"}
            size="sm"
            disabled={busy}
            onClick={() => onArchive(asset)}
          >
            {confirming ? "Xác nhận lưu trữ" : "Lưu trữ"}
          </Button>
        </div>
      )}
    </div>
  );
}
