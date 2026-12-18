/**
 * Form từ vựng, chủ điểm, bài học ngữ pháp và bộ thẻ: dựng payload khi tạo, đọc snapshot để sửa.
 * Hàm `toXDraft` trả null khi form không giữ được đủ dữ liệu; khi đó chỉ sửa bằng JSON.
 * Hàm `applyXDraft` ghép giá trị form lên snapshot gốc nên trường form không hiển thị vẫn còn.
 */
import type { CreateWordDraftPayload } from "../content.model";
import { buildSetItems, type SetItemDraft } from "../content-payloads.model";

type Json = Record<string, unknown>;

export const isJson = (value: unknown): value is Json =>
  typeof value === "object" && value !== null && !Array.isArray(value);
const text = (value: unknown) => (typeof value === "string" ? value : "");
const optional = (value: string) => value.trim() || undefined;
const onlyKeys = (value: Json, keys: string[]) =>
  Object.keys(value).every((key) => keys.includes(key));

// ---------- Từ vựng ----------

export interface ExampleDraft {
  id?: string;
  en: string;
  vi: string;
}

export interface SenseDraft {
  id?: string;
  partOfSpeech: string;
  cefrLevel: string;
  meaningVi: string;
  definitionEn: string;
  examples: ExampleDraft[];
}

export interface WordDraft {
  lemma: string;
  ipa: string;
  senses: SenseDraft[];
}

export const MAX_SENSES = 20;

export const emptySense = (): SenseDraft => ({
  partOfSpeech: "NOUN",
  cefrLevel: "B1",
  meaningVi: "",
  definitionEn: "",
  examples: [{ en: "", vi: "" }],
});

export const emptyWord = (): WordDraft => ({
  lemma: "",
  ipa: "",
  senses: [emptySense()],
});

export function wordError(draft: WordDraft): string | null {
  if (!draft.lemma.trim()) return "Vui lòng nhập từ vựng.";
  if (draft.senses.length === 0 || draft.senses.length > MAX_SENSES)
    return `Một từ có từ 1 đến ${MAX_SENSES} nghĩa.`;
  const missing = draft.senses.findIndex((sense) => !sense.meaningVi.trim());
  return missing >= 0 ? `Nghĩa ${missing + 1} chưa có nghĩa tiếng Việt.` : null;
}

const filled = (sense: SenseDraft) =>
  sense.examples.filter((example) => example.en.trim());

function flatSense(sense: SenseDraft) {
  const examples = filled(sense);
  return {
    partOfSpeech: sense.partOfSpeech,
    cefrLevel: sense.cefrLevel,
    meaningVi: sense.meaningVi.trim(),
    definitionEn: optional(sense.definitionEn),
    examplesEn: examples.map((example) => example.en.trim()),
    // Máy chủ ghép ví dụ theo vị trí; null là ví dụ không có bản dịch.
    examplesVi: examples.map((example) => example.vi.trim() || null),
  };
}

export function wordCreatePayload(
  draft: WordDraft,
  sourceId: string
): CreateWordDraftPayload {
  const [first, ...rest] = draft.senses;
  return {
    lemma: draft.lemma.trim(),
    ipa: optional(draft.ipa),
    ...flatSense(first),
    sourceId,
    ...(rest.length > 0 ? { extraSenses: rest.map(flatSense) } : {}),
  };
}

const SENSE_KEYS = [
  "id",
  "sense_no",
  "part_of_speech",
  "cefr_level",
  "meaning_vi",
  "definition_en",
  "examples",
];
const EXAMPLE_KEYS = ["id", "position", "example_en", "example_vi"];

export function toWordDraft(data: Json): WordDraft | null {
  if (!Array.isArray(data.senses)) return null;
  const senses: SenseDraft[] = [];
  for (const sense of data.senses) {
    if (!isJson(sense) || !onlyKeys(sense, SENSE_KEYS)) return null;
    const examples = sense.examples ?? [];
    if (
      !Array.isArray(examples) ||
      !examples.every((ex) => isJson(ex) && onlyKeys(ex, EXAMPLE_KEYS))
    )
      return null;
    senses.push({
      id: text(sense.id) || undefined,
      partOfSpeech: text(sense.part_of_speech),
      cefrLevel: text(sense.cefr_level),
      meaningVi: text(sense.meaning_vi),
      definitionEn: text(sense.definition_en),
      examples: (examples as Json[]).map((ex) => ({
        id: text(ex.id) || undefined,
        en: text(ex.example_en),
        vi: text(ex.example_vi),
      })),
    });
  }
  return { lemma: text(data.lemma), ipa: text(data.ipa), senses };
}

