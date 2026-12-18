import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { MEDIA_STATUS_LABELS, type MediaAssetView } from "./media.model";
import { MediaPreview } from "./media-preview";

const STATUS_VARIANTS: Record<
  string,
  "success" | "warning" | "danger" | "neutral"
> = {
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
    <div className="rounded-card-md border-border-subtle flex flex-col gap-2 border bg-white/85 p-4">
      <p className="text-ink flex flex-wrap items-center gap-2 text-sm">
        <strong className="break-all">
          {asset.originalFilename ?? asset.id}
        </strong>
        <Badge variant={STATUS_VARIANTS[asset.status] ?? "neutral"}>
          {MEDIA_STATUS_LABELS[asset.status] ?? asset.status}
        </Badge>
      </p>
      <p className="text-text-muted text-xs">
        {asset.mimeType ?? asset.mediaType ?? "Chưa rõ loại"} ·{" "}
        {((asset.fileSizeBytes ?? 0) / 1024).toFixed(0)} KB
        {asset.width && asset.height ? ` · ${asset.width}×${asset.height}` : ""}
        {asset.durationMs
          ? ` · ${(asset.durationMs / 1000).toFixed(1)} giây`
          : ""}
      </p>
      <p className="text-text-muted text-xs">
        Media UUID:{" "}
        <code className="bg-lavender/40 text-indigo-deep rounded px-1.5 py-0.5 font-mono text-[11px] break-all">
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
