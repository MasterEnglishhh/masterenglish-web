"use client";

import { useId } from "react";
import { Input } from "@/components/ui/forms/input";
import { Textarea } from "@/components/ui/forms/textarea";
import {
  emptyChoice,
  emptyQuestion,
  emptyQuestionGroup,
  optionCount,
  SPEAKERS,
  type ChoiceDraft,
  type QuestionDraft,
  type QuestionGroupDraft,
} from "../../model/content-payloads.model";
import type { PracticeSetDraft } from "../../model/drafts/draft-forms.model";
import { emptyPracticeSet } from "../../model/drafts/draft-forms.model";
import { MediaPicker } from "../../pickers/media-picker";
import { TopicSelect } from "../../pickers/topic-select";
import {
  ADMIN_SELECT_CLASS,
  DraftField,
  DraftRow,
} from "../editor/draft-field";

export type { PracticeSetDraft, QuestionDraft, QuestionGroupDraft };
export { emptyPracticeSet, emptyQuestion, emptyQuestionGroup };
export { QuestionGroupDraftFields } from "./group-draft-fields";
export { PracticeSetDraftFields } from "./practice-set-draft-fields";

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
    <div className="space-y-3">
      {promptLabel && (
        <DraftField label={promptLabel}>
          <Textarea
            value={value.prompt}
            onChange={(e) => onChange({ prompt: e.target.value })}
          />
        </DraftField>
      )}
      <DraftRow>
        {value.options.slice(0, count).map((option, index) => (
          <DraftField
            key={index}
            label={`Đáp án ${String.fromCharCode(65 + index)} *`}
          >
            <Input
              value={option}
              onChange={(e) =>
                onChange({
                  options: value.options.map((old, i) =>
                    i === index ? e.target.value : old
                  ),
                })
              }
              required
            />
          </DraftField>
        ))}
      </DraftRow>
      <DraftRow>
        <DraftField label="Đáp án đúng *">
          <select
            className={ADMIN_SELECT_CLASS}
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
          <Input
            value={value.explanation}
            onChange={(e) => onChange({ explanation: e.target.value })}
          />
        </DraftField>
      </DraftRow>
    </div>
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
  const initialChoice = emptyChoice();
  void initialChoice;
  return (
    <div className="space-y-3.5">
      <DraftRow>
        <div>
          <label
            htmlFor={`${id}-cat`}
            className="text-ink mb-1.5 block text-sm font-extrabold"
          >
            Phân hệ câu hỏi
          </label>
          <select
            id={`${id}-cat`}
            className={ADMIN_SELECT_CLASS}
            value={value.category}
            onChange={(e) =>
              onChange({
                category: e.target.value as QuestionDraft["category"],
              })
            }
          >
            <option value="GRAMMAR">Ngữ pháp</option>
            <option value="TOEIC">TOEIC</option>
            <option value="VOCABULARY">Từ vựng</option>
          </select>
        </div>
        <div>
          <label
            htmlFor={`${id}-diff`}
            className="text-ink mb-1.5 block text-sm font-extrabold"
          >
            Độ khó
          </label>
          <select
            id={`${id}-diff`}
            className={ADMIN_SELECT_CLASS}
            value={value.difficulty}
            onChange={(e) =>
              onChange({
                difficulty: e.target.value as QuestionDraft["difficulty"],
              })
            }
          >
            <option value="EASY">Dễ</option>
            <option value="MEDIUM">Vừa</option>
            <option value="HARD">Khó</option>
          </select>
        </div>
      </DraftRow>
      <DraftRow>
        <div>
          <label
            htmlFor={`${id}-part`}
            className="text-ink mb-1.5 block text-sm font-extrabold"
          >
            Part TOEIC · 1–7, để trống nếu không phải TOEIC
          </label>
          <Input
            id={`${id}-part`}
            type="number"
            min={1}
            max={7}
            value={value.partNumber}
            onChange={(e) => onChange({ partNumber: e.target.value })}
            placeholder="5"
          />
        </div>
        <TopicSelect
          label="Chủ điểm ngữ pháp"
          value={value.topicId}
          onChange={(topicId) => onChange({ topicId })}
        />
      </DraftRow>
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
              className={ADMIN_SELECT_CLASS}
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
            <Input
              value={value.imageAlt}
              onChange={(e) => onChange({ imageAlt: e.target.value })}
            />
          </DraftField>
        </>
      )}
      {part === "2" && (
        <DraftField label="Lời câu hỏi được đọc *">
          <Input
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
    </div>
  );
}
