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

export interface SetItemDraft {
  id: string;
  title: string;
  isGroup: boolean;
}

export const SPEAKERS = [
  "M-Am",
  "W-Am",
  "M-Br",
  "W-Br",
  "M-Cn",
  "W-Cn",
  "M-Au",
  "W-Au",
] as const;

export const emptyChoice = (): ChoiceDraft => ({
  prompt: "",
  options: ["", "", "", ""],
  correctIndex: 0,
  explanation: "",
});

export const emptyQuestion = (): QuestionDraft => ({
  ...emptyChoice(),
  category: "GRAMMAR",
  partNumber: "",
  difficulty: "MEDIUM",
  topicId: "",
  speaker: "W-Am",
  spokenText: "",
  audio: null,
  image: null,
  imageAlt: "",
});

export const optionCount = (part: string) => (part === "2" ? 3 : 4);

export const seconds = (media: MediaPick) =>
  Math.max(1, Math.ceil((media.durationMs ?? 0) / 1000));

export function choice(draft: ChoiceDraft, count: number, speaker?: string) {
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

export function material(
  key: string,
  type: string,
  position: number,
  body: unknown,
  mediaId?: string
) {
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
  if (part !== "1" && part !== "2" && !draft.prompt.trim())
    return "Vui lòng nhập nội dung câu hỏi.";
  if (
    draft.options.slice(0, optionCount(part)).some((option) => !option.trim())
  )
    return "Vui lòng nhập đủ các đáp án.";
  if (draft.correctIndex >= optionCount(part))
    return "Vui lòng chọn lại đáp án đúng.";
  if (!draft.explanation.trim()) return "Vui lòng nhập giải thích đáp án.";
  if ((part === "1" || part === "2") && !draft.audio)
    return "Part này cần một file âm thanh.";
  if (part === "1" && (!draft.image || !draft.imageAlt.trim()))
    return "Part 1 cần ảnh và mô tả ảnh.";
  if (part === "2" && !draft.spokenText.trim())
    return "Part 2 cần lời của câu hỏi được đọc.";
  return null;
}

export function buildQuestionData(
  draft: QuestionDraft
): Record<string, unknown> {
  const toeic = draft.category === "TOEIC";
  const part = toeic ? draft.partNumber : "";
  const listening = part === "1" || part === "2";
  const materials: Record<string, unknown>[] = [];
  if (part === "1" && draft.image)
    materials.push(
      material(
        "photo",
        "IMAGE",
        1,
        { alt_text: draft.imageAlt.trim() },
        draft.image.id
      )
    );
  if (listening && draft.audio)
    materials.push(
      material(
        "audio",
        "AUDIO",
        materials.length + 1,
        { duration_seconds: seconds(draft.audio) },
        draft.audio.id
      )
    );
  return {
    category: draft.category,
    part_number: draft.partNumber ? Number(draft.partNumber) : null,
    question_type_code: "SINGLE_CHOICE",
    practice_mode: "STANDARD",
    difficulty: draft.difficulty,
    ...(toeic ? { question_kind: "STANDARD", option_order: "FIXED" } : {}),
    ...(listening ? {} : { prompt: draft.prompt.trim() }),
    ...(part === "2"
      ? {
          prompt_transcript: {
            speaker: draft.speaker,
            text: draft.spokenText.trim(),
          },
        }
      : {}),
    ...choice(draft, optionCount(part), listening ? draft.speaker : undefined),
    materials,
    topic_ids: draft.topicId.trim() ? [draft.topicId.trim()] : [],
    word_sense_ids: [],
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

export {
  blankKeys,
  buildGroupData,
  childRange,
  documents,
  emptyPart7Doc,
  emptyQuestionGroup,
  groupError,
  paragraphs,
  segments,
  type Part7DocMode,
  type Part7DocumentDraft,
  type QuestionGroupDraft,
} from "./group-payloads.model";
