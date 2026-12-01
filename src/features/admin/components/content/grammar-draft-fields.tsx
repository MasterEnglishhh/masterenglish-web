"use client";

import { useId } from "react";

export interface GrammarTopicDraft {
  slug: string;
  name: string;
  description: string;
  difficulty: "BASIC" | "INTERMEDIATE" | "ADVANCED";
  sortOrder: number;
}

export interface GrammarLessonDraft {
  topicId: string;
  slug: string;
  title: string;
  estimatedMinutes: number;
  sortOrder: number;
  heading: string;
  paragraph: string;
  exampleEn: string;
  exampleVi: string;
  note: string;
}

export const emptyGrammarTopic: GrammarTopicDraft = {
  slug: "",
  name: "",
  description: "",
  difficulty: "BASIC",
  sortOrder: 1,
};

export const emptyGrammarLesson: GrammarLessonDraft = {
  topicId: "",
  slug: "",
  title: "",
  estimatedMinutes: 10,
  sortOrder: 1,
  heading: "",
  paragraph: "",
  exampleEn: "",
  exampleVi: "",
  note: "",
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
      <div>
        <label htmlFor={`${id}-topic`} className="field-label">
          Mã chủ điểm (Topic UUID) *
        </label>
        <input
          id={`${id}-topic`}
          className="field-input"
          value={value.topicId}
          onChange={(e) => onChange({ topicId: e.target.value })}
          placeholder="e5000000-0050-4000-8000-000000000001"
          required
        />
      </div>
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
      <div>
        <label htmlFor={`${id}-heading`} className="field-label">
          Tiêu đề mục chính
        </label>
        <input
          id={`${id}-heading`}
          className="field-input"
          value={value.heading}
          onChange={(e) => onChange({ heading: e.target.value })}
          placeholder="1. Quy tắc sử dụng"
        />
      </div>
      <div>
        <label htmlFor={`${id}-para`} className="field-label">
          Nội dung giảng giải *
        </label>
        <textarea
          id={`${id}-para`}
          className="admin-textarea"
          value={value.paragraph}
          onChange={(e) => onChange({ paragraph: e.target.value })}
          placeholder="Giải thích ngắn gọn quy tắc..."
          required
        />
      </div>
      <div className="admin-form-grid">
        <div>
          <label htmlFor={`${id}-exen`} className="field-label">
            Ví dụ tiếng Anh
          </label>
          <input
            id={`${id}-exen`}
            className="field-input"
            value={value.exampleEn}
            onChange={(e) => onChange({ exampleEn: e.target.value })}
            placeholder="The meeting starts at 9 A.M."
          />
        </div>
        <div>
          <label htmlFor={`${id}-exvi`} className="field-label">
            Dịch nghĩa ví dụ
          </label>
          <input
            id={`${id}-exvi`}
            className="field-input"
            value={value.exampleVi}
            onChange={(e) => onChange({ exampleVi: e.target.value })}
            placeholder="Cuộc họp bắt đầu lúc 9 giờ sáng."
          />
        </div>
      </div>
      <div>
        <label htmlFor={`${id}-note`} className="field-label">
          Ghi chú mở rộng
        </label>
        <input
          id={`${id}-note`}
          className="field-input"
          value={value.note}
          onChange={(e) => onChange({ note: e.target.value })}
          placeholder="Lưu ý ngoại lệ cần nhớ..."
        />
      </div>
    </>
  );
}
