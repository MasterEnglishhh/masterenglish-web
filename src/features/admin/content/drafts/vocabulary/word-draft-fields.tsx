"use client";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/forms/input";
import { moveItem } from "../../model/content-payloads.model";
import {
  MAX_SENSES,
  emptySense,
  type SenseDraft,
  type WordDraft,
} from "../../model/drafts/draft-forms.model";
import {
  ADMIN_FIELDSET_CLASS,
  ADMIN_SELECT_CLASS,
  CEFR_OPTIONS,
  DraftField,
  DraftRow,
} from "../editor/draft-field";

const PARTS_OF_SPEECH = [
  ["NOUN", "Danh từ"],
  ["VERB", "Động từ"],
  ["ADJECTIVE", "Tính từ"],
  ["ADVERB", "Trạng từ"],
  ["PREPOSITION", "Giới từ"],
  ["CONJUNCTION", "Liên từ"],
] as const;

function SenseFields({
  value,
  onChange,
}: {
  value: SenseDraft;
  onChange: (patch: Partial<SenseDraft>) => void;
}) {
  const setExample = (
    index: number,
    patch: Partial<SenseDraft["examples"][number]>
  ) =>
    onChange({
      examples: value.examples.map((example, i) =>
        i === index ? { ...example, ...patch } : example
      ),
    });
  return (
    <div className="space-y-3">
      <DraftRow>
        <DraftField label="Từ loại">
          <select
            className={ADMIN_SELECT_CLASS}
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
            className={ADMIN_SELECT_CLASS}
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
        <Input
          type="text"
          required
          placeholder="ví dụ: Kiên trì, bền bỉ"
          value={value.meaningVi}
          onChange={(e) => onChange({ meaningVi: e.target.value })}
        />
      </DraftField>
      <DraftField label="Định nghĩa tiếng Anh">
        <Input
          type="text"
          value={value.definitionEn}
          onChange={(e) => onChange({ definitionEn: e.target.value })}
        />
      </DraftField>
      {value.examples.map((example, index) => (
        <DraftRow key={example.id ?? index}>
          <DraftField label={`Ví dụ ${index + 1} (tiếng Anh)`}>
            <Input
              type="text"
              value={example.en}
              onChange={(e) => setExample(index, { en: e.target.value })}
            />
          </DraftField>
          <DraftField label={`Dịch ví dụ ${index + 1}`}>
            <Input
              type="text"
              value={example.vi}
              onChange={(e) => setExample(index, { vi: e.target.value })}
            />
          </DraftField>
        </DraftRow>
      ))}
      <div className="flex flex-wrap gap-2">
        <Button
          variant="ghost"
          size="sm"
          onClick={() =>
            onChange({ examples: [...value.examples, { en: "", vi: "" }] })
          }
        >
          Thêm ví dụ
        </Button>
        <Button
          variant="ghost"
          size="sm"
          disabled={value.examples.length === 0}
          onClick={() => onChange({ examples: value.examples.slice(0, -1) })}
        >
          Bỏ ví dụ cuối
        </Button>
      </div>
    </div>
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
    onChange({
      senses: value.senses.map((sense, i) =>
        i === index ? { ...sense, ...patch } : sense
      ),
    });
  return (
    <div className="space-y-3.5">
      <DraftRow>
        <DraftField label="Từ vựng *">
          <Input
            type="text"
            required
            placeholder="ví dụ: persistent"
            value={value.lemma}
            onChange={(e) => onChange({ lemma: e.target.value })}
          />
        </DraftField>
        <DraftField label="Phiên âm IPA">
          <Input
            type="text"
            placeholder="ví dụ: /pəˈsɪstənt/"
            value={value.ipa}
            onChange={(e) => onChange({ ipa: e.target.value })}
          />
        </DraftField>
      </DraftRow>
      {value.senses.map((sense, index) => (
        <fieldset key={sense.id ?? index} className={ADMIN_FIELDSET_CLASS}>
          <legend className="text-ink px-1 text-sm font-extrabold">
            Nghĩa {index + 1}
          </legend>
          <SenseFields
            value={sense}
            onChange={(patch) => setSense(index, patch)}
          />
          {value.senses.length > 1 && (
            <div className="flex flex-wrap gap-2 pt-1">
              <Button
                variant="ghost"
                size="sm"
                aria-label={`Đưa nghĩa ${index + 1} lên`}
                disabled={index === 0}
                onClick={() =>
                  onChange({ senses: moveItem(value.senses, index, -1) })
                }
              >
                ↑
              </Button>
              <Button
                variant="ghost"
                size="sm"
                aria-label={`Đưa nghĩa ${index + 1} xuống`}
                disabled={index === value.senses.length - 1}
                onClick={() =>
                  onChange({ senses: moveItem(value.senses, index, 1) })
                }
              >
                ↓
              </Button>
              <Button
                variant="ghost"
                size="sm"
                onClick={() =>
                  onChange({
                    senses: value.senses.filter((_, i) => i !== index),
                  })
                }
              >
                Bỏ nghĩa {index + 1}
              </Button>
            </div>
          )}
        </fieldset>
      ))}
      <Button
        variant="ghost"
        size="sm"
        disabled={value.senses.length >= MAX_SENSES}
        onClick={() => onChange({ senses: [...value.senses, emptySense()] })}
      >
        Thêm nghĩa
      </Button>
    </div>
  );
}
