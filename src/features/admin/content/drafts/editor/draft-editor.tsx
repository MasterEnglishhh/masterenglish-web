"use client";

import { useState, type Dispatch, type SetStateAction } from "react";
import { ErrorState } from "@/components/shared/feedback/error-state";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/forms/textarea";
import type { ContentType } from "../../model/content.model";
import {
  applyDraftForm,
  createDraftForm,
  validateDraftForm,
  type DraftFormModel,
} from "../../model/content-type-registry";
import { MediaUploadCountContext } from "../../pickers/media-upload-count";
import { ADMIN_NOTE_CLASS, DraftField } from "./draft-field";
type Json = Record<string, unknown>;

export { createDraftForm as formFor, applyDraftForm as applyForm };

import { contentViews, type EditDraftMap, type Patch } from "./content-views";
function FormFields<K extends ContentType>({
  form,
  onChange,
}: {
  form: { type: K; draft: EditDraftMap[K] };
  onChange: Dispatch<SetStateAction<DraftFormModel | null>>;
}) {
  const Fields = contentViews[form.type].EditFields;
  const patchForm = (updater: Patch<EditDraftMap[K]>) =>
    onChange((prev) => {
      if (!prev || prev.type !== form.type) return prev;
      const current = prev.draft as EditDraftMap[K];
      const patch = typeof updater === "function" ? updater(current) : updater;
      return { ...prev, draft: { ...current, ...patch } } as DraftFormModel;
    });
  return <Fields value={form.draft} onChange={patchForm} />;
}
/** Sửa bản nháp bằng form theo loại nội dung; JSON thô nằm ở mục Nâng cao. */
export function DraftEditor({
  type,
  data,
  busy,
  onSave,
  onCancel,
}: {
  type: ContentType;
  data: Json;
  busy: boolean;
  onSave: (data: Json) => void;
  onCancel: () => void;
}) {
  // Snapshot gốc để ghép form vào; đổi khi người dùng sửa JSON rồi quay lại form.
  const [base, setBase] = useState(data);
  const [form, setForm] = useState(() => createDraftForm(type, data));
  const [json, setJson] = useState(() => JSON.stringify(data, null, 2));
  const [pendingUploads, setPendingUploads] = useState(0);
  const [useJson, setUseJson] = useState(form === null);
  const [error, setError] = useState<string | null>(null);

  function parseJson(): Json | null {
    let parsed: unknown;
    try {
      parsed = JSON.parse(json);
    } catch {
      setError("JSON dữ liệu bản nháp không hợp lệ.");
      return null;
    }
    if (parsed && typeof parsed === "object" && !Array.isArray(parsed))
      return parsed as Json;
    setError("Dữ liệu bản nháp phải là JSON object.");
    return null;
  }

  function toggle() {
    setError(null);
    if (!useJson && form) {
      setJson(JSON.stringify(applyDraftForm(form, base), null, 2));
      return setUseJson(true);
    }
    const parsed = parseJson();
    const next = parsed && createDraftForm(type, parsed);
    if (!parsed) return;
    if (!next) {
      return setError(
        "JSON vừa sửa có phần form không thể hiện được; hãy lưu bằng JSON."
      );
    }
    setBase(parsed);
    setForm(next);
    setUseJson(false);
  }

  function save() {
    if (pendingUploads > 0) return;
    setError(null);
    if (useJson || !form) {
      const parsed = parseJson();
      if (parsed) onSave(parsed);
      return;
    }
    const problem = validateDraftForm(form, base);
    if (problem) return setError(problem);
    onSave(applyDraftForm(form, base));
  }

  return (
    <div className="space-y-4">
      {error && <ErrorState variant="inline" message={error} />}
      {form && !useJson ? (
        <MediaUploadCountContext.Provider value={setPendingUploads}>
          <div className="space-y-3.5">
            <FormFields form={form} onChange={setForm} />
          </div>
        </MediaUploadCountContext.Provider>
      ) : (
        <div className="space-y-3">
          {!form && (
            <p className={ADMIN_NOTE_CLASS}>
              Bản nháp này có phần form chưa thể hiện được, nên chỉ sửa bằng
              JSON để không làm mất dữ liệu.
            </p>
          )}
          <DraftField label="Dữ liệu bản nháp · JSON">
            <Textarea
              rows={12}
              value={json}
              onChange={(e) => setJson(e.target.value)}
              className="font-mono text-xs"
            />
          </DraftField>
        </div>
      )}
      {form && (
        <div>
          <Button
            variant="ghost"
            size="sm"
            disabled={pendingUploads > 0}
            onClick={toggle}
          >
            {useJson ? "Quay lại form" : "Nâng cao: sửa JSON"}
          </Button>
        </div>
      )}
      <div className="flex flex-wrap justify-end gap-2.5 pt-2">
        <Button variant="ghost" size="sm" disabled={busy} onClick={onCancel}>
          Hủy sửa
        </Button>
        <Button
          variant="lime"
          size="sm"
          disabled={busy || pendingUploads > 0}
          onClick={save}
        >
          Lưu cập nhật nháp
        </Button>
      </div>
    </div>
  );
}
