"use client";

import { useState } from "react";
import { Dialog } from "@/components/dialog";
import { mediaContentUrl } from "../../lib/content-lookup-client";

/** Xem ảnh (có phóng to), nghe audio đã tải lên; loại khác mở trong tab mới. */
export function MediaPreview({ id, mediaType, alt }: { id: string; mediaType: string; alt?: string }) {
  const [zoomed, setZoomed] = useState(false);
  const src = mediaContentUrl(id);
  const label = alt || "Ảnh học liệu";
  if (mediaType === "IMAGE")
    return (
      <>
        {/* eslint-disable-next-line @next/next/no-img-element -- URL ký sẵn đổi mỗi lần, không qua bộ tối ưu ảnh */}
        <img className="admin-media-preview" src={src} alt={label} loading="lazy" />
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
              src={src}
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
  if (mediaType === "AUDIO")
    return <audio className="admin-media-preview" controls preload="none" src={src} />;
  return (
    <a href={src} target="_blank" rel="noreferrer">
      Mở tệp
    </a>
  );
}
