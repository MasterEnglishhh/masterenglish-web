"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/forms/input";
import { Textarea } from "@/components/ui/forms/textarea";
import { ImportItemCard } from "../../../shared/item-preview";
import {
  buildGroupData,
  childRange,
  emptyChoice,
  emptyPart7Doc,
  type QuestionGroupDraft,
} from "../../model/content-payloads.model";
import { MediaPicker } from "../../pickers/media-picker";
import {
  ADMIN_FIELDSET_CLASS,
  ADMIN_NOTE_CLASS,
  ADMIN_SELECT_CLASS,
  DraftField,
  DraftRow,
} from "../editor/draft-field";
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
      ...(partNumber === 7 && !value.documents
        ? { documents: [emptyPart7Doc()] }
        : {}),
      children: Array.from(
        { length: count },
        (_, i) => value.children[i] ?? emptyChoice()
      ),
    });
  };
  return (
    <div className="space-y-3.5">
      <DraftField label="Tiêu đề nhóm câu hỏi *">
        <Input
          value={value.title}
          onChange={(e) => onChange({ title: e.target.value })}
          placeholder="Ví dụ: P7 - Thông báo lịch họp"
          required
        />
      </DraftField>
      <DraftRow>
        <DraftField label="Part TOEIC">
          <select
            className={ADMIN_SELECT_CLASS}
            value={part}
            onChange={(e) =>
              resize(Number(e.target.value) as QuestionGroupDraft["partNumber"])
            }
          >
            <option value={3}>Part 3 · Hội thoại</option>
            <option value={4}>Part 4 · Bài nói</option>
            <option value={6}>Part 6 · Hoàn thành đoạn</option>
            <option value={7}>Part 7 · Đọc hiểu</option>
          </select>
        </DraftField>
        <DraftField label="Độ khó">
          <select
            className={ADMIN_SELECT_CLASS}
            value={value.difficulty}
            onChange={(e) =>
              onChange({
                difficulty: e.target.value as QuestionGroupDraft["difficulty"],
              })
            }
          >
            <option value="EASY">Dễ</option>
            <option value="MEDIUM">Vừa</option>
            <option value="HARD">Khó</option>
          </select>
        </DraftField>
      </DraftRow>
      <fieldset key={part} className={ADMIN_FIELDSET_CLASS}>
        <legend className="text-ink px-1 text-sm font-extrabold">
          Học liệu chung
        </legend>
        {part <= 4 ? (
          <div className="space-y-3">
            <MediaPicker
              label="File âm thanh *"
              mediaType="AUDIO"
              value={value.audio}
              onChange={(audio) => onChange({ audio })}
            />
            <MediaPicker
              label="Ảnh hoặc biểu đồ"
              mediaType="IMAGE"
              value={value.image}
              onChange={(image) => onChange({ image })}
            />
            {value.image && (
              <DraftField label="Mô tả ảnh *">
                <Input
                  value={value.imageAlt}
                  onChange={(e) => onChange({ imageAlt: e.target.value })}
                />
              </DraftField>
            )}
            <DraftField label="Transcript * · mỗi dòng: W-Am: lời thoại">
              <Textarea
                value={value.transcriptText}
                onChange={(e) => onChange({ transcriptText: e.target.value })}
                placeholder={
                  "W-Am: Did you book the room?\nM-Cn: Yes, for ten o'clock."
                }
              />
            </DraftField>
          </div>
        ) : part === 6 ? (
          <div className="space-y-3">
            <DraftField label="Đoạn văn * · đánh dấu 4 chỗ trống: {{blank:b1}} … {{blank:b4}}">
              <Textarea
                value={value.passageText}
                onChange={(e) => onChange({ passageText: e.target.value })}
              />
            </DraftField>
            <MediaPicker
              label="Ảnh minh họa đính kèm"
              mediaType="IMAGE"
              value={value.image}
              onChange={(image) => onChange({ image })}
            />
            {value.image && (
              <DraftField label="Mô tả ảnh *">
                <Input
                  value={value.imageAlt}
                  onChange={(e) => onChange({ imageAlt: e.target.value })}
                />
              </DraftField>
            )}
          </div>
        ) : (
          <Part7DocumentsField value={value} onChange={onChange} />
        )}
        <div className="flex flex-wrap gap-2 pt-1">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => setPreviewOpen((open) => !open)}
          >
            {previewOpen ? "Ẩn xem trước" : "Xem trước như học viên"}
          </Button>
        </div>
        {previewOpen && (
          <div className="space-y-2.5 pt-2">
            {part <= 4 && (
              <p className={ADMIN_NOTE_CLASS}>
                Lưu ý: Bản chép lời và giải thích chỉ hiển thị cho học viên sau
                khi nộp bài.
              </p>
            )}
            {part >= 6 && (
              <p className={ADMIN_NOTE_CLASS}>
                Lưu ý: Giải thích đáp án chỉ hiển thị cho học viên sau khi nộp
                bài.
              </p>
            )}
            <ImportItemCard
              data={buildGroupData(value)}
              headerLabel="Xem trước như học viên"
            />
          </div>
        )}
      </fieldset>
      {value.children.map((child, index) => (
        <fieldset key={index} className={ADMIN_FIELDSET_CLASS}>
          <legend className="text-ink px-1 text-sm font-extrabold">
            Câu {index + 1}
          </legend>
          <ChoiceFields
            value={child}
            count={4}
            promptLabel={
              part === 6
                ? "Nội dung câu hỏi · có thể để trống"
                : "Nội dung câu hỏi *"
            }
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
        <div className="flex flex-wrap gap-2">
          <Button
            variant="ghost"
            size="sm"
            disabled={value.children.length >= max}
            onClick={() =>
              onChange({ children: [...value.children, emptyChoice()] })
            }
          >
            Thêm câu
          </Button>
          <Button
            variant="ghost"
            size="sm"
            disabled={value.children.length <= min}
            onClick={() => onChange({ children: value.children.slice(0, -1) })}
          >
            Bỏ câu cuối
          </Button>
        </div>
      )}
    </div>
  );
}
