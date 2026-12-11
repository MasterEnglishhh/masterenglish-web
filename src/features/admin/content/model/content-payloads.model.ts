/** Dựng snapshot câu hỏi, nhóm và bộ đề đúng luật từng Part mà máy chủ kiểm tra khi xuất bản. */

export interface MediaPick {
  id: string;
  filename: string;
  durationMs?: number | null;
}

export interface ChoiceDraft {
  prompt: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

export interface QuestionDraft extends ChoiceDraft {
  category: "GRAMMAR" | "TOEIC" | "VOCABULARY";
  partNumber: string;
  difficulty: "EASY" | "MEDIUM" | "HARD";
  topicId: string;
  speaker: string;
  /** Câu hỏi được đọc trong audio (Part 2). */
  spokenText: string;
  audio: MediaPick | null;
  image: MediaPick | null;
  imageAlt: string;
}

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

export interface SetItemDraft {
  id: string;
  title: string;
  isGroup: boolean;
}

export const SPEAKERS = [
  "M-Am", "W-Am", "M-Br", "W-Br", "M-Cn", "W-Cn", "M-Au", "W-Au",
] as const;

export const emptyChoice = (): ChoiceDraft => ({
  prompt: "",
  options: ["", "", "", ""],
  correctIndex: 0,
  explanation: "",
});

export const optionCount = (part: string) => (part === "2" ? 3 : 4);

export const childRange: Record<QuestionGroupDraft["partNumber"], [number, number]> = {
  3: [3, 3],
  4: [3, 3],
  6: [4, 4],
  7: [2, 5],
};

const seconds = (media: MediaPick) => Math.max(1, Math.ceil((media.durationMs ?? 0) / 1000));

function choice(draft: ChoiceDraft, count: number, speaker?: string) {
  const options = draft.options.slice(0, count).map((body, index) => ({
    id: crypto.randomUUID(),
    position: index + 1,
    body: body.trim(),
    ...(speaker ? { speaker } : {}),
  }));
  return {
    options,
    answer_key: { correctOptionId: options[draft.correctIndex]?.id },
    explanation: draft.explanation.trim() || null,
  };
}

function material(key: string, type: string, position: number, body: unknown, mediaId?: string) {
  return {
    material_key: key,
    material_type: type,
    visibility: type === "TRANSCRIPT" ? "AFTER_SUBMIT" : "BEFORE_SUBMIT",
    position,
    body,
    ...(mediaId ? { media_asset_id: mediaId } : {}),
  };
}

export function questionError(draft: QuestionDraft): string | null {
  const toeic = draft.category === "TOEIC";
  const part = toeic ? draft.partNumber : "";
  if (toeic && !["1", "2", "5"].includes(part))
    return "Câu TOEIC đứng riêng chỉ thuộc Part 1, 2 hoặc 5. Part khác hãy soạn theo nhóm.";
  if (part !== "1" && part !== "2" && !draft.prompt.trim()) return "Vui lòng nhập nội dung câu hỏi.";
  if (draft.options.slice(0, optionCount(part)).some((option) => !option.trim()))
    return "Vui lòng nhập đủ các đáp án.";
  if (draft.correctIndex >= optionCount(part)) return "Vui lòng chọn lại đáp án đúng.";
  if (!draft.explanation.trim()) return "Vui lòng nhập giải thích đáp án.";
  if ((part === "1" || part === "2") && !draft.audio) return "Part này cần một file âm thanh.";
  if (part === "1" && (!draft.image || !draft.imageAlt.trim())) return "Part 1 cần ảnh và mô tả ảnh.";
  if (part === "2" && !draft.spokenText.trim()) return "Part 2 cần lời của câu hỏi được đọc.";
  return null;
}

export function buildQuestionData(draft: QuestionDraft): Record<string, unknown> {
  const toeic = draft.category === "TOEIC";
  const part = toeic ? draft.partNumber : "";
  const listening = part === "1" || part === "2";
  const materials: Record<string, unknown>[] = [];
  if (part === "1" && draft.image)
    materials.push(material("photo", "IMAGE", 1, { alt_text: draft.imageAlt.trim() }, draft.image.id));
  if (listening && draft.audio)
    materials.push(
      material("audio", "AUDIO", materials.length + 1, { duration_seconds: seconds(draft.audio) }, draft.audio.id),
    );
  return {
    category: draft.category,
    part_number: draft.partNumber ? Number(draft.partNumber) : null,
    question_type_code: "SINGLE_CHOICE",
    practice_mode: "STANDARD",
    difficulty: draft.difficulty,
    ...(toeic ? { question_kind: "STANDARD", option_order: "FIXED" } : {}),
    ...(listening ? {} : { prompt: draft.prompt.trim() }),
    ...(part === "2" ? { prompt_transcript: { speaker: draft.speaker, text: draft.spokenText.trim() } } : {}),
    ...choice(draft, optionCount(part), listening ? draft.speaker : undefined),
    materials,
    topic_ids: draft.topicId.trim() ? [draft.topicId.trim()] : [],
    word_sense_ids: [],
  };
}

export function segments(text: string) {
  return text
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean)
    .map((line) => {
      const match = /^(N|[MW]-(?:Am|Br|Cn|Au))\s*:\s*(.+)$/.exec(line);
      return match ? { type: "speech", speaker: match[1], text: match[2] } : null;
    });
}