/** Giữ id nghĩa và id ví dụ: bộ thẻ và tiến độ học trỏ vào id nghĩa. */
export function applyWordDraft(data: Json, draft: WordDraft): Json {
  return {
    ...data,
    lemma: draft.lemma.trim(),
    ipa: optional(draft.ipa),
    senses: draft.senses.map((sense, index) => ({
      id: sense.id ?? crypto.randomUUID(),
      sense_no: index + 1,
      part_of_speech: sense.partOfSpeech,
      cefr_level: sense.cefrLevel,
      meaning_vi: sense.meaningVi.trim(),
      definition_en: optional(sense.definitionEn),
      examples: filled(sense).map((example, position) => ({
        id: example.id ?? crypto.randomUUID(),
        position: position + 1,
        example_en: example.en.trim(),
        example_vi: optional(example.vi),
      })),
    })),
  };
}

// ---------- Chủ điểm ngữ pháp ----------

export interface GrammarTopicDraft {
  slug: string;
  name: string;
  description: string;
  difficulty: "BASIC" | "INTERMEDIATE" | "ADVANCED";
  sortOrder: number;
}

export const emptyGrammarTopic: GrammarTopicDraft = {
  slug: "",
  name: "",
  description: "",
  difficulty: "BASIC",
  sortOrder: 1,
};

export const topicData = (draft: GrammarTopicDraft) => ({
  slug: draft.slug.trim(),
  name: draft.name.trim(),
  description: draft.description.trim() || null,
  difficulty: draft.difficulty,
  sort_order: draft.sortOrder,
});

export const toTopicDraft = (data: Json): GrammarTopicDraft => ({
  slug: text(data.slug),
  name: text(data.name),
  description: text(data.description),
  difficulty: (text(data.difficulty) ||
    "BASIC") as GrammarTopicDraft["difficulty"],
  sortOrder: typeof data.sort_order === "number" ? data.sort_order : 0,
});

// ---------- Bài học ngữ pháp ----------

export type LessonBlock =
  | { kind: "heading" | "paragraph" | "note"; text: string }
  | { kind: "example"; en: string; vi: string };

export interface GrammarLessonDraft {
  topicId: string;
  slug: string;
  title: string;
  estimatedMinutes: number;
  sortOrder: number;
  blocks: LessonBlock[];
}

export const emptyGrammarLesson: GrammarLessonDraft = {
  topicId: "",
  slug: "",
  title: "",
  estimatedMinutes: 10,
  sortOrder: 1,
  blocks: [{ kind: "paragraph", text: "" }],
};

export const emptyBlock = (kind: LessonBlock["kind"]): LessonBlock =>
  kind === "example" ? { kind, en: "", vi: "" } : { kind, text: "" };

const blockFilled = (block: LessonBlock) =>
  block.kind === "example"
    ? Boolean(block.en.trim())
    : Boolean(block.text.trim());

export function lessonError(draft: GrammarLessonDraft): string | null {
  if (!draft.topicId) return "Vui lòng chọn chủ điểm ngữ pháp.";
  if (!draft.title.trim() || !draft.slug.trim())
    return "Vui lòng nhập tiêu đề và slug bài học.";
  if (
    !draft.blocks.some(
      (block) => block.kind === "paragraph" && blockFilled(block)
    )
  )
    return "Bài học cần ít nhất một đoạn giảng giải.";
  return null;
}

