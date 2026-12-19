"use client";

import { useId } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/forms/input";
import { Textarea } from "@/components/ui/forms/textarea";
import { moveItem } from "../model/content-payloads.model";
import {
  emptyBlock,
  type GrammarLessonDraft,
  type GrammarTopicDraft,
  type LessonBlock,
} from "../model/drafts/draft-forms.model";
import { TopicSelect } from "../pickers/topic-select";
import {
  ADMIN_FIELDSET_CLASS,
  ADMIN_SELECT_CLASS,
  DraftField,
  DraftRow,
} from "./editor/draft-field";

export type {
  GrammarLessonDraft,
  GrammarTopicDraft,
} from "../model/drafts/draft-forms.model";
export {
  emptyGrammarLesson,
  emptyGrammarTopic,
} from "../model/drafts/draft-forms.model";

const BLOCK_LABELS: Record<LessonBlock["kind"], string> = {
  heading: "Tiêu đề mục",
  paragraph: "Đoạn giảng giải",
  example: "Ví dụ",
  note: "Ghi chú",
};

export function GrammarTopicDraftFields({
  value,
  onChange,
}: {
  value: GrammarTopicDraft;
  onChange: (patch: Partial<GrammarTopicDraft>) => void;
}) {
  const id = useId();
  return (
    <div className="space-y-3.5">
      <div>
        <label
          htmlFor={`${id}-name`}
          className="text-ink mb-1.5 block text-sm font-extrabold"
        >
          Tên chủ điểm ngữ pháp *
        </label>
        <Input
          id={`${id}-name`}
          value={value.name}
          onChange={(e) => onChange({ name: e.target.value })}
          placeholder="Ví dụ: Thì hiện tại đơn"
          required
        />
      </div>
      <DraftRow>
        <div>
          <label
            htmlFor={`${id}-slug`}
            className="text-ink mb-1.5 block text-sm font-extrabold"
          >
            Slug (đường dẫn) *
          </label>
          <Input
            id={`${id}-slug`}
            value={value.slug}
            onChange={(e) => onChange({ slug: e.target.value })}
            placeholder="present-simple"
            required
          />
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
                difficulty: e.target.value as GrammarTopicDraft["difficulty"],
              })
            }
          >
            <option value="BASIC">Cơ bản</option>
            <option value="INTERMEDIATE">Trung cấp</option>
            <option value="ADVANCED">Nâng cao</option>
          </select>
        </div>
      </DraftRow>
      <div>
        <label
          htmlFor={`${id}-order`}
          className="text-ink mb-1.5 block text-sm font-extrabold"
        >
          Thứ tự hiển thị
        </label>
        <Input
          id={`${id}-order`}
          type="number"
          min={0}
          value={value.sortOrder}
          onChange={(e) => onChange({ sortOrder: Number(e.target.value) || 0 })}
        />
      </div>
      <div>
        <label
          htmlFor={`${id}-desc`}
          className="text-ink mb-1.5 block text-sm font-extrabold"
        >
          Mô tả chủ điểm
        </label>
        <Textarea
          id={`${id}-desc`}
          value={value.description}
          onChange={(e) => onChange({ description: e.target.value })}
          placeholder="Mô tả ngắn nội dung ngữ pháp sẽ học..."
        />
      </div>
    </div>
  );
}

function BlockFields({
  block,
  onChange,
}: {
  block: LessonBlock;
  onChange: (block: LessonBlock) => void;
}) {
  if (block.kind === "example") {
    return (
      <DraftRow>
        <DraftField label="Ví dụ tiếng Anh">
          <Input
            value={block.en}
            onChange={(e) => onChange({ ...block, en: e.target.value })}
          />
        </DraftField>
        <DraftField label="Dịch nghĩa ví dụ">
          <Input
            value={block.vi}
            onChange={(e) => onChange({ ...block, vi: e.target.value })}
          />
        </DraftField>
      </DraftRow>
    );
  }
  return (
    <DraftField label={BLOCK_LABELS[block.kind]}>
      {block.kind === "heading" ? (
        <Input
          value={block.text}
          onChange={(e) => onChange({ ...block, text: e.target.value })}
        />
      ) : (
        <Textarea
          value={block.text}
          onChange={(e) => onChange({ ...block, text: e.target.value })}
        />
      )}
    </DraftField>
  );
}

