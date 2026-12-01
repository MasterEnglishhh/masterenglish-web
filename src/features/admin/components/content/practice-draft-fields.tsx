"use client";

import { useId } from "react";

export interface QuestionDraft {
  category: "GRAMMAR" | "TOEIC" | "VOCABULARY";
  partNumber: string;
  difficulty: "EASY" | "MEDIUM" | "HARD";
  prompt: string;
  optionA: string;
  optionB: string;
  optionC: string;
  optionD: string;
  correctIndex: 0 | 1 | 2 | 3;
  explanation: string;
  topicId: string;
}

export interface QuestionGroupDraft {
  category: "TOEIC";
  partNumber: 3 | 4 | 6 | 7;
  groupType: "CONVERSATION" | "TALK" | "TEXT_COMPLETION" | "PASSAGE";
  title: string;
  passageText: string;
  transcriptText: string;
}

export type { PracticeSetDraft } from "./practice-set-draft-fields";
export {
  emptyPracticeSet,
  PracticeSetDraftFields,
} from "./practice-set-draft-fields";

export const emptyQuestion: QuestionDraft = {
  category: "GRAMMAR",
  partNumber: "",
  difficulty: "MEDIUM",
  prompt: "",
  optionA: "",
  optionB: "",
  optionC: "",
  optionD: "",
  correctIndex: 0,
  explanation: "",
  topicId: "",
};

export const emptyQuestionGroup: QuestionGroupDraft = {
  category: "TOEIC",
  partNumber: 7,
  groupType: "PASSAGE",
  title: "",
  passageText: "",
  transcriptText: "",
};

export function QuestionDraftFields({
  value,
  onChange,
}: {
  value: QuestionDraft;
  onChange: (patch: Partial<QuestionDraft>) => void;
}) {
  const id = useId();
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
        <div>
          <label htmlFor={`${id}-topic`} className="field-label">
            Mã chủ điểm Grammar (UUID, nếu có)
          </label>
          <input
            id={`${id}-topic`}
            className="field-input"
            value={value.topicId}
            onChange={(e) => onChange({ topicId: e.target.value })}
            placeholder="e5000000-0050-4000-8000-000000000001"
          />
        </div>
      </div>
      <div>
        <label htmlFor={`${id}-prompt`} className="field-label">
          Nội dung câu hỏi *
        </label>
        <textarea
          id={`${id}-prompt`}
          className="admin-textarea"
          value={value.prompt}
          onChange={(e) => onChange({ prompt: e.target.value })}
          placeholder="The store opens ------- 9 A.M."
          required
        />
      </div>
      <div className="admin-form-grid">
        {(["optionA", "optionB", "optionC", "optionD"] as const).map(
          (field, idx) => (
            <div key={field}>
              <label htmlFor={`${id}-${field}`} className="field-label">
                Đáp án {String.fromCharCode(65 + idx)} *
              </label>
              <input
                id={`${id}-${field}`}
                className="field-input"
                value={value[field]}
                onChange={(e) => onChange({ [field]: e.target.value })}
                required
              />
            </div>
          )
        )}
      </div>
      <div className="admin-form-grid">
        <div>
          <label htmlFor={`${id}-correct`} className="field-label">
            Đáp án đúng *
          </label>
          <select
            id={`${id}-correct`}
            className="admin-select"
            value={value.correctIndex}
            onChange={(e) =>
              onChange({
                correctIndex: Number(e.target.value) as 0 | 1 | 2 | 3,
              })
            }
          >
            <option value={0}>Đáp án A</option>
            <option value={1}>Đáp án B</option>
            <option value={2}>Đáp án C</option>
            <option value={3}>Đáp án D</option>
          </select>
        </div>
        <div>
          <label htmlFor={`${id}-exp`} className="field-label">
            Giải thích đáp án
          </label>
          <input
            id={`${id}-exp`}
            className="field-input"
            value={value.explanation}
            onChange={(e) => onChange({ explanation: e.target.value })}
            placeholder="Giải thích ngắn gọn vì sao đúng..."
          />
        </div>
      </div>
    </>
  );
}

export function QuestionGroupDraftFields({
  value,
  onChange,
}: {
  value: QuestionGroupDraft;
  onChange: (patch: Partial<QuestionGroupDraft>) => void;
}) {
  const id = useId();
  return (
    <>
      <div>
        <label htmlFor={`${id}-title`} className="field-label">
          Tiêu đề nhóm câu hỏi *
        </label>
        <input
          id={`${id}-title`}
          className="field-input"
          value={value.title}
          onChange={(e) => onChange({ title: e.target.value })}
          placeholder="Ví dụ: P7 - Thông báo lịch họp"
          required
        />
      </div>
      <div className="admin-form-grid">
        <div>
          <label htmlFor={`${id}-part`} className="field-label">
            Part TOEIC
          </label>
          <select
            id={`${id}-part`}
            className="admin-select"
            value={value.partNumber}
            onChange={(e) =>
              onChange({
                partNumber: Number(e.target.value) as 3 | 4 | 6 | 7,
              })
            }
          >
            <option value={3}>Part 3 · Hội thoại</option>
            <option value={4}>Part 4 · Bài nói</option>
            <option value={6}>Part 6 · Hoàn thành đoạn</option>
            <option value={7}>Part 7 · Đọc hiểu</option>
          </select>
        </div>
        <div>
          <label htmlFor={`${id}-type`} className="field-label">
            Loại nhóm
          </label>
          <select
            id={`${id}-type`}
            className="admin-select"
            value={value.groupType}
            onChange={(e) =>
              onChange({
                groupType: e.target.value as QuestionGroupDraft["groupType"],
              })
            }
          >
            <option value="CONVERSATION">Hội thoại (CONVERSATION)</option>
            <option value="TALK">Bài nói (TALK)</option>
            <option value="TEXT_COMPLETION">Điền đoạn (TEXT_COMPLETION)</option>
            <option value="PASSAGE">Đoạn đọc (PASSAGE)</option>
          </select>
        </div>
      </div>
      <div>
        <label htmlFor={`${id}-passage`} className="field-label">
          Nội dung đoạn đọc / ngữ cảnh
        </label>
        <textarea
          id={`${id}-passage`}
          className="admin-textarea"
          value={value.passageText}
          onChange={(e) => onChange({ passageText: e.target.value })}
          placeholder="Nhập nội dung đoạn văn bản hiển thị trước khi nộp..."
        />
      </div>
      <div>
        <label htmlFor={`${id}-trans`} className="field-label">
          Bản chép lời (Transcript — hiển thị sau nộp)
        </label>
        <textarea
          id={`${id}-trans`}
          className="admin-textarea"
          value={value.transcriptText}
          onChange={(e) => onChange({ transcriptText: e.target.value })}
          placeholder="Nhập transcript nếu là bài nghe Part 3/4..."
        />
      </div>
    </>
  );
}
