import { z } from "zod";
import {
  wordSchema,
  deckSchema,
  topicSchema,
  lessonSchema,
  questionSchema,
  groupSchema,
  practiceSetSchema,
} from "./drafts/draft-schemas";
import type {
  ContentType,
  CreateDeckDraftPayload,
  CreateWordDraftPayload,
} from "./content.model";
import {
  buildGroupData,
  buildQuestionData,
  emptyQuestion,
  emptyQuestionGroup,
  groupError,
  questionError,
  type QuestionDraft,
  type QuestionGroupDraft,
} from "./content-payloads.model";
import {
  applyGroupEdit,
  applyQuestionEdit,
  applySetEdit,
  groupEditError,
  questionEditError,
  toGroupEdit,
  toQuestionEdit,
  toSetEdit,
  type GroupEdit,
  type QuestionEdit,
  type SetEdit,
} from "./drafts/draft-edits.model";
import {
  applyDeckDraft,
  applyLessonDraft,
  applyWordDraft,
  emptyDeck,
  emptyGrammarLesson,
  emptyGrammarTopic,
  emptyPracticeSet,
  emptyWord,
  lessonData,
  lessonError,
  practiceSetData,
  practiceSetError,
  toDeckDraft,
  toLessonDraft,
  topicData,
  toTopicDraft,
  toWordDraft,
  wordCreatePayload,
  wordError,
  type DeckDraft,
  type GrammarLessonDraft,
  type GrammarTopicDraft,
  type PracticeSetDraft,
  type WordDraft,
} from "./drafts/draft-forms.model";

type Json = Record<string, unknown>;

export interface CreateContext {
  sourceId: string;
  deckSenseIds: readonly string[];
}

export interface SnapshotWrapperPayload {
  sourceIds: string[];
  data: Json;
}

export interface ContentTypePlugin<
  TCreate = unknown,
  TEdit = unknown,
  TPayload = unknown,
> {
  type: ContentType;
  label: string;
  createSchema: z.ZodType;
  editSchema: z.ZodType;
  defaultCreate: () => TCreate;
  validateCreate: (draft: TCreate) => string | null;
  validateCreateContext?: (draft: TCreate, ctx: CreateContext) => string | null;
  buildCreatePayload: (draft: TCreate, ctx: CreateContext) => TPayload;
  /** Trả `null` nếu snapshot có cấu trúc lạ/ngoài form để fallback về JSON thô. */
  fromSnapshot: (snapshot: Json) => TEdit | null;
  toEditPayload: (draft: TEdit, snapshot: Json) => Json;
  /** Kiểm tra kèm context snapshot (cần cho số lượng văn bản/media trong Part 6/7). */
  validateEdit: (draft: TEdit, snapshot: Json) => string | null;
}

export type DraftFormModel =
  | { type: "WORD"; draft: WordDraft }
  | { type: "DECK"; draft: DeckDraft }
  | { type: "GRAMMAR_TOPIC"; draft: GrammarTopicDraft }
  | { type: "GRAMMAR_LESSON"; draft: GrammarLessonDraft }
  | { type: "QUESTION"; draft: QuestionEdit }
  | { type: "QUESTION_GROUP"; draft: GroupEdit }
  | { type: "PRACTICE_SET"; draft: SetEdit };

export interface CreateDraftMap {
  WORD: WordDraft;
  DECK: DeckDraft;
  GRAMMAR_TOPIC: GrammarTopicDraft;
  GRAMMAR_LESSON: GrammarLessonDraft;
  QUESTION: QuestionDraft;
  QUESTION_GROUP: QuestionGroupDraft;
  PRACTICE_SET: PracticeSetDraft;
}

export interface CreatePayloadMap {
  WORD: CreateWordDraftPayload;
  DECK: CreateDeckDraftPayload;
  GRAMMAR_TOPIC: SnapshotWrapperPayload;
  GRAMMAR_LESSON: SnapshotWrapperPayload;
  QUESTION: SnapshotWrapperPayload;
  QUESTION_GROUP: SnapshotWrapperPayload;
  PRACTICE_SET: SnapshotWrapperPayload;
}

const snapshotPlugin = <TCreate, TEdit>(
  config: Omit<
    ContentTypePlugin<TCreate, TEdit, SnapshotWrapperPayload>,
    "buildCreatePayload"
  > & {
    toCreateSnapshot: (draft: TCreate) => Json;
  }
): ContentTypePlugin<TCreate, TEdit, SnapshotWrapperPayload> => ({
  ...config,
  buildCreatePayload: (draft, ctx) => ({
    sourceIds: [ctx.sourceId],
    data: config.toCreateSnapshot(draft),
  }),
});