export const documents = (text: string) =>
  text.split(/^\s*---\s*$/m).map((part) => part.trim()).filter(Boolean);

export const blankKeys = (text: string) =>
  [...text.matchAll(/\{\{blank:([A-Za-z0-9_-]+)\}\}/g)].map((match) => match[1]);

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
              : [],
        ),
    }));
}

export function groupError(draft: QuestionGroupDraft): string | null {
  const part = draft.partNumber;
  const [min, max] = childRange[part];
  if (!draft.title.trim()) return "Vui lòng nhập tiêu đề nhóm.";
  if (draft.children.length < min || draft.children.length > max)
    return min === max ? `Part ${part} cần đúng ${min} câu hỏi.` : `Part ${part} cần ${min}–${max} câu hỏi.`;
  const incomplete = draft.children.findIndex(
    (child) =>
      (part !== 6 && !child.prompt.trim()) ||
      child.options.some((option) => !option.trim()) ||
      !child.explanation.trim(),
  );
  if (incomplete >= 0) return `Câu ${incomplete + 1} còn thiếu nội dung, đáp án hoặc giải thích.`;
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
      if ((doc.mode === "TEXT" || doc.mode === "IMAGE_TEXT") && !doc.text.trim())
        return `Tài liệu ${i + 1} cần nội dung văn bản.`;
      if (doc.mode === "IMAGE" || doc.mode === "IMAGE_TEXT") {
        if (!doc.image) return `Tài liệu ${i + 1} cần chọn hoặc tải lên tệp ảnh.`;
        if (!doc.imageAlt.trim()) return `Tài liệu ${i + 1} cần mô tả ảnh.`;
      }
    }
    if (draft.image && !draft.imageAlt.trim()) return "Vui lòng mô tả ảnh.";
    return null;
  }
  const docs = documents(draft.passageText);
  if (docs.length < 1 || docs.length > 3) return "Cần 1–3 văn bản, cách nhau bằng dòng ---.";
  if (part === 6 && new Set(blankKeys(draft.passageText)).size !== draft.children.length)
    return "Part 6 cần đúng 4 ô trống khác nhau, ví dụ {{blank:b1}} đến {{blank:b4}}.";
  if (draft.image && !draft.imageAlt.trim()) return "Vui lòng mô tả ảnh.";
  return null;
}

export function buildGroupData(draft: QuestionGroupDraft): Record<string, unknown> {
  const part = draft.partNumber;
  const materials: Record<string, unknown>[] = [];
  if (part <= 4) {
    if (draft.audio)
      materials.push(
        material("audio", "AUDIO", 1, { duration_seconds: seconds(draft.audio) }, draft.audio.id),
      );
    if (draft.image)
      materials.push(
        material("graphic", "IMAGE", materials.length + 1, { alt_text: draft.imageAlt.trim() }, draft.image.id),
      );
    materials.push(
      material("transcript", "TRANSCRIPT", materials.length + 1, { segments: segments(draft.transcriptText) }),
    );
  } else if (part === 7 && Array.isArray(draft.documents) && draft.documents.length > 0) {
    draft.documents.forEach((doc, index) => {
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
          }),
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
            doc.image.id,
          ),
        );
      }
    });
    if (draft.image)
      materials.push(
        material(
          "graphic",
          "IMAGE",
          materials.length + 1,
          { alt_text: draft.imageAlt.trim(), document_role: "ILLUSTRATION" },
          draft.image.id,
        ),
      );
  } else {
    documents(draft.passageText).forEach((text, index) =>
      materials.push(
        material(`doc${index + 1}`, "RICH_TEXT", index + 1, { document_kind: "ARTICLE", blocks: paragraphs(text) }),
      ),
    );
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
          draft.image.id,
        ),
      );
  }
  const keys = blankKeys(draft.passageText);
  return {
    category: "TOEIC",
    part_number: part,
    group_type: { 3: "CONVERSATION", 4: "TALK", 6: "TEXT_COMPLETION", 7: "PASSAGE" }[part],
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
      ...(part === 6 && !child.prompt.trim() ? {} : { prompt: child.prompt.trim() }),
      ...(part === 6 ? { blank_key: keys[index], refs: [{ material_key: "doc1" }] } : {}),
      ...(part <= 4 ? { evidence: [{ material_key: "transcript" }] } : {}),
      ...choice(child, 4),
      materials: [],
      topic_ids: [],
      word_sense_ids: [],
    })),
  };
}

export function buildSetItems(items: SetItemDraft[]) {
  return items.map((item, index) => ({
    position: index + 1,
    [item.isGroup ? "group_id" : "question_id"]: item.id,
  }));
}

/** Máy chủ đặt "Part N · " trước tiêu đề câu hỏi và nhóm TOEIC. */
export function countByPart(items: SetItemDraft[]): [string, number][] {
  const counts = new Map<string, number>();
  for (const item of items) {
    const label = /^Part \d/.exec(item.title)?.[0] ?? "Khác";
    counts.set(label, (counts.get(label) ?? 0) + 1);
  }
  return [...counts].sort(([a], [b]) => a.localeCompare(b));
}

export function moveItem<T>(items: T[], index: number, delta: number): T[] {
  const target = index + delta;
  if (target < 0 || target >= items.length) return items;
  const next = [...items];
  [next[index], next[target]] = [next[target], next[index]];
  return next;
}
