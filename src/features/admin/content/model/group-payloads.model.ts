/** Dựng snapshot nhóm câu hỏi TOEIC Part 3, 4, 6, 7 và học liệu đa tài liệu. */
import {
  choice,
  emptyChoice,
  material,
  seconds,
  type ChoiceDraft,
  type MediaPick,
} from "./content-payloads.model";

export type Part7DocMode = "TEXT" | "IMAGE" | "IMAGE_TEXT";

export interface Part7DocumentDraft {
  id?: string;
  mode: Part7DocMode;
  title: string;
  documentKind: string;
  text: string;
  image: MediaPick | null;
  imageAlt: string;
}

export const emptyPart7Doc = (): Part7DocumentDraft => ({
  id: crypto.randomUUID(),
  mode: "TEXT",
  title: "",
  documentKind: "NOTICE",
  text: "",
  image: null,
  imageAlt: "",
});

export interface QuestionGroupDraft {
  partNumber: 3 | 4 | 6 | 7;
  difficulty: "EASY" | "MEDIUM" | "HARD";
  title: string;
  audio: MediaPick | null;
  image: MediaPick | null;
  imageAlt: string;
  /** Mỗi dòng: "W-Am: lời thoại". */
  transcriptText: string;
  /** Part 6/7. Nhiều văn bản cách nhau bằng một dòng "---"; ô trống viết {{blank:b1}}. */
  passageText: string;
  /** Part 7 có cấu trúc nhiều tài liệu (Text / Ảnh / Ảnh kèm text). */
  documents?: Part7DocumentDraft[];
  children: ChoiceDraft[];
}

export const emptyQuestionGroup = (): QuestionGroupDraft => ({
  partNumber: 7,
  difficulty: "MEDIUM",
  title: "",
  audio: null,
  image: null,
  imageAlt: "",
  transcriptText: "",
  passageText: "",
  children: [emptyChoice(), emptyChoice()],
});

export const childRange: Record<
  QuestionGroupDraft["partNumber"],
  [number, number]
> = {
  3: [3, 3],
  4: [3, 3],
  6: [4, 4],
  7: [2, 5],
};

export function segments(text: string) {
  return text
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean)
    .map((line) => {
      const match = /^(N|[MW]-(?:Am|Br|Cn|Au))\s*:\s*(.+)$/.exec(line);
      return match
        ? { type: "speech", speaker: match[1], text: match[2] }
        : null;
    });
}

export const documents = (text: string) =>
  text
    .split(/^\s*---\s*$/m)
    .map((part) => part.trim())
    .filter(Boolean);

export const blankKeys = (text: string) =>
  [...text.matchAll(/\{\{blank:([A-Za-z0-9_-]+)\}\}/g)].map(
    (match) => match[1]
  );

export function paragraphs(text: string) {
  return text
    .split(/\r?\n\s*\r?\n/)
    .filter((paragraph) => paragraph.trim())
    .map((paragraph) => ({
      type: "paragraph",
      // split với nhóm bắt: phần tử lẻ là khóa ô trống
      inlines: paragraph
        .trim()
        .split(/\{\{blank:([A-Za-z0-9_-]+)\}\}/)
        .flatMap((piece, index): Record<string, string>[] =>
          index % 2 === 1
            ? [{ type: "blank", blank_key: piece }]
            : piece
              ? [{ type: "text", text: piece }]
              : []
        ),
    }));
}

export function groupError(draft: QuestionGroupDraft): string | null {
  const part = draft.partNumber;
  const [min, max] = childRange[part];
  if (!draft.title.trim()) return "Vui lòng nhập tiêu đề nhóm.";
  if (draft.children.length < min || draft.children.length > max)
    return min === max
      ? `Part ${part} cần đúng ${min} câu hỏi.`
      : `Part ${part} cần ${min}–${max} câu hỏi.`;
  const incomplete = draft.children.findIndex(
    (child) =>
      (part !== 6 && !child.prompt.trim()) ||
      child.options.some((option) => !option.trim()) ||
      !child.explanation.trim()
  );
  if (incomplete >= 0)
    return `Câu ${incomplete + 1} còn thiếu nội dung, đáp án hoặc giải thích.`;
  if (part <= 4) {
    if (!draft.audio) return "Part nghe cần một file âm thanh.";
    const lines = segments(draft.transcriptText);
    if (lines.length === 0 || lines.includes(null))
      return 'Mỗi dòng transcript phải theo dạng "W-Am: lời thoại".';
    if (draft.image && !draft.imageAlt.trim()) return "Vui lòng mô tả ảnh.";
    return null;
  }
  if (part === 7 && Array.isArray(draft.documents)) {
    if (draft.documents.length < 1 || draft.documents.length > 3)
      return "Cần 1–3 tài liệu đọc hiểu.";
    for (let i = 0; i < draft.documents.length; i += 1) {
      const doc = draft.documents[i];
      if (
        (doc.mode === "TEXT" || doc.mode === "IMAGE_TEXT") &&
        !doc.text.trim()
      )
        return `Tài liệu ${i + 1} cần nội dung văn bản.`;
      if (doc.mode === "IMAGE" || doc.mode === "IMAGE_TEXT") {
        if (!doc.image)
          return `Tài liệu ${i + 1} cần chọn hoặc tải lên tệp ảnh.`;
        if (!doc.imageAlt.trim()) return `Tài liệu ${i + 1} cần mô tả ảnh.`;
      }
    }
    if (draft.image && !draft.imageAlt.trim()) return "Vui lòng mô tả ảnh.";
    return null;
  }
  const docs = documents(draft.passageText);
  if (docs.length < 1 || docs.length > 3)
    return "Cần 1–3 văn bản, cách nhau bằng dòng ---.";
  if (
    part === 6 &&
    new Set(blankKeys(draft.passageText)).size !== draft.children.length
  )
    return "Part 6 cần đúng 4 ô trống khác nhau, ví dụ {{blank:b1}} đến {{blank:b4}}.";
  if (draft.image && !draft.imageAlt.trim()) return "Vui lòng mô tả ảnh.";
  return null;
}