export const contentTypeRegistry: {
  [K in ContentType]: ContentTypePlugin<
    CreateDraftMap[K],
    Extract<DraftFormModel, { type: K }>["draft"],
    CreatePayloadMap[K]
  >;
} = {
  WORD: {
    type: "WORD",
    createSchema: wordSchema,
    editSchema: wordSchema,
    label: "Từ vựng",
    defaultCreate: emptyWord,
    validateCreate: (draft) => wordError(draft),
    buildCreatePayload: (draft, ctx) => wordCreatePayload(draft, ctx.sourceId),
    fromSnapshot: toWordDraft,
    toEditPayload: (draft, snapshot) => applyWordDraft(snapshot, draft),
    validateEdit: (draft) => wordError(draft),
  },
  DECK: {
    type: "DECK",
    createSchema: deckSchema,
    editSchema: deckSchema,
    label: "Bộ thẻ",
    defaultCreate: () => ({ ...emptyDeck }),
    validateCreate: (draft) =>
      draft.title.trim() ? null : "Vui lòng nhập Tiêu đề bộ thẻ Flashcard.",
    validateCreateContext: (_draft, ctx) =>
      ctx.deckSenseIds.length === 0
        ? "Vui lòng chọn ít nhất một thẻ (nghĩa từ đã xuất bản) cho bộ."
        : null,
    buildCreatePayload: (draft, ctx) => ({
      title: draft.title.trim(),
      description: draft.description.trim() || undefined,
      level: draft.level,
      wordSenseIds: [...ctx.deckSenseIds],
      sourceId: ctx.sourceId,
    }),
    fromSnapshot: toDeckDraft,
    toEditPayload: (draft, snapshot) => applyDeckDraft(snapshot, draft),
    validateEdit: (draft) =>
      draft.title.trim() ? null : "Vui lòng nhập tiêu đề bộ thẻ.",
  },
  GRAMMAR_TOPIC: snapshotPlugin<GrammarTopicDraft, GrammarTopicDraft>({
    type: "GRAMMAR_TOPIC",
    createSchema: topicSchema,
    editSchema: topicSchema,
    label: "Chủ điểm ngữ pháp",
    defaultCreate: () => ({ ...emptyGrammarTopic }),
    validateCreate: (draft) =>
      draft.name.trim() && draft.slug.trim()
        ? null
        : "Vui lòng nhập Tên và Slug cho chủ điểm ngữ pháp.",
    toCreateSnapshot: topicData,
    fromSnapshot: toTopicDraft,
    toEditPayload: (draft, snapshot) => ({ ...snapshot, ...topicData(draft) }),
    validateEdit: (draft) =>
      draft.name.trim() && draft.slug.trim()
        ? null
        : "Vui lòng nhập tên và slug chủ điểm.",
  }),
  GRAMMAR_LESSON: snapshotPlugin<GrammarLessonDraft, GrammarLessonDraft>({
    type: "GRAMMAR_LESSON",
    createSchema: lessonSchema,
    editSchema: lessonSchema,
    label: "Bài học ngữ pháp",
    defaultCreate: () => ({
      ...emptyGrammarLesson,
      blocks: emptyGrammarLesson.blocks.map((b) => ({ ...b })),
    }),
    validateCreate: (draft) => lessonError(draft),
    toCreateSnapshot: lessonData,
    fromSnapshot: toLessonDraft,
    toEditPayload: (draft, snapshot) => applyLessonDraft(snapshot, draft),
    validateEdit: (draft) => lessonError(draft),
  }),
  QUESTION: snapshotPlugin<QuestionDraft, QuestionEdit>({
    type: "QUESTION",
    createSchema: questionSchema,
    editSchema: questionSchema,
    label: "Câu hỏi",
    defaultCreate: emptyQuestion,
    validateCreate: (draft) => questionError(draft),
    toCreateSnapshot: buildQuestionData,
    fromSnapshot: toQuestionEdit,
    toEditPayload: (draft, snapshot) => applyQuestionEdit(snapshot, draft),
    validateEdit: (draft) => questionEditError(draft),
  }),
  QUESTION_GROUP: snapshotPlugin<QuestionGroupDraft, GroupEdit>({
    type: "QUESTION_GROUP",
    createSchema: groupSchema,
    editSchema: z.object({
      title: z.string(),
      mediaItems: z.array(z.object({})),
    }),
    label: "Nhóm câu hỏi",
    defaultCreate: emptyQuestionGroup,
    validateCreate: (draft) => groupError(draft),
    toCreateSnapshot: buildGroupData,
    fromSnapshot: toGroupEdit,
    toEditPayload: (draft, snapshot) => applyGroupEdit(snapshot, draft),
    validateEdit: (draft, snapshot) => groupEditError(snapshot, draft),
  }),
  PRACTICE_SET: snapshotPlugin<PracticeSetDraft, SetEdit>({
    type: "PRACTICE_SET",
    createSchema: practiceSetSchema,
    editSchema: z.object({ title: z.string(), timeLimitMinutes: z.string() }),
    label: "Bộ đề luyện",
    defaultCreate: emptyPracticeSet,
    validateCreate: (draft) => practiceSetError(draft),
    toCreateSnapshot: practiceSetData,
    fromSnapshot: toSetEdit,
    toEditPayload: (draft, snapshot) => applySetEdit(snapshot, draft),
    validateEdit: (draft) =>
      draft.title.trim() ? null : "Vui lòng nhập tiêu đề bộ đề.",
  }),
};

