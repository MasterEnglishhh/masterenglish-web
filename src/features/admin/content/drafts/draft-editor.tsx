"use client";

import { useState, type Dispatch, type SetStateAction } from "react";
import { ErrorState } from "@/components/shared/error-state";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/forms/input";
import { Textarea } from "@/components/ui/forms/textarea";
import { useContentRefs } from "../hooks/use-content-refs";
import type { ContentType } from "../model/content.model";
import {
  applyDraftForm,
  createDraftForm,
  validateDraftForm,
  type DraftFormModel,
} from "../model/content-type-registry";
import type { GroupEdit, QuestionEdit, SetEdit } from "../model/draft-edits.model";
import type {
  DeckDraft,
  GrammarLessonDraft,
  GrammarTopicDraft,
  WordDraft,
} from "../model/draft-forms.model";
import { MediaUploadCountContext } from "../pickers/media-upload-count";
import { SetItemPicker } from "../pickers/set-item-picker";
import { DeckDraftFields } from "./deck-draft-fields";
import { ADMIN_NOTE_CLASS, DraftField } from "./draft-field";
import { GrammarLessonDraftFields, GrammarTopicDraftFields } from "./grammar-draft-fields";
import { GroupFields } from "./group-edit-fields";
import { ChoiceFields } from "./practice-draft-fields";
import { WordDraftFields } from "./word-draft-fields";

type Json = Record<string, unknown>;

export { createDraftForm as formFor, applyDraftForm as applyForm };

function SetFields({ value, onChange }: { value: SetEdit; onChange: (patch: Partial<SetEdit>) => void }) {
  const refs = useContentRefs(value.items?.map((item) => item.id) ?? []);
  const items = value.items?.map((item) => ({
    ...item,
    title: item.title || refs.get(item.id)?.title || item.id,
  }));
  return (
    <div className="space-y-3.5">
      <DraftField label="Tiêu đề bộ đề *">
        <Input value={value.title} onChange={(e) => onChange({ title: e.target.value })} />
      </DraftField>
      <DraftField label="Giới hạn thời gian · phút, để trống = không giới hạn">
        <Input
          type="number"
          min={1}
          value={value.timeLimitMinutes}
          onChange={(e) => onChange({ timeLimitMinutes: e.target.value })}
        />
      </DraftField>
      <DraftField label="Mô tả">
        <Textarea
          value={value.description}
          onChange={(e) => onChange({ description: e.target.value })}
        />
      </DraftField>
      {items ? (
        <SetItemPicker items={items} onChange={(picked) => onChange({ items: picked })} />
      ) : (
        <p className={ADMIN_NOTE_CLASS}>
          Danh sách câu của bộ đề này chỉ sửa được ở phần JSON.
        </p>
      )}
    </div>
  );
}

function FormFields({
  form,
  onChange,
}: {
  form: DraftFormModel;
  onChange: Dispatch<SetStateAction<DraftFormModel | null>>;
}) {
  const patchForm = <D extends object>(
    type: DraftFormModel["type"],
    updater: Partial<D> | ((prev: D) => Partial<D>),
  ) =>
    onChange((prev) => {
      if (!prev || prev.type !== type) return prev;
      const current = prev.draft as unknown as D;
      const resolved = typeof updater === "function" ? updater(current) : updater;
      return { ...prev, draft: { ...current, ...resolved } } as unknown as DraftFormModel;
    });

  switch (form.type) {
    case "WORD":
      return <WordDraftFields value={form.draft} onChange={(p) => patchForm<WordDraft>("WORD", p)} />;
    case "DECK":
      return <DeckDraftFields value={form.draft} onChange={(p) => patchForm<DeckDraft>("DECK", p)} />;
    case "GRAMMAR_TOPIC":
      return (
        <GrammarTopicDraftFields
          value={form.draft}
          onChange={(p) => patchForm<GrammarTopicDraft>("GRAMMAR_TOPIC", p)}
        />
      );
    case "GRAMMAR_LESSON":
      return (
        <GrammarLessonDraftFields
          value={form.draft}
          onChange={(p) => patchForm<GrammarLessonDraft>("GRAMMAR_LESSON", p)}
        />
      );
    case "QUESTION":
      return (
        <ChoiceFields
          value={form.draft}
          count={form.draft.options.length}
          promptLabel={form.draft.hasPrompt ? "Nội dung câu hỏi" : null}
          onChange={(p) => patchForm<QuestionEdit>("QUESTION", p)}
        />
      );
    case "QUESTION_GROUP":
      return (
        <GroupFields
          value={form.draft}
          onChange={(p) => patchForm<GroupEdit>("QUESTION_GROUP", p)}
        />
      );
    case "PRACTICE_SET":
      return (
        <SetFields
          value={form.draft}
          onChange={(p) => patchForm<SetEdit>("PRACTICE_SET", p)}
        />
      );
  }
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
    if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) return parsed as Json;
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
      return setError("JSON vừa sửa có phần form không thể hiện được; hãy lưu bằng JSON.");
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
              Bản nháp này có phần form chưa thể hiện được, nên chỉ sửa bằng JSON để không làm mất dữ liệu.
            </p>
          )}
          <DraftField label="Dữ liệu bản nháp · JSON">
            <Textarea rows={12} value={json} onChange={(e) => setJson(e.target.value)} className="font-mono text-xs" />
          </DraftField>
        </div>
      )}
      {form && (
        <div>
          <Button variant="ghost" size="sm" disabled={pendingUploads > 0} onClick={toggle}>
            {useJson ? "Quay lại form" : "Nâng cao: sửa JSON"}
          </Button>
        </div>
      )}
      <div className="flex flex-wrap justify-end gap-2.5 pt-2">
        <Button variant="ghost" size="sm" disabled={busy} onClick={onCancel}>
          Hủy sửa
        </Button>
        <Button variant="lime" size="sm" disabled={busy || pendingUploads > 0} onClick={save}>
          Lưu cập nhật nháp
        </Button>
      </div>
    </div>
  );
}
