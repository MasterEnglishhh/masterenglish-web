"use client";

import { useId } from "react";
import { Input } from "@/components/ui/forms/input";
import { Textarea } from "@/components/ui/forms/textarea";
import {
  emptyPracticeSet,
  type PracticeSetDraft,
} from "../../model/drafts/draft-forms.model";
import { SetItemPicker } from "../../pickers/set-item-picker";
import { ADMIN_SELECT_CLASS, DraftRow } from "../editor/draft-field";

export type { PracticeSetDraft };
export { emptyPracticeSet };

export function PracticeSetDraftFields({
  value,
  onChange,
}: {
  value: PracticeSetDraft;
  onChange: (patch: Partial<PracticeSetDraft>) => void;
}) {
  const id = useId();
  return (
    <div className="space-y-3.5">
      <div>
        <label
          htmlFor={`${id}-title`}
          className="text-ink mb-1.5 block text-sm font-extrabold"
        >
          Tiêu đề bộ đề *
        </label>
        <Input
          id={`${id}-title`}
          value={value.title}
          onChange={(e) => onChange({ title: e.target.value })}
          placeholder="Ví dụ: Bộ đề TOEIC Part 5 cơ bản"
          required
        />
      </div>
      <DraftRow>
        <div>
          <label
            htmlFor={`${id}-cat`}
            className="text-ink mb-1.5 block text-sm font-extrabold"
          >
            Phân hệ
          </label>
          <select
            id={`${id}-cat`}
            className={ADMIN_SELECT_CLASS}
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
          <label
            htmlFor={`${id}-mode`}
            className="text-ink mb-1.5 block text-sm font-extrabold"
          >
            Chế độ chọn câu
          </label>
          <select
            id={`${id}-mode`}
            className={ADMIN_SELECT_CLASS}
            value={value.selectionMode}
            onChange={(e) =>
              onChange({
                selectionMode: e.target
                  .value as PracticeSetDraft["selectionMode"],
              })
            }
          >
            <option value="FIXED">Cố định</option>
            <option value="DYNAMIC">Động</option>
          </select>
        </div>
      </DraftRow>
      <DraftRow>
        <div>
          <label
            htmlFor={`${id}-part`}
            className="text-ink mb-1.5 block text-sm font-extrabold"
          >
            Part · để trống nếu nhiều Part
          </label>
          <Input
            id={`${id}-part`}
            type="number"
            min={1}
            max={7}
            value={value.partNumber}
            onChange={(e) => onChange({ partNumber: e.target.value })}
          />
        </div>
        <div>
          <label
            htmlFor={`${id}-time`}
            className="text-ink mb-1.5 block text-sm font-extrabold"
          >
            Giới hạn thời gian (phút, để trống = không giới hạn)
          </label>
          <Input
            id={`${id}-time`}
            type="number"
            min={1}
            value={value.timeLimitMinutes}
            onChange={(e) => onChange({ timeLimitMinutes: e.target.value })}
          />
        </div>
      </DraftRow>
      {value.selectionMode === "DYNAMIC" ? (
        <div>
          <label
            htmlFor={`${id}-count`}
            className="text-ink mb-1.5 block text-sm font-extrabold"
          >
            Số câu chọn động
          </label>
          <Input
            id={`${id}-count`}
            type="number"
            min={1}
            max={100}
            value={value.questionCount}
            onChange={(e) =>
              onChange({ questionCount: Number(e.target.value) || 10 })
            }
          />
        </div>
      ) : (
        <SetItemPicker
          items={value.items}
          onChange={(items) => onChange({ items })}
        />
      )}
      <div>
        <label
          htmlFor={`${id}-desc`}
          className="text-ink mb-1.5 block text-sm font-extrabold"
        >
          Mô tả bộ đề
        </label>
        <Textarea
          id={`${id}-desc`}
          value={value.description}
          onChange={(e) => onChange({ description: e.target.value })}
        />
      </div>
    </div>
  );
}
