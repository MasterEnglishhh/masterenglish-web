"use client";

import { useState } from "react";
import { useContentRefs } from "../../hooks/use-content-refs";
import {
  applyGroupEdit,
  applyQuestionEdit,
  applySetEdit,
  groupEditError,
  questionEditError,
  toGroupEdit,
  toQuestionEdit,
  toSetEdit,
  type GroupEdit,
  type QuestionEdit,
  type SetEdit,
} from "../../lib/draft-edits";
import {
  applyDeckDraft,
  applyLessonDraft,
  applyWordDraft,
  lessonError,
  toDeckDraft,
  toLessonDraft,
  topicData,
  toTopicDraft,
  toWordDraft,
  wordError,
  type DeckDraft,
  type GrammarLessonDraft,
  type GrammarTopicDraft,
  type WordDraft,
} from "../../lib/draft-forms";
import type { ContentType } from "../../types/content-ops";
import { DeckDraftFields } from "./deck-draft-fields";
import { DraftField } from "./draft-field";
import { GrammarLessonDraftFields, GrammarTopicDraftFields } from "./grammar-draft-fields";
import { ChoiceFields } from "./practice-draft-fields";
import { SetItemPicker } from "./set-item-picker";
import { WordDraftFields } from "./word-draft-fields";

type Json = Record<string, unknown>;

type Form =
  | { type: "WORD"; draft: WordDraft }
  | { type: "DECK"; draft: DeckDraft }
  | { type: "GRAMMAR_TOPIC"; draft: GrammarTopicDraft }
  | { type: "GRAMMAR_LESSON"; draft: GrammarLessonDraft }
  | { type: "QUESTION"; draft: QuestionEdit }
  | { type: "QUESTION_GROUP"; draft: GroupEdit }
  | { type: "PRACTICE_SET"; draft: SetEdit };

/** null: snapshot có phần form không giữ được, chỉ sửa bằng JSON để không làm mất dữ liệu. */
export function formFor(type: ContentType, data: Json): Form | null {
  switch (type) {
    case "WORD": {
      const draft = toWordDraft(data);
      return draft && { type, draft };
    }
    case "DECK":
      return { type, draft: toDeckDraft(data) };
    case "GRAMMAR_TOPIC":
      return { type, draft: toTopicDraft(data) };
    case "GRAMMAR_LESSON": {
      const draft = toLessonDraft(data);
      return draft && { type, draft };
    }
    case "QUESTION": {
      const draft = toQuestionEdit(data);
      return draft && { type, draft };
    }
    case "QUESTION_GROUP":
      return { type, draft: toGroupEdit(data) };
    case "PRACTICE_SET":
      return { type, draft: toSetEdit(data) };
    default:
      return null;
  }
}

function formError(form: Form, data: Json): string | null {
  switch (form.type) {
    case "WORD":
      return wordError(form.draft);
    case "DECK":
      return form.draft.title.trim() ? null : "Vui lòng nhập tiêu đề bộ thẻ.";
    case "GRAMMAR_TOPIC":
      return form.draft.name.trim() && form.draft.slug.trim() ? null : "Vui lòng nhập tên và slug chủ điểm.";
    case "GRAMMAR_LESSON":
      return lessonError(form.draft);
    case "QUESTION":
      return questionEditError(form.draft);
    case "QUESTION_GROUP":
      return groupEditError(data, form.draft);
    case "PRACTICE_SET":
      return form.draft.title.trim() ? null : "Vui lòng nhập tiêu đề bộ đề.";
  }
}

/** Ghép giá trị form lên snapshot gốc. */
export function applyForm(form: Form, data: Json): Json {
  switch (form.type) {
    case "WORD":
      return applyWordDraft(data, form.draft);
    case "DECK":
      return applyDeckDraft(data, form.draft);
    case "GRAMMAR_TOPIC":
      return { ...data, ...topicData(form.draft) };
    case "GRAMMAR_LESSON":
      return applyLessonDraft(data, form.draft);
    case "QUESTION":
      return applyQuestionEdit(data, form.draft);
    case "QUESTION_GROUP":
      return applyGroupEdit(data, form.draft);
    case "PRACTICE_SET":
      return applySetEdit(data, form.draft);
  }
}

function GroupFields({ value, onChange }: { value: GroupEdit; onChange: (patch: Partial<GroupEdit>) => void }) {
  return (
    <>
      <DraftField label="Tiêu đề nhóm *">
        <input className="field-input" value={value.title} onChange={(e) => onChange({ title: e.target.value })} />
      </DraftField>
      {value.transcriptText !== null && (
        <DraftField label="Transcript (mỗi dòng: W-Am: lời thoại)">
          <textarea
            className="admin-textarea"
            value={value.transcriptText}
            onChange={(e) => onChange({ transcriptText: e.target.value })}
          />
        </DraftField>
      )}
      {value.passageText !== null && (
        <DraftField label="Văn bản (giữ số dòng ---; ô trống viết {{blank:b1}})">
          <textarea
            className="admin-textarea"
            rows={10}
            value={value.passageText}
            onChange={(e) => onChange({ passageText: e.target.value })}
          />
        </DraftField>
      )}
      <p className="admin-modal-note">
        Câu hỏi con là các mục riêng: mở từng câu để sửa. Âm thanh, ảnh và bảng sửa ở phần JSON.
      </p>
    </>
  );
}