/** Các khối nội dung theo thứ tự; khối để trống bị bỏ khi lưu. */
function LessonBlocks({
  blocks,
  onChange,
}: {
  blocks: LessonBlock[];
  onChange: (blocks: LessonBlock[]) => void;
}) {
  return (
    <section aria-label="Nội dung bài học" className="space-y-3">
      {blocks.map((block, index) => (
        <fieldset key={index} className={ADMIN_FIELDSET_CLASS}>
          <legend className="text-ink px-1 text-sm font-extrabold">
            Khối {index + 1} · {BLOCK_LABELS[block.kind]}
          </legend>
          <BlockFields
            block={block}
            onChange={(next) =>
              onChange(blocks.map((old, i) => (i === index ? next : old)))
            }
          />
          <div className="flex flex-wrap gap-2 pt-1">
            <Button
              variant="ghost"
              size="sm"
              aria-label={`Đưa khối ${index + 1} lên`}
              disabled={index === 0}
              onClick={() => onChange(moveItem(blocks, index, -1))}
            >
              ↑
            </Button>
            <Button
              variant="ghost"
              size="sm"
              aria-label={`Đưa khối ${index + 1} xuống`}
              disabled={index === blocks.length - 1}
              onClick={() => onChange(moveItem(blocks, index, 1))}
            >
              ↓
            </Button>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => onChange(blocks.filter((_, i) => i !== index))}
            >
              Bỏ khối {index + 1}
            </Button>
          </div>
        </fieldset>
      ))}
      <div className="flex flex-wrap gap-2">
        {(Object.keys(BLOCK_LABELS) as LessonBlock["kind"][]).map((kind) => (
          <Button
            key={kind}
            variant="ghost"
            size="sm"
            onClick={() => onChange([...blocks, emptyBlock(kind)])}
          >
            Thêm {BLOCK_LABELS[kind].toLowerCase()}
          </Button>
        ))}
      </div>
    </section>
  );
}

export function GrammarLessonDraftFields({
  value,
  onChange,
}: {
  value: GrammarLessonDraft;
  onChange: (patch: Partial<GrammarLessonDraft>) => void;
}) {
  const id = useId();
  return (
    <div className="space-y-3.5">
      <TopicSelect
        label="Chủ điểm ngữ pháp *"
        value={value.topicId}
        required
        onChange={(topicId) => onChange({ topicId })}
      />
      <DraftRow>
        <div>
          <label
            htmlFor={`${id}-title`}
            className="text-ink mb-1.5 block text-sm font-extrabold"
          >
            Tiêu đề bài học *
          </label>
          <Input
            id={`${id}-title`}
            value={value.title}
            onChange={(e) => onChange({ title: e.target.value })}
            placeholder="Cách dùng at / on / in"
            required
          />
        </div>
        <div>
          <label
            htmlFor={`${id}-slug`}
            className="text-ink mb-1.5 block text-sm font-extrabold"
          >
            Slug bài học *
          </label>
          <Input
            id={`${id}-slug`}
            value={value.slug}
            onChange={(e) => onChange({ slug: e.target.value })}
            placeholder="at-on-in-basics"
            required
          />
        </div>
      </DraftRow>
      <DraftRow>
        <div>
          <label
            htmlFor={`${id}-min`}
            className="text-ink mb-1.5 block text-sm font-extrabold"
          >
            Thời lượng dự kiến (phút)
          </label>
          <Input
            id={`${id}-min`}
            type="number"
            min={1}
            max={120}
            value={value.estimatedMinutes}
            onChange={(e) =>
              onChange({ estimatedMinutes: Number(e.target.value) || 5 })
            }
          />
        </div>
        <div>
          <label
            htmlFor={`${id}-order`}
            className="text-ink mb-1.5 block text-sm font-extrabold"
          >
            Thứ tự bài học
          </label>
          <Input
            id={`${id}-order`}
            type="number"
            min={0}
            value={value.sortOrder}
            onChange={(e) =>
              onChange({ sortOrder: Number(e.target.value) || 0 })
            }
          />
        </div>
      </DraftRow>
      <LessonBlocks
        blocks={value.blocks}
        onChange={(blocks) => onChange({ blocks })}
      />
    </div>
  );
}
