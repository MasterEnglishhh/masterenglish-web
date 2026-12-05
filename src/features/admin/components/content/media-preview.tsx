import { mediaContentUrl } from "../../lib/content-lookup-client";

/** Xem ảnh hoặc nghe audio đã tải lên; loại khác mở trong tab mới. */
export function MediaPreview({ id, mediaType, alt }: { id: string; mediaType: string; alt?: string }) {
  const src = mediaContentUrl(id);
  if (mediaType === "IMAGE")
    // eslint-disable-next-line @next/next/no-img-element -- URL ký sẵn đổi mỗi lần, không qua bộ tối ưu ảnh
    return <img className="admin-media-preview" src={src} alt={alt || "Ảnh học liệu"} loading="lazy" />;
  if (mediaType === "AUDIO")
    return <audio className="admin-media-preview" controls preload="none" src={src} />;
  return (
    <a href={src} target="_blank" rel="noreferrer">
      Mở tệp
    </a>
  );
}
