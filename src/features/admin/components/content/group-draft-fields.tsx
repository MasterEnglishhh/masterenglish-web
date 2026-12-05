"use client";

import { useState } from "react";
import {
  buildGroupData,
  childRange,
  emptyChoice,
  emptyPart7Doc,
  type QuestionGroupDraft,
} from "../../lib/content-payloads";
import { ImportItemCard } from "../import-row-preview";
import { DraftField } from "./draft-field";
import { MediaPicker } from "./media-picker";
import { Part7DocumentsField } from "./part7-documents-field";
import { ChoiceFields } from "./practice-draft-fields";

export function QuestionGroupDraftFields({
  value,
  onChange,
}: {
  value: QuestionGroupDraft;
  onChange: (patch: Partial<QuestionGroupDraft>) => void;
}) {
  const [previewOpen, setPreviewOpen] = useState(false);
  const part = value.partNumber;
  const [min, max] = childRange[part];
  const resize = (partNumber: QuestionGroupDraft["partNumber"]) => {
    const count = childRange[partNumber][0];
    onChange({
      partNumber,
      ...(partNumber === 7 && !value.documents ? { documents: [emptyPart7Doc()] } : {}),
      children: Array.from({ length: count }, (_, i) => value.children[i] ?? emptyChoice()),
    });
  };
  return (
    <>
      <DraftField label="Tiêu đề nhóm câu hỏi *">
        <input
          className="field-input"
          value={value.title}
          onChange={(e) => onChange({ title: e.target.value })}
          placeholder="Ví dụ: P7 - Thông báo lịch họp"
          required
        />
      </DraftField>
      <div className="admin-form-grid">
        <DraftField label="Part TOEIC">
          <select
            className="admin-select"
            value={part}
            onChange={(e) => resize(Number(e.target.value) as QuestionGroupDraft["partNumber"])}
          >
            <option value={3}>Part 3 · Hội thoại</option>
            <option value={4}>Part 4 · Bài nói</option>
            <option value={6}>Part 6 · Hoàn thành đoạn</option>
            <option value={7}>Part 7 · Đọc hiểu</option>
          </select>
        </DraftField>
        <DraftField label="Độ khó">
          <select
            className="admin-select"
            value={value.difficulty}
            onChange={(e) =>
              onChange({ difficulty: e.target.value as QuestionGroupDraft["difficulty"] })
            }
          >
            <option value="EASY">Dễ (EASY)</option>
            <option value="MEDIUM">Vừa (MEDIUM)</option>
            <option value="HARD">Khó (HARD)</option>
          </select>
        </DraftField>
      </div>
      <fieldset key={part} className="admin-preview-meta">
        <legend className="field-label">Học liệu chung</legend>
        {part <= 4 ? (
          <>
            <MediaPicker
              label="File âm thanh *"
              mediaType="AUDIO"
              value={value.audio}
              onChange={(audio) => onChange({ audio })}
            />
            <MediaPicker
              label="Ảnh/biểu đồ (nếu có)"
              mediaType="IMAGE"
              value={value.image}
              onChange={(image) => onChange({ image })}
            />
            {value.image && (
              <DraftField label="Mô tả ảnh *">
                <input
                  className="field-input"
                  value={value.imageAlt}
                  onChange={(e) => onChange({ imageAlt: e.target.value })}
                />
              </DraftField>
            )}
            <DraftField label="Transcript * (mỗi dòng: W-Am: lời thoại)">
              <textarea
                className="admin-textarea"
                value={value.transcriptText}
                onChange={(e) => onChange({ transcriptText: e.target.value })}
                placeholder={"W-Am: Did you book the room?\nM-Cn: Yes, for ten o'clock."}
              />
            </DraftField>
          </>
        ) : part === 6 ? (
          <>
            <DraftField label="Đoạn văn * (đánh dấu 4 chỗ trống: {{blank:b1}} … {{blank:b4}})">
              <textarea
                className="admin-textarea"
                value={value.passageText}
                onChange={(e) => onChange({ passageText: e.target.value })}
              />
            </DraftField>
            <MediaPicker
              label="Ảnh minh họa đính kèm (tùy chọn)"
              mediaType="IMAGE"
              value={value.image}
              onChange={(image) => onChange({ image })}
            />
            {value.image && (
              <DraftField label="Mô tả ảnh *">
                <input
                  className="field-input"
                  value={value.imageAlt}
                  onChange={(e) => onChange({ imageAlt: e.target.value })}
                />
              </DraftField>
            )}
          </>
        ) : (
          <Part7DocumentsField value={value} onChange={onChange} />
        )}
        <div className="admin-tabs">
          <button
            type="button"
            className="btn-ghost btn-sm"
            onClick={() => setPreviewOpen((open) => !open)}
          >
            {previewOpen ? "Ẩn xem trước" : "Xem trước như học viên"}
          </button>
        </div>
        {previewOpen && (
          <div className="admin-section-gap">
            {part <= 4 && (
              <p className="admin-modal-note">
                Lưu ý: Bản chép lời (transcript) và giải thích chỉ hiển thị cho học viên sau khi nộp bài (AFTER_SUBMIT).
              </p>
            )}
            {part >= 6 && (
              <p className="admin-modal-note">
                Lưu ý: Giải thích đáp án chỉ hiển thị cho học viên sau khi nộp bài (AFTER_SUBMIT).
              </p>
            )}
            <ImportItemCard data={buildGroupData(value)} headerLabel="Xem trước như học viên" />
          </div>
        )}
      </fieldset>
      {value.children.map((child, index) => (
        <fieldset key={index} className="admin-preview-meta">
          <legend className="field-label">Câu {index + 1}</legend>
          <ChoiceFields
            value={child}
            count={4}
            promptLabel={part === 6 ? "Nội dung câu hỏi (có thể để trống)" : "Nội dung câu hỏi *"}
            onChange={(patch) =>
              onChange({
                children: value.children.map((old, i) =>
                  i === index ? { ...old, ...patch } : old
                ),
              })
            }
          />
        </fieldset>
      ))}
      {min !== max && (
        <div className="admin-tabs">
          <button
            type="button"
            className="btn-ghost btn-sm"
            disabled={value.children.length >= max}
            onClick={() => onChange({ children: [...value.children, emptyChoice()] })}
          >
            Thêm câu
          </button>
          <button
            type="button"
            className="btn-ghost btn-sm"
            disabled={value.children.length <= min}
            onClick={() => onChange({ children: value.children.slice(0, -1) })}
          >
            Bỏ câu cuối
          </button>
        </div>
      )}
    </>
  );
}
