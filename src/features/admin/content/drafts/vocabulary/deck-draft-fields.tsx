"use client";

import { Input } from "@/components/ui/forms/input";
import { Textarea } from "@/components/ui/forms/textarea";
import type { DeckDraft } from "../../model/drafts/draft-forms.model";
import {
  ADMIN_SELECT_CLASS,
  CEFR_OPTIONS,
  DraftField,
} from "../editor/draft-field";

/** Bộ thẻ chỉ có các cấp độ A1–C1 (không có C2). */
const DECK_LEVELS = CEFR_OPTIONS.filter(([code]) => code !== "C2");

export function DeckDraftFields({
  value,
  onChange,
}: {
  value: DeckDraft;
  onChange: (patch: Partial<DeckDraft>) => void;
}) {
  return (
    <div className="space-y-3.5">
      <DraftField label="Tiêu đề bộ thẻ Flashcard *">
        <Input
          type="text"
          required
          placeholder="ví dụ: 600 Từ Vựng TOEIC Căn Bản"
          value={value.title}
          onChange={(e) => onChange({ title: e.target.value })}
        />
      </DraftField>

      <DraftField label="Mô tả bộ thẻ">
        <Textarea
          placeholder="Mô tả nội dung, mục tiêu của bộ thẻ từ vựng..."
          value={value.description}
          onChange={(e) => onChange({ description: e.target.value })}
        />
      </DraftField>

      <DraftField label="Cấp độ bộ thẻ">
        <select
          className={ADMIN_SELECT_CLASS}
          value={value.level}
          onChange={(e) => onChange({ level: e.target.value })}
        >
          {DECK_LEVELS.map(([code, label]) => (
            <option key={code} value={code}>
              {label}
            </option>
          ))}
        </select>
      </DraftField>
    </div>
  );
}