function pushPart7Docs(
  materials: Record<string, unknown>[],
  docs: Part7DocumentDraft[]
) {
  docs.forEach((doc, index) => {
    const baseKey = `doc${index + 1}`;
    const hasText = doc.mode === "TEXT" || doc.mode === "IMAGE_TEXT";
    const hasImage = doc.mode === "IMAGE" || doc.mode === "IMAGE_TEXT";
    const kind = doc.documentKind || "NOTICE";
    const titleField = doc.title.trim() ? { title: doc.title.trim() } : {};
    if (hasText && doc.text.trim()) {
      materials.push(
        material(baseKey, "RICH_TEXT", materials.length + 1, {
          document_kind: kind,
          ...titleField,
          blocks: paragraphs(doc.text),
        })
      );
    }
    if (hasImage && doc.image) {
      materials.push(
        material(
          hasText ? `${baseKey}_img` : baseKey,
          "IMAGE",
          materials.length + 1,
          {
            alt_text: doc.imageAlt.trim(),
            document_role: "READING_DOCUMENT",
            document_kind: kind,
            ...titleField,
          },
          doc.image.id
        )
      );
    }
  });
}

export function buildGroupData(
  draft: QuestionGroupDraft
): Record<string, unknown> {
  const part = draft.partNumber;
  const materials: Record<string, unknown>[] = [];
  if (part <= 4) {
    if (draft.audio)
      materials.push(
        material(
          "audio",
          "AUDIO",
          1,
          { duration_seconds: seconds(draft.audio) },
          draft.audio.id
        )
      );
    if (draft.image)
      materials.push(
        material(
          "graphic",
          "IMAGE",
          materials.length + 1,
          { alt_text: draft.imageAlt.trim() },
          draft.image.id
        )
      );
    materials.push(
      material("transcript", "TRANSCRIPT", materials.length + 1, {
        segments: segments(draft.transcriptText),
      })
    );
  } else if (
    part === 7 &&
    Array.isArray(draft.documents) &&
    draft.documents.length > 0
  ) {
    pushPart7Docs(materials, draft.documents);
    if (draft.image)
      materials.push(
        material(
          "graphic",
          "IMAGE",
          materials.length + 1,
          { alt_text: draft.imageAlt.trim() },
          draft.image.id
        )
      );
  } else {
    documents(draft.passageText).forEach((text, index) => {
      materials.push(
        material(`doc${index + 1}`, "RICH_TEXT", index + 1, {
          document_kind: part === 6 ? "MEMO" : "NOTICE",
          blocks: paragraphs(text),
        })
      );
    });
    if (draft.image)
      materials.push(
        material(
          "graphic",
          "IMAGE",
          materials.length + 1,
          {
            alt_text: draft.imageAlt.trim(),
            ...(part === 6 ? { document_role: "ILLUSTRATION" } : {}),
          },
          draft.image.id
        )
      );
  }
  const keys = blankKeys(draft.passageText);
  return {
    category: "TOEIC",
    part_number: part,
    group_type: {
      3: "CONVERSATION",
      4: "TALK",
      6: "TEXT_COMPLETION",
      7: "PASSAGE",
    }[part],
    title: draft.title.trim(),
    materials,
    children: draft.children.map((child, index) => ({
      category: "TOEIC",
      part_number: part,
      question_type_code: "SINGLE_CHOICE",
      practice_mode: "STANDARD",
      difficulty: draft.difficulty,
      question_kind: "STANDARD",
      option_order: "FIXED",
      ...(part === 6 && !child.prompt.trim()
        ? {}
        : { prompt: child.prompt.trim() }),
      ...(part === 6
        ? { blank_key: keys[index], refs: [{ material_key: "doc1" }] }
        : {}),
      ...(part <= 4 ? { evidence: [{ material_key: "transcript" }] } : {}),
      ...choice(child, 4),
      materials: [],
      topic_ids: [],
      word_sense_ids: [],
    })),
  };
}
