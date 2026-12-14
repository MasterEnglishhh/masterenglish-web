"use client";

import { useState, type ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { MediaPreview } from "../../../media/media-preview";
import { ImportItemCard, MaterialBlock } from "../../../shared/item-preview";
import type { ContentRef } from "../../api/content-lookup.api";
import { ADMIN_CODE_CLASS } from "../../drafts/editor/draft-field";
import { useContentRefs } from "../../hooks/use-content-refs";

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
  word_id: "Từ",
  word_sense_id: "Nghĩa từ",
  pinned_word_revision_id: "Mã phiên bản từ",
  difficulty: "Độ khó",
  sort_order: "Thứ tự sắp xếp",
  topic_id: "Chủ điểm",
  topic_ids: "Chủ điểm",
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
  question_id: "Câu hỏi trong bộ",
  group_id: "Nhóm câu hỏi",
  group: "Thuộc nhóm",
  media_asset_id: "Tệp học liệu",
  media_id: "Tệp học liệu",
  selection_mode: "Cách chọn câu",
  selection_config: "Cấu hình chọn câu",
  time_limit_seconds: "Thời gian làm tính theo giây",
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

const REF_KEYS = new Set([
  "word_id",
  "word_sense_id",
  "question_id",
  "group_id",
  "topic_id",
  "topic_ids",
]);
const MEDIA_KEYS = new Set(["media_asset_id", "media_id"]);

/** Gom mọi id nằm ở trường tham chiếu, ở mọi độ sâu. */
export function collectRefIds(value: unknown, out: string[] = []): string[] {
  if (Array.isArray(value)) value.forEach((entry) => collectRefIds(entry, out));
  else if (isObject(value)) {
    for (const [name, entry] of Object.entries(value)) {
      if (REF_KEYS.has(name))
        [entry].flat().forEach((id) => typeof id === "string" && out.push(id));
      else collectRefIds(entry, out);
    }
  }
  return out;
}

const STATUS: Record<string, string> = {
  DRAFT: "bản nháp",
  IN_REVIEW: "chờ duyệt",
  APPROVED: "đã duyệt",
  REJECTED: "bị từ chối",
  PUBLISHED: "đã xuất bản",
  ARCHIVED: "đã lưu trữ",
};

const ENUM_VALUE_LABELS: Record<string, Record<string, string>> = {
  category: { TOEIC: "TOEIC", GRAMMAR: "Ngữ pháp", VOCABULARY: "Từ vựng" },
  difficulty: {
    EASY: "Dễ",
    MEDIUM: "Vừa",
    HARD: "Khó",
    BASIC: "Cơ bản",
    INTERMEDIATE: "Trung cấp",
    ADVANCED: "Nâng cao",
  },
  level: { BASIC: "Cơ bản", INTERMEDIATE: "Trung cấp", ADVANCED: "Nâng cao" },
  selection_mode: { FIXED: "Cố định", DYNAMIC: "Động" },
  visibility: {
    BEFORE_SUBMIT: "Hiển thị khi làm bài",
    AFTER_SUBMIT: "Chỉ hiển thị sau khi nộp bài",
  },
  document_kind: {
    NOTICE: "Thông báo",
    EMAIL: "Thư điện tử",
    MEMO: "Bản ghi nhớ",
    LETTER: "Thư tay",
    ARTICLE: "Bài báo",
    ADVERTISEMENT: "Quảng cáo",
    TEXT_MESSAGE: "Tin nhắn",
    CHAT_THREAD: "Chuỗi trò chuyện",
    INVOICE: "Hóa đơn",
    SCHEDULE: "Lịch trình",
    WEB_PAGE: "Trang web",
    OTHER: "Khác",
  },
  part_of_speech: {
    NOUN: "Danh từ",
    VERB: "Động từ",
    ADJECTIVE: "Tính từ",
    ADVERB: "Trạng từ",
    PREPOSITION: "Giới từ",
    CONJUNCTION: "Liên từ",
    PRONOUN: "Đại từ",
    INTERJECTION: "Thán từ",
  },
  practice_mode: {
    PRACTICE: "Luyện tập",
    EXAM: "Thi thử",
    MCQ: "Trắc nghiệm",
    FILL_BLANK: "Điền từ",
    LISTENING_MCQ: "Nghe chọn đáp án",
  },
  question_type_code: {
    MCQ: "Trắc nghiệm",
    FILL_BLANK: "Điền từ",
    LISTENING_MCQ: "Nghe chọn đáp án",
    EN_TO_VI: "Anh – Việt",
    VI_TO_EN: "Việt – Anh",
  },
  group_type: {
    LISTENING_CONVERSATION: "Hội thoại nghe",
    LISTENING_TALK: "Bài nói nghe",
    READING_PASSAGE: "Đoạn đọc hiểu",
    SINGLE_PASSAGE: "Đọc hiểu đơn",
    DOUBLE_PASSAGE: "Đọc hiểu kép",
    TRIPLE_PASSAGE: "Đọc hiểu ba đoạn",
  },
  material_type: {
    AUDIO: "Âm thanh",
    IMAGE: "Hình ảnh",
    RICH_TEXT: "Văn bản",
    PASSAGE: "Đoạn văn",
    TRANSCRIPT: "Bản chép lời",
  },
};

function RefLabel({ id, refs }: { id: string; refs: Map<string, ContentRef> }) {
  const ref = refs.get(id);
  if (!ref) return <code className={ADMIN_CODE_CLASS}>{id}</code>;
  return (
    <span>
      {ref.title}
      {ref.status && ref.status !== "PUBLISHED"
        ? ` · ${STATUS[ref.status] ?? ref.status}`
        : ""}{" "}
      <code className={ADMIN_CODE_CLASS}>{id.slice(0, 8)}</code>
    </span>
  );
}

function field(
  name: string,
  entry: unknown,
  owner: Json,
  refs: Map<string, ContentRef>,
  key: unknown
) {
  if (REF_KEYS.has(name)) {
    return [entry]
      .flat()
      .map((id) => <RefLabel key={String(id)} id={String(id)} refs={refs} />);
  }
  if (MEDIA_KEYS.has(name) && typeof entry === "string") {
    const body = isObject(owner.body) ? owner.body : {};
    return (
      <MediaPreview
        id={entry}
        mediaType={String(owner.material_type ?? owner.media_type ?? "")}
        alt={typeof body.alt_text === "string" ? body.alt_text : undefined}
      />
    );
  }
  if (name === "inlines" && Array.isArray(entry)) {
    return entry
      .map((part) =>
        isObject(part)
          ? part.type === "blank"
            ? `[${String(part.blank_key)}]`
            : String(part.text ?? "")
          : ""
      )
      .join("");
  }
  if (typeof entry === "string" && ENUM_VALUE_LABELS[name]?.[entry]) {
    return ENUM_VALUE_LABELS[name][entry];
  }
  return render(entry, refs, name === "options" ? key : undefined);
}

function render(
  value: unknown,
  refs: Map<string, ContentRef>,
  correctId?: unknown,
  hideMaterials = false
): ReactNode {
  if (typeof value === "boolean") return value ? "Có" : "Không";
  if (!isObject(value) && !Array.isArray(value)) return String(value);
  if (Array.isArray(value)) {
    return (
      <ol className="m-0 list-decimal space-y-2 pl-5">
        {value.map((entry, index) => (
          <li key={index} className="space-y-1">
            {correctId !== undefined &&
              isObject(entry) &&
              entry.id === correctId && (
                <strong
                  data-correct="true"
                  className="rounded-pill border-mint bg-mint/70 text-success-ink mb-1 inline-block border px-2 py-0.5 text-[11px] font-extrabold"
                >
                  Đáp án đúng
                </strong>
              )}
            {render(entry, refs)}
          </li>
        ))}
      </ol>
    );
  }
  const key = isObject(value.answer_key)
    ? value.answer_key.correctOptionId
    : undefined;
  const marked = key !== undefined && Array.isArray(value.options);
  return (
    <dl className="m-0 space-y-2">
      {Object.entries(value)
        .filter(
          ([name, entry]) =>
            name !== "id" &&
            name !== "position" &&
            !(hideMaterials && name === "materials") &&
            !(name === "answer_key" && marked) &&
            !isEmpty(entry)
        )
        .map(([name, entry]) => (
          <div
            key={name}
            className="grid gap-1 sm:grid-cols-[160px_minmax(0,1fr)]"
          >
            <dt className="text-text-muted text-xs font-extrabold">
              {LABELS[name] ?? name}
            </dt>
            <dd className="text-ink m-0 min-w-0 text-sm break-words">
              {field(name, entry, value, refs, key)}
            </dd>
          </div>
        ))}
    </dl>
  );
}

/** Bản đọc của nội dung đang thẩm định: mục liên kết hiện tên, ảnh và audio xem được tại chỗ. */
export function ContentDataPreview({ data }: { data: Json }) {
  const refs = useContentRefs(collectRefIds(data));
  const [studentPreview, setStudentPreview] = useState(false);
  const isQuestionGroup =
    typeof data.part_number === "number" && Array.isArray(data.materials);
  const groupMaterials = isQuestionGroup
    ? (data.materials as unknown[]).filter(isObject)
    : [];
  return (
    <section
      className="rounded-card-md space-y-3 border border-[var(--glass-line)] bg-white/80 p-4 text-sm"
      aria-label="Nội dung chi tiết"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <strong className="text-indigo-deep text-xs font-extrabold tracking-wide uppercase">
          NỘI DUNG CHI TIẾT
        </strong>
        {isQuestionGroup && (
          <Button
            variant="ghost"
            size="sm"
            onClick={() => setStudentPreview((open) => !open)}
          >
            {studentPreview ? "Xem chi tiết bảng" : "Xem trước như học viên"}
          </Button>
        )}
      </div>
      {isEmpty(data) ? (
        <p className="text-text-muted m-0">Phiên bản này chưa có dữ liệu.</p>
      ) : isQuestionGroup && studentPreview ? (
        <ImportItemCard data={data} />
      ) : (
        <div className="space-y-3">
          {groupMaterials.length > 0 && (
            <div className="space-y-2.5">
              <strong className="text-ink block text-sm font-extrabold">
                Học liệu chung
              </strong>
              {groupMaterials.map((mat, idx) => (
                <MaterialBlock
                  key={String(mat.material_key ?? idx)}
                  material={mat}
                />
              ))}
            </div>
          )}
          {render(data, refs, undefined, groupMaterials.length > 0)}
        </div>
      )}
    </section>
  );
}
