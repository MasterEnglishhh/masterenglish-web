"use client";

import { MAX_SENSES, emptySense, type SenseDraft, type WordDraft } from "../../lib/draft-forms";
import { moveItem } from "../../lib/content-payloads";
import { CEFR_OPTIONS, DraftField, DraftRow } from "./draft-field";

const PARTS_OF_SPEECH = [
  ["NOUN", "Danh từ (NOUN)"],
  ["VERB", "Động từ (VERB)"],
  ["ADJECTIVE", "Tính từ (ADJECTIVE)"],
  ["ADVERB", "Trạng từ (ADVERB)"],
  ["PREPOSITION", "Giới từ (PREPOSITION)"],
  ["CONJUNCTION", "Liên từ (CONJUNCTION)"],
] as const;

function SenseFields({
  value,
  onChange,
}: {
  value: SenseDraft;
  onChange: (patch: Partial<SenseDraft>) => void;
}) {
  const setExample = (index: number, patch: Partial<SenseDraft["examples"][number]>) =>
    onChange({
      examples: value.examples.map((example, i) => (i === index ? { ...example, ...patch } : example)),
    });
  return (
    <>
      <DraftRow>
        <DraftField label="Từ loại">
          <select
            className="admin-select field-select"
            value={value.partOfSpeech}
            onChange={(e) => onChange({ partOfSpeech: e.target.value })}
          >
            {/* Giữ từ loại lạ của bản cũ để không đổi ngầm khi lưu. */}
            {!PARTS_OF_SPEECH.some(([code]) => code === value.partOfSpeech) && (
              <option value={value.partOfSpeech}>{value.partOfSpeech}</option>
            )}
            {PARTS_OF_SPEECH.map(([code, label]) => (
              <option key={code} value={code}>
                {label}
              </option>
            ))}
          </select>
        </DraftField>
        <DraftField label="Cấp độ CEFR">
          <select
            className="admin-select field-select"
            value={value.cefrLevel}
            onChange={(e) => onChange({ cefrLevel: e.target.value })}
          >
            {CEFR_OPTIONS.map(([code, label]) => (
              <option key={code} value={code}>
                {label}
              </option>
            ))}
          </select>
        </DraftField>
      </DraftRow>
      <DraftField label="Nghĩa tiếng Việt *">
        <input
          type="text"
          required
          className="field-input"
          placeholder="ví dụ: Kiên trì, bền bỉ"
          value={value.meaningVi}
          onChange={(e) => onChange({ meaningVi: e.target.value })}
        />
      </DraftField>
      <DraftField label="Định nghĩa tiếng Anh">
        <input
          type="text"
          className="field-input"
          value={value.definitionEn}
          onChange={(e) => onChange({ definitionEn: e.target.value })}
        />
      </DraftField>
      {value.examples.map((example, index) => (
        <DraftRow key={example.id ?? index}>
          <DraftField label={`Ví dụ ${index + 1} (tiếng Anh)`}>
            <input
              type="text"
              className="field-input"
              value={example.en}
              onChange={(e) => setExample(index, { en: e.target.value })}
            />
          </DraftField>
          <DraftField label={`Dịch ví dụ ${index + 1}`}>
            <input
              type="text"
              className="field-input"
              value={example.vi}
              onChange={(e) => setExample(index, { vi: e.target.value })}
            />
          </DraftField>
        </DraftRow>
      ))}
      <div className="admin-tabs">
        <button
          type="button"
          className="btn-ghost btn-sm"
          onClick={() => onChange({ examples: [...value.examples, { en: "", vi: "" }] })}
        >
          Thêm ví dụ
        </button>
        <button
          type="button"
          className="btn-ghost btn-sm"
          disabled={value.examples.length === 0}
          onClick={() => onChange({ examples: value.examples.slice(0, -1) })}
        >
          Bỏ ví dụ cuối
        </button>
      </div>
    </>
  );
}

/** Từ vựng với một hoặc nhiều nghĩa, mỗi nghĩa có nhiều ví dụ. */
export function WordDraftFields({
  value,
  onChange,
}: {
  value: WordDraft;
  onChange: (patch: Partial<WordDraft>) => void;
}) {
  const setSense = (index: number, patch: Partial<SenseDraft>) =>
    onChange({ senses: value.senses.map((sense, i) => (i === index ? { ...sense, ...patch } : sense)) });
  return (
    <>
      <DraftRow>
        <DraftField label="Từ vựng (Lemma) *">
          <input
            type="text"
            required
            className="field-input"
            placeholder="ví dụ: persistent"
            value={value.lemma}
            onChange={(e) => onChange({ lemma: e.target.value })}
          />
        </DraftField>
        <DraftField label="Phiên âm IPA">
          <input
            type="text"
            className="field-input"
            placeholder="ví dụ: /pəˈsɪstənt/"
            value={value.ipa}
            onChange={(e) => onChange({ ipa: e.target.value })}
          />
        </DraftField>
      </DraftRow>
      {value.senses.map((sense, index) => (
        <fieldset key={sense.id ?? index} className="admin-preview-meta">
          <legend className="field-label">Nghĩa {index + 1}</legend>
          <SenseFields value={sense} onChange={(patch) => setSense(index, patch)} />
          {value.senses.length > 1 && (
            <div className="admin-tabs">
              <button
                type="button"
                className="btn-ghost btn-sm"
                aria-label={`Đưa nghĩa ${index + 1} lên`}
                disabled={index === 0}
                onClick={() => onChange({ senses: moveItem(value.senses, index, -1) })}
              >
                ↑
              </button>
              <button
                type="button"
                className="btn-ghost btn-sm"
                aria-label={`Đưa nghĩa ${index + 1} xuống`}
                disabled={index === value.senses.length - 1}
                onClick={() => onChange({ senses: moveItem(value.senses, index, 1) })}
              >
                ↓
              </button>
              <button
                type="button"
                className="btn-ghost btn-sm"
                onClick={() => onChange({ senses: value.senses.filter((_, i) => i !== index) })}
              >
                Bỏ nghĩa {index + 1}
              </button>
            </div>
          )}
        </fieldset>
      ))}
      <button
        type="button"
        className="btn-ghost btn-sm"
        disabled={value.senses.length >= MAX_SENSES}
        onClick={() => onChange({ senses: [...value.senses, emptySense()] })}
      >
        Thêm nghĩa
      </button>
    </>
  );
}
