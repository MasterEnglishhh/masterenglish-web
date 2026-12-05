"use client";

import { useState } from "react";
import { fetchMediaAssets, type MediaAssetView } from "../../lib/admin-media-client";
import type { MediaPick } from "../../lib/content-payloads";
import { DraftField } from "./draft-field";
import { MediaPreview } from "./media-preview";

/** Tìm học liệu đã tải lên theo tên file rồi chọn một tệp. */
export function MediaPicker({
  label,
  mediaType,
  value,
  onChange,
}: {
  label: string;
  mediaType: "IMAGE" | "AUDIO";
  value: MediaPick | null;
  onChange: (media: MediaPick | null) => void;
}) {
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<MediaAssetView[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function search() {
    setBusy(true);
    setError(null);
    const res = await fetchMediaAssets(0, 10, { mediaType, search: query });
    setBusy(false);
    if (!res.success) return setError(res.error.message);
    setResults(res.data.items.filter((item) => item.status === "READY"));
  }

  if (value)
    return (
      <div>
        <span className="field-label">{label}</span>
        <p className="admin-modal-note">
          {value.filename}{" "}
          <button type="button" className="btn-ghost btn-sm" onClick={() => onChange(null)}>
            Đổi tệp
          </button>
        </p>
        <MediaPreview id={value.id} mediaType={mediaType} alt={value.filename} />
      </div>
    );

  return (
    <div className="admin-sense-picker">
      <DraftField label={label}>
        <input
          type="search"
          className="field-input"
          placeholder="Gõ một phần tên file rồi bấm Tìm"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === "Enter") {
              event.preventDefault();
              void search();
            }
          }}
        />
      </DraftField>
      <button type="button" className="btn-ghost btn-sm" disabled={busy} onClick={() => void search()}>
        {busy ? "Đang tìm..." : "Tìm"}
      </button>
      {error && (
        <p role="alert" className="form-alert-error">
          {error}
        </p>
      )}
      {results && (
        <ul className="admin-sense-list" aria-label={`Kết quả tìm ${label}`}>
          {results.length === 0 && <li>Không thấy tệp. Hãy tải lên ở màn Media.</li>}
          {results.map((item) => (
            <li key={item.id}>
              <span>
                {item.originalFilename ?? item.id}
                <MediaPreview id={item.id} mediaType={mediaType} alt={item.originalFilename ?? undefined} />
              </span>
              <button
                type="button"
                className="btn-ghost btn-sm"
                onClick={() => {
                  onChange({
                    id: item.id,
                    filename: item.originalFilename ?? item.id,
                    durationMs: item.durationMs,
                  });
                  setResults(null);
                }}
              >
                Chọn
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