export const lessonData = (draft: GrammarLessonDraft) => ({
  topic_id: draft.topicId,
  slug: draft.slug.trim(),
  title: draft.title.trim(),
  estimated_minutes: draft.estimatedMinutes,
  sort_order: draft.sortOrder,
  body: {
    blocks: draft.blocks.filter(blockFilled).map((block) =>
      block.kind === "example"
        ? {
            type: "example",
            example_en: block.en.trim(),
            example_vi: block.vi.trim() || null,
          }
        : { type: block.kind, text: block.text.trim() }
    ),
  },
});

// shortcut: khối bảng (table) chưa có trên form, bài có bảng chỉ sửa bằng JSON; thêm khi biên tập viên cần.
export function toLessonDraft(data: Json): GrammarLessonDraft | null {
  const blocks = isJson(data.body) ? data.body.blocks : null;
  if (!Array.isArray(blocks)) return null;
  const out: LessonBlock[] = [];
  for (const block of blocks) {
    if (!isJson(block)) return null;
    if (
      block.type === "example" &&
      onlyKeys(block, ["type", "example_en", "example_vi"])
    )
      out.push({
        kind: "example",
        en: text(block.example_en),
        vi: text(block.example_vi),
      });
    else if (
      (block.type === "heading" ||
        block.type === "paragraph" ||
        block.type === "note") &&
      onlyKeys(block, ["type", "text"])
    )
      out.push({ kind: block.type, text: text(block.text) });
    else return null;
  }
  return {
    topicId: text(data.topic_id),
    slug: text(data.slug),
    title: text(data.title),
    estimatedMinutes:
      typeof data.estimated_minutes === "number" ? data.estimated_minutes : 10,
    sortOrder: typeof data.sort_order === "number" ? data.sort_order : 0,
    blocks: out,
  };
}

export function applyLessonDraft(data: Json, draft: GrammarLessonDraft): Json {
  const next = lessonData(draft);
  return {
    ...data,
    ...next,
    body: { ...(isJson(data.body) ? data.body : {}), ...next.body },
  };
}

// ---------- Bộ thẻ ----------

export interface DeckDraft {
  title: string;
  description: string;
  level: string;
}

export const emptyDeck: DeckDraft = { title: "", description: "", level: "B1" };

export const toDeckDraft = (data: Json): DeckDraft => ({
  title: text(data.title),
  description: text(data.description),
  level: text(data.level) || "B1",
});

export const applyDeckDraft = (data: Json, draft: DeckDraft): Json => ({
  ...data,
  title: draft.title.trim(),
  description: optional(draft.description),
  level: draft.level,
});

// ---------- Bộ đề luyện tập ----------

export interface PracticeSetDraft {
  category: "TOEIC" | "GRAMMAR" | "VOCABULARY";
  title: string;
  description: string;
  partNumber: string;
  difficulty: "EASY" | "MEDIUM" | "HARD";
  selectionMode: "FIXED" | "DYNAMIC";
  questionCount: number;
  timeLimitMinutes: string;
  items: SetItemDraft[];
}

export const emptyPracticeSet = (): PracticeSetDraft => ({
  category: "TOEIC",
  title: "",
  description: "",
  partNumber: "",
  difficulty: "MEDIUM",
  selectionMode: "FIXED",
  questionCount: 10,
  timeLimitMinutes: "",
  items: [],
});

export function practiceSetError(draft: PracticeSetDraft): string | null {
  if (!draft.title.trim()) return "Vui lòng nhập Tiêu đề bộ đề.";
  if (draft.selectionMode === "FIXED" && draft.items.length === 0) {
    return "Vui lòng chọn ít nhất một câu hoặc nhóm cho bộ đề.";
  }
  return null;
}

export function practiceSetData(draft: PracticeSetDraft): Json {
  return {
    category: draft.category,
    title: draft.title.trim(),
    description: draft.description.trim() || null,
    part_number: draft.partNumber ? Number(draft.partNumber) : null,
    difficulty: draft.difficulty,
    selection_mode: draft.selectionMode,
    selection_config:
      draft.selectionMode === "DYNAMIC"
        ? { questionCount: draft.questionCount }
        : {},
    time_limit_seconds: draft.timeLimitMinutes
      ? Number(draft.timeLimitMinutes) * 60
      : null,
    items: draft.selectionMode === "FIXED" ? buildSetItems(draft.items) : [],
  };
}