export const CONTENT_TYPE_OPTIONS = (
  Object.values(contentTypeRegistry) as ContentTypePlugin<
    unknown,
    unknown,
    unknown
  >[]
).map((plugin) => [plugin.type, plugin.label] as const);

export function createInitialDrafts(): CreateDraftMap {
  return {
    WORD: contentTypeRegistry.WORD.defaultCreate(),
    DECK: contentTypeRegistry.DECK.defaultCreate(),
    GRAMMAR_TOPIC: contentTypeRegistry.GRAMMAR_TOPIC.defaultCreate(),
    GRAMMAR_LESSON: contentTypeRegistry.GRAMMAR_LESSON.defaultCreate(),
    QUESTION: contentTypeRegistry.QUESTION.defaultCreate(),
    QUESTION_GROUP: contentTypeRegistry.QUESTION_GROUP.defaultCreate(),
    PRACTICE_SET: contentTypeRegistry.PRACTICE_SET.defaultCreate(),
  };
}

export function validateCreateDraft<K extends ContentType>(
  type: K,
  draft: CreateDraftMap[K],
  ctx: CreateContext
): string | null {
  const plugin = contentTypeRegistry[type] as ContentTypePlugin<
    CreateDraftMap[K],
    unknown,
    CreatePayloadMap[K]
  >;
  if (!plugin.createSchema.safeParse(draft).success)
    return "Dữ liệu bản thảo không hợp lệ.";
  const draftErr = plugin.validateCreate(draft);
  if (draftErr) return draftErr;
  if (!ctx.sourceId) return "Vui lòng chọn hoặc thêm nguồn trích dẫn.";
  return plugin.validateCreateContext
    ? plugin.validateCreateContext(draft, ctx)
    : null;
}

export function buildCreatePayload<K extends ContentType>(
  type: K,
  draft: CreateDraftMap[K],
  ctx: CreateContext
): CreatePayloadMap[K] {
  const plugin = contentTypeRegistry[type] as ContentTypePlugin<
    CreateDraftMap[K],
    unknown,
    CreatePayloadMap[K]
  >;
  return plugin.buildCreatePayload(draft, ctx);
}

export function createDraftForm(
  type: ContentType,
  snapshot: Json
): DraftFormModel | null {
  const descriptor = contentTypeRegistry[type] as
    ContentTypePlugin<unknown, unknown, unknown> | undefined;
  if (!descriptor) return null;
  const draft = descriptor.fromSnapshot(snapshot);
  if (draft === null || !descriptor.editSchema.safeParse(draft).success)
    return null;
  return { type, draft } as DraftFormModel;
}

export function validateDraftForm(
  form: DraftFormModel,
  snapshot: Json
): string | null {
  const descriptor = contentTypeRegistry[form.type] as ContentTypePlugin<
    unknown,
    unknown,
    unknown
  >;
  if (!descriptor.editSchema.safeParse(form.draft).success)
    return "Dữ liệu chỉnh sửa không hợp lệ.";
  return descriptor.validateEdit(form.draft, snapshot);
}

export function applyDraftForm(form: DraftFormModel, snapshot: Json): Json {
  const descriptor = contentTypeRegistry[form.type] as ContentTypePlugin<
    unknown,
    unknown,
    unknown
  >;
  return descriptor.toEditPayload(form.draft, snapshot);
}
