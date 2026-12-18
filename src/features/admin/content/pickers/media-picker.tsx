"use client";

import { useContext, useEffect, useId, useRef, useState } from "react";
import { ErrorState } from "@/components/shared/feedback/error-state";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/forms/input";
import {
  fetchMediaAssets,
  uploadMediaAsset,
  type MediaAssetView,
} from "../../media/media.api";
import { MediaPreview } from "../../media/media-preview";
import {
  ADMIN_FIELDSET_CLASS,
  ADMIN_LIST_CLASS,
  ADMIN_NOTE_CLASS,
  DraftField,
} from "../drafts/editor/draft-field";
import type { MediaPick } from "../model/content-payloads.model";
import { MediaUploadCountContext } from "./media-upload-count";

/** Chọn học liệu từ thư viện hoặc tải tệp mới trực tiếp ngay trong form. */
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
  const inputId = useId();
  const fileRef = useRef<HTMLInputElement>(null);
  const onChangeRef = useRef(onChange);
  const mounted = useRef(false);
  const setPendingUploads = useContext(MediaUploadCountContext);
  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);
  useEffect(() => {
    onChangeRef.current = onChange;
  }, [onChange]);
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<MediaAssetView[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [uploadStep, setUploadStep] = useState<string | null>(null);
  const uploading = uploadStep !== null;
  useEffect(() => {
    if (!uploading || !setPendingUploads) return;
    setPendingUploads((count) => count + 1);
    return () => setPendingUploads((count) => count - 1);
  }, [uploading, setPendingUploads]);
  const [lastFile, setLastFile] = useState<File | null>(null);
  const accept = mediaType === "AUDIO" ? "audio/*" : "image/*";

  async function search() {
    setBusy(true);
    setError(null);
    const res = await fetchMediaAssets(0, 10, { mediaType, search: query });
    setBusy(false);
    if (!res.ok) return setError(res.error.message);
    setResults(res.data.items.filter((item) => item.status === "READY"));
  }

  async function handleUpload(file: File) {
    setLastFile(file);
    setBusy(true);
    setError(null);
    setUploadStep("Đang chuẩn bị tải lên...");
    try {
      const res = await uploadMediaAsset(file, {
        expectedType: mediaType,
        onStep: setUploadStep,
      });
      if (!mounted.current) return;
      if (!res.ok) return setError(res.error.message);
      onChangeRef.current({
        id: res.data.id,
        filename: res.data.originalFilename ?? file.name,
        durationMs: res.data.durationMs,
      });
      setResults(null);
      setLastFile(null);
      if (fileRef.current) fileRef.current.value = "";
    } catch {
      if (mounted.current) setError("Không thể tải tệp lên. Vui lòng thử lại.");
    } finally {
      setBusy(false);
      setUploadStep(null);
    }
  }

  const uploadControl = (
    <>
      <input
        ref={fileRef}
        id={inputId}
        type="file"
        accept={accept}
        disabled={busy}
        style={{ display: "none" }}
        onChange={(event) => {
          const picked = event.target.files?.[0];
          if (picked) void handleUpload(picked);
        }}
      />
      <Button
        variant="ghost"
        size="sm"
        disabled={busy}
        onClick={() => fileRef.current?.click()}
      >
        {value ? "Tải tệp khác" : "Tải tệp mới"}
      </Button>
    </>
  );

  const feedback = (
    <>
      {uploadStep && (
        <p role="status" className={ADMIN_NOTE_CLASS}>
          {uploadStep}
        </p>
      )}
      {error && (
        <ErrorState
          variant="inline"
          message={error}
          onRetry={lastFile ? () => void handleUpload(lastFile) : undefined}
        />
      )}
    </>
  );

  if (value) {
    return (
      <div className="space-y-2">
        <span className="text-ink block text-sm font-extrabold">{label}</span>
        <div className="flex flex-wrap items-center gap-2">
          <span className={ADMIN_NOTE_CLASS}>{value.filename}</span>
          <Button
            variant="ghost"
            size="sm"
            disabled={busy}
            onClick={() => onChange(null)}
          >
            Chọn từ thư viện
          </Button>
          {uploadControl}
        </div>
        {feedback}
        <MediaPreview
          id={value.id}
          mediaType={mediaType}
          alt={value.filename}
        />
      </div>
    );
  }

  return (
    <div className={ADMIN_FIELDSET_CLASS}>
      <DraftField label={label}>
        <Input
          type="search"
          placeholder="Gõ một phần tên file để tìm từ thư viện"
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
      <div className="flex flex-wrap gap-2">
        <Button
          variant="ghost"
          size="sm"
          disabled={busy}
          onClick={() => void search()}
        >
          {busy && !uploadStep ? "Đang tìm..." : "Chọn từ thư viện"}
        </Button>
        {uploadControl}
      </div>
      {feedback}
      {results && (
        <ul className={ADMIN_LIST_CLASS} aria-label={`Kết quả tìm ${label}`}>
          {results.length === 0 && (
            <li className="text-text-muted">
              Không thấy tệp sẵn sàng. Bấm &quot;Tải tệp mới&quot; để thêm ngay
              tại đây.
            </li>
          )}
          {results.map((item) => (
            <li
              key={item.id}
              className="flex items-center justify-between gap-2"
            >
              <span className="text-ink min-w-0 space-y-1">
                <span className="block truncate">
                  {item.originalFilename ?? item.id}
                </span>
                <MediaPreview
                  id={item.id}
                  mediaType={mediaType}
                  alt={item.originalFilename ?? undefined}
                />
              </span>
              <Button
                variant="ghost"
                size="sm"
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
              </Button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
