"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/overlays/dialog";
import { useMediaTicket } from "@/hooks/use-media-ticket";
import { mediaContentUrl } from "./media.model";

/** Xem ảnh (có phóng to), nghe audio đã tải lên; loại khác mở trong tab mới. */
export function MediaPreview({
  id,
  mediaType,
  alt,
}: {
  id: string;
  mediaType: string;
  alt?: string;
}) {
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
        <Button
          variant="ghost"
          size="sm"
          onClick={() => {
            setElementFailed(false);
            setRevision((v) => v + 1);
          }}
        >
          Thử lại
        </Button>
      </div>
    );
  }
  if (mediaType === "IMAGE" && ticketUrl) {
    return (
      <>
        {/* eslint-disable-next-line @next/next/no-img-element -- URL ký sẵn đổi mỗi lần, không qua bộ tối ưu ảnh */}
        <img
          className="border-border-subtle mt-2 max-h-48 max-w-full rounded-lg border object-contain"
          src={ticketUrl}
          alt={label}
          loading="lazy"
          onError={() => setElementFailed(true)}
        />
        <Button
          variant="ghost"
          size="sm"
          className="mt-2"
          aria-label={`Phóng to ${label}`}
          onClick={() => setZoomed(true)}
        >
          Phóng to ảnh
        </Button>
        {zoomed && (
          <Dialog title={label} onClose={() => setZoomed(false)}>
            {/* eslint-disable-next-line @next/next/no-img-element -- ảnh gốc để soi chi tiết hóa đơn/bảng */}
            <img
              src={ticketUrl}
              alt={label}
              className="mx-auto block max-h-[75vh] max-w-full rounded-lg"
            />
            <div className="mt-4 flex justify-end">
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setZoomed(false)}
              >
                Đóng
              </Button>
            </div>
          </Dialog>
        )}
      </>
    );
  }
  if (mediaType === "AUDIO" && ticketUrl) {
    return (
      <audio
        className="mt-2 w-full max-w-full"
        controls
        preload="none"
        src={ticketUrl}
        onError={() => setElementFailed(true)}
      />
    );
  }
  return (
    <a
      href={src}
      target="_blank"
      rel="noreferrer"
      className="text-indigo-deep text-sm font-semibold hover:underline"
    >
      Mở tệp
    </a>
  );
}
