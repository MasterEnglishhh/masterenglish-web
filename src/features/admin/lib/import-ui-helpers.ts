import type {
  ImportJobRowView,
  ImportJobView,
  ImportReviewItem,
} from "./admin-import-client";
import type { ContentItem, ContentModule } from "../types/content-ops";

export type ImportTrack =
  | "GRAMMAR"
  | "TOEIC_P5"
  | "TOEIC_P7"
  | "TOEIC_ALL"
  | "VOCABULARY";

export interface TrackConfig {
  label: string;
  module: "VOCABULARY" | "QUESTION_BANK";
  accept: string;
  supportsForm: boolean;
  rules: string[];
  templates: { href: string; label: string }[];
}

export const IMPORT_TRACKS: Record<ImportTrack, TrackConfig> = {
  GRAMMAR: {
    label: "Câu hỏi Ngữ pháp",
    module: "QUESTION_BANK",
    accept: ".json,application/json,.xlsx",
    supportsForm: true,
    rules: [
      "Mỗi câu cần đề bài (prompt), 2–6 phương án A–D, 1 đáp án đúng và giải thích.",
      "Chọn Nguồn trích dẫn ở trên để tự động gắn cho tất cả câu chưa khai source_id.",
      "Để xuất bản câu Ngữ pháp, bản nháp cần gắn ít nhất 1 chủ điểm (chọn trực tiếp trong Form hoặc bổ sung ở màn sửa bản nháp).",
    ],
    templates: [
      {
        href: "/templates/cau-hoi-ngu-phap-mau.json",
        label: "Tải mẫu Ngữ pháp (JSON)",
      },
    ],
  },
  TOEIC_P5: {
    label: "TOEIC Part 5 (Điền từ)",
    module: "QUESTION_BANK",
    accept: ".json,application/json,.xlsx",
    supportsForm: true,
    rules: [
      "Câu hỏi độc lập TOEIC Part 5: có chỗ trống trong câu, 4 đáp án A–D, đáp án đúng và giải thích.",
      "Chọn Nguồn trích dẫn ở trên: mẫu JSON có thể tải lên chạy Dry-run ngay không cần sửa UUID.",
    ],
    templates: [
      { href: "/templates/toeic-part5-mau.json", label: "Tải mẫu Part 5 (JSON)" },
    ],
  },
  TOEIC_P7: {
    label: "TOEIC Part 7 (Đọc hiểu)",
    module: "QUESTION_BANK",
    accept: ".json,application/json,.xlsx",
    supportsForm: true,
    rules: [
      "Gồm 1–3 đoạn văn đọc hiểu (cách nhau bằng dòng --- nếu soạn trực tiếp), có thể kèm 1 ảnh/biểu đồ (nếu kèm ảnh cần mô tả ảnh).",
      "Mỗi nhóm Part 7 có từ 2 đến 5 câu hỏi con, mỗi câu đủ 4 đáp án A–D và giải thích.",
    ],
    templates: [
      { href: "/templates/toeic-part7-mau.json", label: "Tải mẫu Part 7 (JSON)" },
    ],
  },
  TOEIC_ALL: {
    label: "Bộ đề TOEIC / Part 1–4, 6",
    module: "QUESTION_BANK",
    accept: ".json,application/json,.xlsx",
    supportsForm: false,
    rules: [
      "Hỗ trợ JSON (có thể khai thêm object 'set' để tự tạo Bộ đề luyện) hoặc Excel (.xlsx) với 3 sheet SetInfo, Groups, Questions.",
      "Part 6 dạng {{blank:b1}}..{{blank:b4}} phải khớp chính xác với blank_key của đúng 4 câu con.",
      "Part 1–4 cần tải tệp Audio/Ảnh lên Thư viện Media trước rồi điền đúng tên tệp gốc.",
    ],
    templates: [
      { href: "/templates/de-toeic-mau.json", label: "Tải mẫu Bộ đề (JSON)" },
      { href: "/templates/de-toeic-mau.xlsx", label: "Tải mẫu Bộ đề (Excel)" },
    ],
  },
  VOCABULARY: {
    label: "Từ vựng (CSV UTF-8)",
    module: "VOCABULARY",
    accept: ".csv,text/csv",
    supportsForm: false,
    rules: [
      "Các cột bắt buộc trong CSV: lemma, part_of_speech, cefr_level, meaning_vi.",
      "Các cột tùy chọn: external_key, ipa, definition_en, example_en, example_vi, source_id.",
      "Nếu file CSV chưa có cột source_id, hệ thống sẽ áp nguồn bạn chọn ở trên.",
    ],
    templates: [],
  },
};

export function summarizeRevisionStatuses(
  rows: ImportJobRowView[],
): Record<string, number> {
  const counts: Record<string, number> = {};
  for (const row of rows) {
    for (const item of row.reviewItems ?? []) {
      counts[item.status] = (counts[item.status] ?? 0) + 1;
    }
  }
  return counts;
}

const VALID_TYPES = new Set<ContentItem["type"]>([
  "WORD",
  "DECK",
  "GRAMMAR_TOPIC",
  "GRAMMAR_LESSON",
  "QUESTION",
  "QUESTION_GROUP",
  "PRACTICE_SET",
]);

export function toImportModalItem(
  item: ImportReviewItem,
  row: ImportJobRowView,
  job: ImportJobView,
  authorName: string,
): ContentItem {
  const rawType =
    item.contentType ??
    (job.importType === "VOCABULARY_CSV" ? "WORD" : "QUESTION");
  const mappedType = VALID_TYPES.has(rawType as ContentItem["type"])
    ? (rawType as ContentItem["type"])
    : "QUESTION";
  const contentModule: ContentModule =
    job.importType === "VOCABULARY_CSV"
      ? "VOCABULARY"
      : String(item.data.category ?? "") === "GRAMMAR"
        ? "GRAMMAR"
        : "PRACTICE";
  return {
    id: item.itemId,
    code: row.externalKey ?? item.itemId.slice(0, 8),
    title: item.title || row.externalKey || "Bản nháp từ đợt import",
    type: mappedType,
    module: contentModule,
    status: (item.status || "DRAFT") as ContentItem["status"],
    versionNo: 1,
    latestRevisionId: null,
    summary: "",
    author: authorName,
    updatedAt: new Date().toISOString(),
  };
}
