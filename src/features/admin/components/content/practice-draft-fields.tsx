"use client";

import { useId } from "react";
import {
  emptyChoice,
  optionCount,
  SPEAKERS,
  type ChoiceDraft,
  type QuestionDraft,
  type QuestionGroupDraft,
} from "../../lib/content-payloads";
import { DraftField } from "./draft-field";
import { MediaPicker } from "./media-picker";
import { TopicSelect } from "./topic-select";

export type { QuestionDraft, QuestionGroupDraft };

export { QuestionGroupDraftFields } from "./group-draft-fields";
export type { PracticeSetDraft } from "./practice-set-draft-fields";
export {
  emptyPracticeSet,
  PracticeSetDraftFields,
} from "./practice-set-draft-fields";

export const emptyQuestion: QuestionDraft = {
  ...emptyChoice(),
  category: "GRAMMAR",
  partNumber: "",
  difficulty: "MEDIUM",
  topicId: "",
  speaker: "W-Am",
  spokenText: "",
  audio: null,
  image: null,
  imageAlt: "",
};

export const emptyQuestionGroup: QuestionGroupDraft = {
  partNumber: 7,
  difficulty: "MEDIUM",
  title: "",
  audio: null,
  image: null,
  imageAlt: "",
  transcriptText: "",
  passageText: "",
  children: [emptyChoice(), emptyChoice()],
};

/** Đề bài, đáp án, đáp án đúng và giải thích của một câu. */
export function ChoiceFields({
  value,
  count,
  promptLabel,
  onChange,
}: {
  value: ChoiceDraft;
  count: number;
  promptLabel: string | null;
  onChange: (patch: Partial<ChoiceDraft>) => void;
}) {
  return (
    <>
      {promptLabel && (
        <DraftField label={promptLabel}>
          <textarea
            className="admin-textarea"
            value={value.prompt}
            onChange={(e) => onChange({ prompt: e.target.value })}
          />
        </DraftField>
      )}
      <div className="admin-form-grid">
        {value.options.slice(0, count).map((option, index) => (
          <DraftField key={index} label={`Đáp án ${String.fromCharCode(65 + index)} *`}>
            <input
              className="field-input"
              value={option}
              onChange={(e) =>
                onChange({
                  options: value.options.map((old, i) => (i === index ? e.target.value : old)),
                })
              }
              required
            />
          </DraftField>
        ))}
      </div>
      <div className="admin-form-grid">
        <DraftField label="Đáp án đúng *">
          <select
            className="admin-select"
            value={value.correctIndex}
            onChange={(e) => onChange({ correctIndex: Number(e.target.value) })}
          >
            {value.options.slice(0, count).map((_, index) => (
              <option key={index} value={index}>
                Đáp án {String.fromCharCode(65 + index)}
              </option>
            ))}
          </select>
        </DraftField>
        <DraftField label="Giải thích đáp án *">
          <input
            className="field-input"
            value={value.explanation}
            onChange={(e) => onChange({ explanation: e.target.value })}
          />
        </DraftField>
      </div>
    </>
  );
}

export function QuestionDraftFields({
  value,
  onChange,
}: {
  value: QuestionDraft;
  onChange: (patch: Partial<QuestionDraft>) => void;
}) {
  const id = useId();
  const part = value.category === "TOEIC" ? value.partNumber : "";
  const listening = part === "1" || part === "2";
  return (
    <>
      <div className="admin-form-grid">
        <div>
          <label htmlFor={`${id}-cat`} className="field-label">
            Phân hệ câu hỏi
          </label>
          <select
            id={`${id}-cat`}
            className="admin-select"
            value={value.category}
            onChange={(e) =>
              onChange({
                category: e.target.value as QuestionDraft["category"],
              })
            }
          >
            <option value="GRAMMAR">Ngữ pháp (GRAMMAR)</option>
            <option value="TOEIC">TOEIC</option>
            <option value="VOCABULARY">Từ vựng (VOCABULARY)</option>
          </select>
        </div>
        <div>
          <label htmlFor={`${id}-diff`} className="field-label">
            Độ khó
          </label>
          <select
            id={`${id}-diff`}
            className="admin-select"
            value={value.difficulty}
            onChange={(e) =>
              onChange({
                difficulty: e.target.value as QuestionDraft["difficulty"],
              })
            }
          >
            <option value="EASY">Dễ (EASY)</option>
            <option value="MEDIUM">Vừa (MEDIUM)</option>
            <option value="HARD">Khó (HARD)</option>
          </select>
        </div>
      </div>
      <div className="admin-form-grid">
        <div>
          <label htmlFor={`${id}-part`} className="field-label">
            Part TOEIC (1–7, để trống nếu không phải TOEIC)
          </label>
          <input
            id={`${id}-part`}
            type="number"
            min={1}
            max={7}
            className="field-input"
            value={value.partNumber}
            onChange={(e) => onChange({ partNumber: e.target.value })}
            placeholder="5"
          />
        </div>
        <TopicSelect
          label="Chủ điểm ngữ pháp (nếu có)"
          value={value.topicId}
          onChange={(topicId) => onChange({ topicId })}
        />
      </div>
      {listening && (
        <>
          <MediaPicker
            label="File âm thanh *"
            mediaType="AUDIO"
            value={value.audio}
            onChange={(audio) => onChange({ audio })}
          />
          <DraftField label="Giọng đọc">
            <select
              className="admin-select"
              value={value.speaker}
              onChange={(e) => onChange({ speaker: e.target.value })}
            >
              {SPEAKERS.map((speaker) => (
                <option key={speaker} value={speaker}>
                  {speaker}
                </option>
              ))}
            </select>
          </DraftField>
        </>
      )}
      {part === "1" && (
        <>
          <MediaPicker
            label="Ảnh *"
            mediaType="IMAGE"
            value={value.image}
            onChange={(image) => onChange({ image })}
          />
          <DraftField label="Mô tả ảnh *">
            <input
              className="field-input"
              value={value.imageAlt}
              onChange={(e) => onChange({ imageAlt: e.target.value })}
            />
          </DraftField>
        </>
      )}
      {part === "2" && (
        <DraftField label="Lời câu hỏi được đọc *">
          <input
            className="field-input"
            value={value.spokenText}
            onChange={(e) => onChange({ spokenText: e.target.value })}
          />
        </DraftField>
      )}
      <ChoiceFields
        value={value}
        count={optionCount(part)}
        promptLabel={listening ? null : "Nội dung câu hỏi *"}
        onChange={onChange}
      />
    </>
  );
}