function SetFields({ value, onChange }: { value: SetEdit; onChange: (patch: Partial<SetEdit>) => void }) {
  const refs = useContentRefs(value.items?.map((item) => item.id) ?? []);
  const items = value.items?.map((item) => ({ ...item, title: item.title || refs.get(item.id)?.title || item.id }));
  return (
    <>
      <DraftField label="Tiêu đề bộ đề *">
        <input className="field-input" value={value.title} onChange={(e) => onChange({ title: e.target.value })} />
      </DraftField>
      <DraftField label="Giới hạn thời gian (phút, để trống = không giới hạn)">
        <input
          type="number"
          min={1}
          className="field-input"
          value={value.timeLimitMinutes}
          onChange={(e) => onChange({ timeLimitMinutes: e.target.value })}
        />
      </DraftField>
      <DraftField label="Mô tả">
        <textarea
          className="admin-textarea"
          value={value.description}
          onChange={(e) => onChange({ description: e.target.value })}
        />
      </DraftField>
      {items ? (
        <SetItemPicker items={items} onChange={(next) => onChange({ items: next })} />
      ) : (
        <p className="admin-modal-note">Danh sách câu của bộ đề này chỉ sửa được ở phần JSON.</p>
      )}
    </>
  );
}

function FormFields({ form, onChange }: { form: Form; onChange: (form: Form) => void }) {
  // Mỗi nhánh ghép patch vào đúng kiểu bản nháp của nó.
  const patch = <T,>(draft: T, next: Partial<T>) => ({ ...draft, ...next });
  switch (form.type) {
    case "WORD":
      return <WordDraftFields value={form.draft} onChange={(p) => onChange({ ...form, draft: patch(form.draft, p) })} />;
    case "DECK":
      return <DeckDraftFields value={form.draft} onChange={(p) => onChange({ ...form, draft: patch(form.draft, p) })} />;
    case "GRAMMAR_TOPIC":
      return (
        <GrammarTopicDraftFields value={form.draft} onChange={(p) => onChange({ ...form, draft: patch(form.draft, p) })} />
      );
    case "GRAMMAR_LESSON":
      return (
        <GrammarLessonDraftFields value={form.draft} onChange={(p) => onChange({ ...form, draft: patch(form.draft, p) })} />
      );
    case "QUESTION":
      return (
        <ChoiceFields
          value={form.draft}
          count={form.draft.options.length}
          promptLabel={form.draft.hasPrompt ? "Nội dung câu hỏi" : null}
          onChange={(p) => onChange({ ...form, draft: { ...form.draft, ...p } })}
        />
      );
    case "QUESTION_GROUP":
      return <GroupFields value={form.draft} onChange={(p) => onChange({ ...form, draft: patch(form.draft, p) })} />;
    case "PRACTICE_SET":
      return <SetFields value={form.draft} onChange={(p) => onChange({ ...form, draft: patch(form.draft, p) })} />;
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
  const [form, setForm] = useState(() => formFor(type, data));
  const [json, setJson] = useState(() => JSON.stringify(data, null, 2));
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
      setJson(JSON.stringify(applyForm(form, base), null, 2));
      return setUseJson(true);
    }
    const parsed = parseJson();
    const next = parsed && formFor(type, parsed);
    if (!parsed) return;
    if (!next) return setError("JSON vừa sửa có phần form không thể hiện được; hãy lưu bằng JSON.");
    setBase(parsed);
    setForm(next);
    setUseJson(false);
  }

  function save() {
    setError(null);
    if (useJson || !form) {
      const parsed = parseJson();
      if (parsed) onSave(parsed);
      return;
    }
    const problem = formError(form, base);
    if (problem) return setError(problem);
    onSave(applyForm(form, base));
  }

  return (
    <div className="admin-form">
      {error && (
        <div role="alert" className="form-alert-error">
          {error}
        </div>
      )}
      {form && !useJson ? (
        <FormFields form={form} onChange={setForm} />
      ) : (
        <>
          {!form && (
            <p className="admin-modal-note">
              Bản nháp này có phần form chưa thể hiện được, nên chỉ sửa bằng JSON để không làm mất dữ liệu.
            </p>
          )}
          <DraftField label="Dữ liệu bản nháp (JSON)">
            <textarea className="admin-textarea" rows={12} value={json} onChange={(e) => setJson(e.target.value)} />
          </DraftField>
        </>
      )}
      {form && (
        <button type="button" className="btn-ghost btn-sm" onClick={toggle}>
          {useJson ? "Quay lại form" : "Nâng cao: sửa JSON"}
        </button>
      )}
      <div className="admin-form-actions">
        <button type="button" className="btn-ghost btn-sm" disabled={busy} onClick={onCancel}>
          Hủy sửa
        </button>
        <button type="button" className="btn-lime btn-sm" disabled={busy} onClick={save}>
          Lưu cập nhật nháp
        </button>
      </div>
    </div>
  );
}
