"use client";

import { useId } from "react";
import { moveItem } from "../../lib/content-payloads";
import {
  emptyBlock,
  type GrammarLessonDraft,
  type GrammarTopicDraft,
  type LessonBlock,
} from "../../lib/draft-forms";
import { DraftField } from "./draft-field";
import { TopicSelect } from "./topic-select";

export type { GrammarLessonDraft, GrammarTopicDraft } from "../../lib/draft-forms";
export { emptyGrammarLesson, emptyGrammarTopic } from "../../lib/draft-forms";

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
    <>
      <div>
        <label htmlFor={`${id}-name`} className="field-label">
          Tên chủ điểm ngữ pháp *
        </label>
        <input
          id={`${id}-name`}
          className="field-input"
          value={value.name}
          onChange={(e) => onChange({ name: e.target.value })}
          placeholder="Ví dụ: Thì hiện tại đơn"
          required
        />
      </div>
      <div className="admin-form-grid">
        <div>
          <label htmlFor={`${id}-slug`} className="field-label">
            Slug (đường dẫn) *
          </label>
          <input
            id={`${id}-slug`}
            className="field-input"
            value={value.slug}
            onChange={(e) => onChange({ slug: e.target.value })}
            placeholder="present-simple"
            required
          />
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
                difficulty: e.target.value as GrammarTopicDraft["difficulty"],
              })
            }
          >
            <option value="BASIC">Cơ bản (BASIC)</option>
            <option value="INTERMEDIATE">Trung cấp (INTERMEDIATE)</option>
            <option value="ADVANCED">Nâng cao (ADVANCED)</option>
          </select>
        </div>
      </div>
      <div>
        <label htmlFor={`${id}-order`} className="field-label">
          Thứ tự hiển thị
        </label>
        <input
          id={`${id}-order`}
          type="number"
          min={0}
          className="field-input"
          value={value.sortOrder}
          onChange={(e) => onChange({ sortOrder: Number(e.target.value) || 0 })}
        />
      </div>
      <div>
        <label htmlFor={`${id}-desc`} className="field-label">
          Mô tả chủ điểm
        </label>
        <textarea
          id={`${id}-desc`}
          className="admin-textarea"
          value={value.description}
          onChange={(e) => onChange({ description: e.target.value })}
          placeholder="Mô tả ngắn nội dung ngữ pháp sẽ học..."
        />
      </div>
    </>
  );
}

function BlockFields({
  block,
  onChange,
}: {
  block: LessonBlock;
  onChange: (block: LessonBlock) => void;
}) {
  if (block.kind === "example")
    return (
      <div className="admin-form-grid">
        <DraftField label="Ví dụ tiếng Anh">
          <input
            className="field-input"
            value={block.en}
            onChange={(e) => onChange({ ...block, en: e.target.value })}
          />
        </DraftField>
        <DraftField label="Dịch nghĩa ví dụ">
          <input
            className="field-input"
            value={block.vi}
            onChange={(e) => onChange({ ...block, vi: e.target.value })}
          />
        </DraftField>
      </div>
    );
  return (
    <DraftField label={BLOCK_LABELS[block.kind]}>
      {block.kind === "heading" ? (
        <input
          className="field-input"
          value={block.text}
          onChange={(e) => onChange({ ...block, text: e.target.value })}
        />
      ) : (
        <textarea
          className="admin-textarea"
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
    <section aria-label="Nội dung bài học">
      {blocks.map((block, index) => (
        <fieldset key={index} className="admin-preview-meta">
          <legend className="field-label">
            Khối {index + 1} · {BLOCK_LABELS[block.kind]}
          </legend>
          <BlockFields
            block={block}
            onChange={(next) => onChange(blocks.map((old, i) => (i === index ? next : old)))}
          />
          <div className="admin-tabs">
            <button
              type="button"
              className="btn-ghost btn-sm"
              aria-label={`Đưa khối ${index + 1} lên`}
              disabled={index === 0}
              onClick={() => onChange(moveItem(blocks, index, -1))}
            >
              ↑
            </button>
            <button
              type="button"
              className="btn-ghost btn-sm"
              aria-label={`Đưa khối ${index + 1} xuống`}
              disabled={index === blocks.length - 1}
              onClick={() => onChange(moveItem(blocks, index, 1))}
            >
              ↓
            </button>
            <button
              type="button"
              className="btn-ghost btn-sm"
              onClick={() => onChange(blocks.filter((_, i) => i !== index))}
            >
              Bỏ khối {index + 1}
            </button>
          </div>
        </fieldset>
      ))}
      <div className="admin-tabs">
        {(Object.keys(BLOCK_LABELS) as LessonBlock["kind"][]).map((kind) => (
          <button
            key={kind}
            type="button"
            className="btn-ghost btn-sm"
            onClick={() => onChange([...blocks, emptyBlock(kind)])}
          >
            Thêm {BLOCK_LABELS[kind].toLowerCase()}
          </button>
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
    <>
      <TopicSelect
        label="Chủ điểm ngữ pháp *"
        value={value.topicId}
        required
        onChange={(topicId) => onChange({ topicId })}
      />
      <div className="admin-form-grid">
        <div>
          <label htmlFor={`${id}-title`} className="field-label">
            Tiêu đề bài học *
          </label>
          <input
            id={`${id}-title`}
            className="field-input"
            value={value.title}
            onChange={(e) => onChange({ title: e.target.value })}
            placeholder="Cách dùng at / on / in"
            required
          />
        </div>
        <div>
          <label htmlFor={`${id}-slug`} className="field-label">
            Slug bài học *
          </label>
          <input
            id={`${id}-slug`}
            className="field-input"
            value={value.slug}
            onChange={(e) => onChange({ slug: e.target.value })}
            placeholder="at-on-in-basics"
            required
          />
        </div>
      </div>
      <div className="admin-form-grid">
        <div>
          <label htmlFor={`${id}-min`} className="field-label">
            Thời lượng dự kiến (phút)
          </label>
          <input
            id={`${id}-min`}
            type="number"
            min={1}
            max={120}
            className="field-input"
            value={value.estimatedMinutes}
            onChange={(e) =>
              onChange({ estimatedMinutes: Number(e.target.value) || 5 })
            }
          />
        </div>
        <div>
          <label htmlFor={`${id}-order`} className="field-label">
            Thứ tự bài học
          </label>
          <input
            id={`${id}-order`}
            type="number"
            min={0}
            className="field-input"
            value={value.sortOrder}
            onChange={(e) => onChange({ sortOrder: Number(e.target.value) || 0 })}
          />
        </div>
      </div>
      <LessonBlocks blocks={value.blocks} onChange={(blocks) => onChange({ blocks })} />
    </>
  );
}
