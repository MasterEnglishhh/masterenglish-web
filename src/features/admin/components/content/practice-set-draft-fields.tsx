"use client";

import { useId } from "react";

export interface PracticeSetDraft {
  category: "TOEIC" | "GRAMMAR" | "VOCABULARY";
  title: string;
  description: string;
  partNumber: string;
  difficulty: "EASY" | "MEDIUM" | "HARD";
  selectionMode: "FIXED" | "DYNAMIC";
  questionCount: number;
  timeLimitMinutes: string;
  itemIdsText: string;
}

export const emptyPracticeSet: PracticeSetDraft = {
  category: "TOEIC",
  title: "",
  description: "",
  partNumber: "",
  difficulty: "MEDIUM",
  selectionMode: "FIXED",
  questionCount: 10,
  timeLimitMinutes: "",
  itemIdsText: "",
};

export function PracticeSetDraftFields({
  value,
  onChange,
}: {
  value: PracticeSetDraft;
  onChange: (patch: Partial<PracticeSetDraft>) => void;
}) {
  const id = useId();
  return (
    <>
      <div>
        <label htmlFor={`${id}-title`} className="field-label">
          Tiêu đề bộ đề *
        </label>
        <input
          id={`${id}-title`}
          className="field-input"
          value={value.title}
          onChange={(e) => onChange({ title: e.target.value })}
          placeholder="Ví dụ: Bộ đề TOEIC Part 5 cơ bản"
          required
        />
      </div>
      <div className="admin-form-grid">
        <div>
          <label htmlFor={`${id}-cat`} className="field-label">
            Phân hệ
          </label>
          <select
            id={`${id}-cat`}
            className="admin-select"
            value={value.category}
            onChange={(e) =>
              onChange({
                category: e.target.value as PracticeSetDraft["category"],
              })
            }
          >
            <option value="TOEIC">TOEIC</option>
            <option value="GRAMMAR">GRAMMAR</option>
            <option value="VOCABULARY">VOCABULARY</option>
          </select>
        </div>
        <div>
          <label htmlFor={`${id}-mode`} className="field-label">
            Chế độ chọn câu
          </label>
          <select
            id={`${id}-mode`}
            className="admin-select"
            value={value.selectionMode}
            onChange={(e) =>
              onChange({
                selectionMode: e.target
                  .value as PracticeSetDraft["selectionMode"],
              })
            }
          >
            <option value="FIXED">Cố định (FIXED)</option>
            <option value="DYNAMIC">Động (DYNAMIC)</option>
          </select>
        </div>
      </div>
      <div className="admin-form-grid">
        <div>
          <label htmlFor={`${id}-part`} className="field-label">
            Part (để trống nếu nhiều Part)
          </label>
          <input
            id={`${id}-part`}
            type="number"
            min={1}
            max={7}
            className="field-input"
            value={value.partNumber}
            onChange={(e) => onChange({ partNumber: e.target.value })}
          />
        </div>
        <div>
          <label htmlFor={`${id}-time`} className="field-label">
            Giới hạn thời gian (phút, để trống = không giới hạn)
          </label>
          <input
            id={`${id}-time`}
            type="number"
            min={1}
            className="field-input"
            value={value.timeLimitMinutes}
            onChange={(e) => onChange({ timeLimitMinutes: e.target.value })}
          />
        </div>
      </div>
      {value.selectionMode === "DYNAMIC" ? (
        <div>
          <label htmlFor={`${id}-count`} className="field-label">
            Số câu chọn động
          </label>
          <input
            id={`${id}-count`}
            type="number"
            min={1}
            max={100}
            className="field-input"
            value={value.questionCount}
            onChange={(e) =>
              onChange({ questionCount: Number(e.target.value) || 10 })
            }
          />
        </div>
      ) : (
        <div>
          <label htmlFor={`${id}-items`} className="field-label">
            Danh sách UUID câu hỏi (mỗi dòng 1 UUID)
          </label>
          <textarea
            id={`${id}-items`}
            className="admin-textarea"
            value={value.itemIdsText}
            onChange={(e) => onChange({ itemIdsText: e.target.value })}
            placeholder="e5000000-0010-4000-8000-000000000001"
          />
        </div>
      )}
      <div>
        <label htmlFor={`${id}-desc`} className="field-label">
          Mô tả bộ đề
        </label>
        <textarea
          id={`${id}-desc`}
          className="admin-textarea"
          value={value.description}
          onChange={(e) => onChange({ description: e.target.value })}
        />
      </div>
    </>
  );
}
