"use client";

import { useState } from "react";
import { Dialog } from "@/components/ui/dialog";
import { useMediaTicket } from "@/hooks/use-media-ticket";
import { mediaContentUrl } from "../../lib/content-lookup-client";

/** Xem ảnh (có phóng to), nghe audio đã tải lên; loại khác mở trong tab mới. */
export function MediaPreview({ id, mediaType, alt }: { id: string; mediaType: string; alt?: string }) {
  const [zoomed, setZoomed] = useState(false);
  const [revision, setRevision] = useState(0);
  const [elementFailed, setElementFailed] = useState(false);
  const src = mediaContentUrl(id);
  const needsTicket = mediaType === "IMAGE" || mediaType === "AUDIO";
  const {
    url: ticketUrl,
    loading,
    failed: ticketFailed,
  } = useMediaTicket(needsTicket ? src : null, revision);
  const label = alt || "Ảnh học liệu";
  const hasError = elementFailed || ticketFailed;

  if (needsTicket && loading && !hasError) {
    return <p role="status">Đang tải đường dẫn xem trước...</p>;
  }
  if (needsTicket && hasError) {
    return (
      <div role="alert" className="error-state">
        <span>Không tải được tệp xem trước.</span>
        <button
          type="button"
          className="btn-ghost btn-sm"
          onClick={() => {
            setElementFailed(false);
            setRevision((v) => v + 1);
          }}
        >
          Thử lại
        </button>
      </div>
    );
  }
  if (mediaType === "IMAGE" && ticketUrl)
    return (
      <>
        {/* eslint-disable-next-line @next/next/no-img-element -- URL ký sẵn đổi mỗi lần, không qua bộ tối ưu ảnh */}
        <img
          className="admin-media-preview"
          src={ticketUrl}
          alt={label}
          loading="lazy"
          onError={() => setElementFailed(true)}
        />
        <button
          type="button"
          className="btn-ghost btn-sm"
          aria-label={`Phóng to ${label}`}
          onClick={() => setZoomed(true)}
        >
          Phóng to ảnh
        </button>
        {zoomed && (
          <Dialog title={label} onClose={() => setZoomed(false)}>
            {/* eslint-disable-next-line @next/next/no-img-element -- ảnh gốc để soi chi tiết hóa đơn/bảng */}
            <img
              src={ticketUrl}
              alt={label}
              style={{ maxWidth: "100%", maxHeight: "75vh", display: "block", margin: "0 auto", borderRadius: 8 }}
            />
            <div className="dialog-actions">
              <button type="button" className="btn-ghost btn-sm" onClick={() => setZoomed(false)}>
                Đóng
              </button>
            </div>
          </Dialog>
        )}
      </>
    );
  if (mediaType === "AUDIO" && ticketUrl)
    return (
      <audio
        className="admin-media-preview"
        controls
        preload="none"
        src={ticketUrl}
        onError={() => setElementFailed(true)}
      />
    );
  return (
    <a href={src} target="_blank" rel="noreferrer">
      Mở tệp
    </a>
  );
}
