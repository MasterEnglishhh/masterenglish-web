import type { ReactNode } from "react";

/** Nhãn tiếng Việt cho các trường của snapshot; trường lạ hiện nguyên tên để không giấu dữ liệu. */
const LABELS: Record<string, string> = {
  lemma: "Từ",
  language_code: "Ngôn ngữ",
  ipa: "Phiên âm",
  senses: "Nghĩa",
  sense_no: "Thứ tự nghĩa",
  part_of_speech: "Từ loại",
  cefr_level: "Trình độ CEFR",
  meaning_vi: "Nghĩa tiếng Việt",
  definition_en: "Định nghĩa tiếng Anh",
  examples: "Ví dụ",
  example_en: "Ví dụ tiếng Anh",
  example_vi: "Ví dụ tiếng Việt",
  title: "Tiêu đề",
  name: "Tên",
  slug: "Đường dẫn",
  description: "Mô tả",
  level: "Trình độ",
  members: "Thẻ trong bộ",
  word_id: "Mã từ",
  word_sense_id: "Mã nghĩa từ",
  pinned_word_revision_id: "Mã phiên bản từ",
  difficulty: "Độ khó",
  sort_order: "Thứ tự sắp xếp",
  topic_id: "Mã chủ điểm",
  topic_ids: "Mã chủ điểm",
  estimated_minutes: "Số phút dự kiến",
  body: "Nội dung",
  blocks: "Các khối",
  segments: "Lời thoại",
  speaker: "Người nói",
  type: "Kiểu",
  text: "Văn bản",
  category: "Phân hệ",
  part_number: "Part",
  group_type: "Kiểu nhóm",
  question_type_code: "Kiểu câu hỏi",
  practice_mode: "Chế độ luyện",
  prompt: "Câu hỏi",
  options: "Phương án",
  explanation: "Giải thích",
  materials: "Học liệu kèm theo",
  material_key: "Khóa học liệu",
  material_type: "Loại học liệu",
  visibility: "Thời điểm hiển thị",
  document_kind: "Dạng văn bản",
  items: "Câu trong bộ đề",
  question_id: "Mã câu hỏi",
  selection_mode: "Cách chọn câu",
  selection_config: "Cấu hình chọn câu",
  time_limit_seconds: "Thời gian làm (giây)",
};

type Json = Record<string, unknown>;
const isObject = (value: unknown): value is Json =>
  typeof value === "object" && value !== null && !Array.isArray(value);
const isEmpty = (value: unknown): boolean =>
  value === null ||
  value === undefined ||
  value === "" ||
  (Array.isArray(value) && value.length === 0) ||
  (isObject(value) && Object.keys(value).length === 0);

function render(value: unknown, correctId?: unknown): ReactNode {
  if (typeof value === "boolean") return value ? "Có" : "Không";
  if (!isObject(value) && !Array.isArray(value)) return String(value);
  if (Array.isArray(value))
    return (
      <ol>
        {value.map((entry, index) => (
          <li key={index}>
            {correctId !== undefined &&
              isObject(entry) &&
              entry.id === correctId && (
                <strong className="admin-preview-correct">Đáp án đúng</strong>
              )}
            {render(entry)}
          </li>
        ))}
      </ol>
    );
  const key = isObject(value.answer_key)
    ? value.answer_key.correctOptionId
    : undefined;
  const marked = key !== undefined && Array.isArray(value.options);
  return (
    <dl>
      {Object.entries(value)
        .filter(
          ([name, entry]) =>
            name !== "id" &&
            name !== "position" &&
            !(name === "answer_key" && marked) &&
            !isEmpty(entry)
        )
        .map(([name, entry]) => (
          <div key={name}>
            <dt>{LABELS[name] ?? name}</dt>
            <dd>
              {name === "inlines" && Array.isArray(entry)
                ? entry
                    .map((part) => (isObject(part) ? String(part.text ?? "") : ""))
                    .join("")
                : render(entry, name === "options" ? key : undefined)}
            </dd>
          </div>
        ))}
    </dl>
  );
}

/**
 * Bản đọc của nội dung đang thẩm định.
 * shortcut: từ trong bộ thẻ và câu trong bộ đề chỉ hiện mã, cần API trả kèm tên khi người duyệt phải đọc ngay tại đây.
 */
export function ContentDataPreview({ data }: { data: Json }) {
  return (
    <section className="admin-content-preview" aria-label="Nội dung chi tiết">
      <strong>NỘI DUNG CHI TIẾT</strong>
      {isEmpty(data) ? <p>Phiên bản này chưa có dữ liệu.</p> : render(data)}
    </section>
  );
}
