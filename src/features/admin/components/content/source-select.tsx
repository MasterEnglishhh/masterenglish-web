"use client";

import { useState } from "react";
import { useContentSources } from "../../hooks/use-content-sources";
import {
  canEditSource,
  sourceDraftError,
  toCreatePayload,
  toUpdatePayload,
  visibleSources,
  type SourceDraft,
} from "../../lib/content-lookup-client";
import { DraftField, DraftRow } from "./draft-field";

const EMPTY: Required<SourceDraft> = {
  title: "",
  sourceType: "EXTERNAL",
  licenseCode: "",
  attribution: "",
  sourceUrl: "",
  author: "",
  licenseUrl: "",
  permissionNote: "",
};

/** Chọn nguồn trích dẫn của bản thảo hoặc thêm nguồn mới; nội dung không có nguồn thì không xuất bản được. */
export function SourceSelect({ value, onChange }: { value: string; onChange: (id: string) => void }) {
  const { sources, isLoading, error, addSource, editSource, archiveSource } = useContentSources();
  const [mode, setMode] = useState<"idle" | "add" | "edit" | "confirm-archive">("idle");
  const [draft, setDraft] = useState(EMPTY);
  const [addError, setAddError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const selectedSource = sources.find((s) => s.id === value);
  const options = visibleSources(sources, value);
  const set = (field: keyof SourceDraft) => (event: { target: { value: string } }) =>
    setDraft((previous) => ({ ...previous, [field]: event.target.value }));

  function openEdit() {
    const selected = sources.find((s) => s.id === value);
    if (!selected) return;
    setDraft({
      title: selected.title,
      sourceType: selected.sourceType === "SELF_AUTHORED" ? "SELF_AUTHORED" : "EXTERNAL",
      licenseCode: selected.licenseCode ?? "",
      attribution: selected.attribution ?? "",
      sourceUrl: selected.sourceUrl ?? "",
      author: selected.author ?? "",
      licenseUrl: selected.licenseUrl ?? "",
      permissionNote: selected.permissionNote ?? "",
    });
    setAddError(null);
    setMode("edit");
  }

  async function save() {
    const invalid = sourceDraftError(draft, mode === "edit" ? "edit" : "add");
    if (invalid) {
      setAddError(invalid);
      return;
    }
    const current = sources.find((s) => s.id === value);
    if (mode === "edit" && !current) {
      setAddError("Nguồn không còn trong danh sách. Hãy tải lại trang.");
      return;
    }
    setSaving(true);
    setAddError(null);
    const res =
      mode === "edit" && current
        ? await editSource(value, toUpdatePayload(current, draft))
        : await addSource(toCreatePayload(draft));
    setSaving(false);
    if (res.source) {
      onChange(res.source.id);
      setMode("idle");
      setDraft(EMPTY);
    } else setAddError(res.error);
  }

  async function confirmArchive() {
    if (!selectedSource) {
      setAddError("Nguồn không còn trong danh sách. Hãy tải lại trang.");
      return;
    }
    setSaving(true);
    setAddError(null);
    const res = await archiveSource(selectedSource);
    setSaving(false);
    if (res.ok) {
      onChange("");
      setMode("idle");
      setAddError(null);
    } else {
      setAddError(res.error);
    }
  }

  return (
    <div className="admin-source-picker">
      <DraftField label="Nguồn trích dẫn *">
        <select
          className="admin-select field-select"
          value={value}
          disabled={isLoading || mode === "edit"}
          onChange={(event) => {
            onChange(event.target.value);
            if (mode === "confirm-archive") {
              setMode("idle");
              setAddError(null);
            }
          }}
        >
          <option value="">{isLoading ? "Đang tải nguồn..." : "Chọn nguồn trích dẫn"}</option>
          {options.map((source) => (
            <option key={source.id} value={source.id}>
              {source.title}
              {source.licenseCode ? ` (${source.licenseCode})` : ""}
              {source.status === "ARCHIVED" ? " — Đã lưu trữ" : ""}
            </option>
          ))}
        </select>
      </DraftField>
      {error && (
        <p role="alert" className="form-alert-error">
          {error}
        </p>
      )}
      {mode === "idle" ? (
        <div className="admin-tabs">
          <button
            type="button"
            className="btn-ghost btn-sm"
            onClick={() => {
              setAddError(null);
              setDraft(EMPTY);
              setMode("add");
            }}
          >
            Thêm nguồn mới
          </button>
          {selectedSource && canEditSource(selectedSource) && (
            <>
              <button type="button" className="btn-ghost btn-sm" onClick={openEdit}>
                Sửa nguồn đang chọn
              </button>
              {selectedSource.status !== "ARCHIVED" && (
                <button
                  type="button"
                  className="btn-danger-soft btn-sm"
                  onClick={() => {
                    setAddError(null);
                    setMode("confirm-archive");
                  }}
                >
                  Lưu trữ nguồn
                </button>
              )}
            </>
          )}
        </div>
      ) : mode === "confirm-archive" ? (
        <fieldset className="admin-source-form">
          <legend className="field-label">Lưu trữ nguồn</legend>
          <p className="admin-card-note">
            Lưu trữ nguồn &ldquo;{selectedSource?.title}&rdquo;? Nguồn sẽ ẩn khỏi danh sách chọn mới nhưng vẫn được giữ trên các nội dung đã gắn.
          </p>
          {addError && (
            <p role="alert" className="form-alert-error">
              {addError}
            </p>
          )}
          <div className="admin-form-actions">
            <button
              type="button"
              className="btn-ghost btn-sm"
              disabled={saving}
              onClick={() => {
                setAddError(null);
                setMode("idle");
              }}
            >
              Hủy
            </button>
            <button
              type="button"
              className="btn-danger-soft btn-sm"
              disabled={saving}
              onClick={() => void confirmArchive()}
            >
              {saving ? "Đang lưu..." : "Xác nhận lưu trữ"}
            </button>
          </div>
        </fieldset>
      ) : (
        <fieldset className="admin-source-form">
          <legend className="field-label">{mode === "edit" ? "Cập nhật nguồn" : "Nguồn mới"}</legend>
          <DraftField label="Tên nguồn *">
            <input className="field-input" maxLength={255} value={draft.title} onChange={set("title")} />
          </DraftField>
          <DraftField label="Loại nguồn">
            <select className="admin-select field-select" value={draft.sourceType} onChange={set("sourceType")}>
              <option value="EXTERNAL">Nguồn bên ngoài</option>
              <option value="SELF_AUTHORED">Tự biên soạn</option>
            </select>
          </DraftField>
          <p className="admin-card-note">Cần giấy phép hoặc ghi chú cấp phép thì nội dung mới xuất bản được.</p>
          <DraftRow>
            <DraftField label="Giấy phép">
              <input
                className="field-input"
                maxLength={100}
                placeholder="ví dụ: CC-BY, EDITORIAL_CITATION"
                value={draft.licenseCode}
                onChange={set("licenseCode")}
              />
            </DraftField>
            <DraftField label="Ghi chú cấp phép">
              <input className="field-input" value={draft.permissionNote} onChange={set("permissionNote")} />
            </DraftField>
          </DraftRow>
          <DraftField label={draft.sourceType === "EXTERNAL" && mode === "add" ? "Dòng ghi công *" : "Dòng ghi công"}>
            <input className="field-input" value={draft.attribution} onChange={set("attribution")} />
          </DraftField>
          <DraftRow>
            <DraftField label="Tác giả">
              <input className="field-input" maxLength={255} value={draft.author} onChange={set("author")} />
            </DraftField>
            <DraftField label="URL nguồn">
              <input className="field-input" type="url" placeholder="https://" value={draft.sourceUrl} onChange={set("sourceUrl")} />
            </DraftField>
          </DraftRow>
          <DraftField label="URL giấy phép">
            <input className="field-input" type="url" placeholder="https://" value={draft.licenseUrl} onChange={set("licenseUrl")} />
          </DraftField>
          {addError && (
            <p role="alert" className="form-alert-error">
              {addError}
            </p>
          )}
          <div className="admin-form-actions">
            <button type="button" className="btn-ghost btn-sm" disabled={saving} onClick={() => setMode("idle")}>
              Hủy
            </button>
            <button type="button" className="btn-lime btn-sm" disabled={saving} onClick={() => void save()}>
              {saving ? "Đang lưu..." : "Lưu nguồn"}
            </button>
          </div>
        </fieldset>
      )}
    </div>
  );
}
