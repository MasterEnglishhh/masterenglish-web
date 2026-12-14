import { z } from "zod";
import { isUuid } from "@/lib/http/api-validation";

export type AttemptStatus = "IN_PROGRESS" | "SUBMITTED" | "ABANDONED";
export type Category = "GRAMMAR" | "VOCABULARY" | "TOEIC";
export type AttemptMode = "PRACTICE" | "EXAM";
export type StartAttemptInput = {
  source:
    | { type: "PRACTICE_SET"; practiceSetId: string; partNumbers?: number[] }
    | { type: "GRAMMAR_TOPIC"; topicId: string }
    | { type: "MIXED_GRAMMAR"; topicIds: string[] }
    | { type: "MISTAKES"; mistakeIds: string[] };
  questionCount?: number;
  mode?: AttemptMode;
  timeLimitSeconds?: number | null;
};
export interface Source {
  type: "GRAMMAR_TOPIC" | "MIXED_GRAMMAR" | "PRACTICE_SET" | "MISTAKES";
  practiceSetId: string | null;
  topicIds: string[];
}
export interface MaterialRef {
  materialKey: string;
  anchor: string | null;
}
export interface Material {
  materialKey: string;
  materialType:
    "AUDIO" | "IMAGE" | "RICH_TEXT" | "CHAT" | "TABLE" | "TRANSCRIPT";
  position: number;
  mediaUrl: string | null;
  body: Record<string, unknown>;
}
export interface PracticeGroup {
  groupSnapshotId: string;
  ordinal: number;
  partNumber: number;
  groupType: string;
  title: string | null;
  speakerCount: number | null;
  materials: Material[];
}
export interface Question {
  snapshotId: string;
  ordinal: number;
  displayNumber: number;
  groupSnapshotId: string | null;
  partNumber: number | null;
  questionKind: string;
  optionDisplay: "TEXT" | "LABEL_ONLY";
  prompt: string | null;
  blankKey: string | null;
  insertSentence: string | null;
  refs: MaterialRef[];
  materials: Material[];
  options: { optionId: string; label: string; body: string | null }[];
}
export interface SavedAnswer {
  selectedOptionId: string | null;
  version: number;
}
export interface ActiveAttempt {
  id: string;
  category: Category;
  attemptMode: AttemptMode;
  status: AttemptStatus;
  source: Source;
  totalCount: number;
  startedAt: string;
  lastActiveAt: string;
  deadlineAt: string | null;
  serverNow?: string | null;
  groups: PracticeGroup[];
  questions: Question[];
  savedAnswers: Record<string, SavedAnswer>;
}
export interface SaveAnswerInput {
  selectedOptionId: string | null;
  expectedVersion: number;
}
export interface SaveAnswerResponse {
  snapshotId: string;
  selectedOptionId: string | null;
  version: number;
  answeredAt: string | null;
}
export interface ResultSummary {
  totalCount: number;
  correctCount: number;
  wrongCount: number;
  unansweredCount: number;
  accuracyPercent: number;
  listeningCorrect: number | null;
  readingCorrect: number | null;
  partBreakdown: {
    partNumber: number;
    totalCount: number;
    correctCount: number;
    wrongCount: number;
    unansweredCount: number;
  }[];
  submittedAt: string;
  effectiveFinishedAt: string;
  submitReason: "MANUAL" | "TIME_LIMIT";
  durationSeconds: number;
}
export interface AttemptSubmit {
  attemptId: string;
  status: "SUBMITTED";
  result: ResultSummary;
  resultsUrl: string;
}
export interface ReviewQuestion extends Question {
  answer: { selectedOptionId: string | null; isCorrect: boolean };
  review: {
    correctOptionId: string;
    correctOptionLabel: string;
    explanation: string | null;
    evidence: MaterialRef[];
    optionTranscripts: {
      label: string;
      speaker: string | null;
      text: string;
    }[];
    promptTranscript: { speaker: string | null; text: string } | null;
  };
}
export interface AttemptResult {
  id: string;
  category: Category;
  attemptMode: AttemptMode;
  status: "SUBMITTED";
  source: Source;
  result: ResultSummary;
  groups: (PracticeGroup & { reviewMaterials: Material[] })[];
  questions: ReviewQuestion[];
}
export interface PracticeSet {
  id: string;
  category: Category;
  title: string;
  partNumber: number | null;
  difficulty: "EASY" | "MEDIUM" | "HARD" | null;
  selectionMode: "FIXED" | "DYNAMIC";
  questionCount: number | null;
  groupCount: number;
  timeLimitSeconds: number | null;
}
export interface PracticeSetDetail extends PracticeSet {
  description: string | null;
  partBreakdown: {
    partNumber: number;
    section: string;
    title: string;
    description: string;
    questionCount: number | null;
    groupCount: number | null;
  }[];
}
export interface AttemptHistory {
  id: string;
  category: Category;
  sourceType: Source["type"];
  sourceSetId: string | null;
  topicIds: string[];
  status: AttemptStatus;
  totalCount: number;
  correctCount: number | null;
  score: number | null;
  startedAt: string;
  submittedAt: string | null;
  attemptMode?: AttemptMode;
  partNumbers?: number[];
  listeningCorrect?: number | null;
  readingCorrect?: number | null;
  durationSeconds?: number | null;
}

export const uuidSchema = z.string().refine(isUuid);
export const countSchema = z
  .number()
  .refine((v) => Number.isSafeInteger(v) && v >= 0);
export const nullableCountSchema = countSchema.nullable();
export const dateSchema = z
  .string()
  .refine((v) => Number.isFinite(Date.parse(v)));
export const nullableDateSchema = dateSchema.nullable();
export const nullableUuidSchema = uuidSchema.nullable();
export const categorySchema = z.enum(["GRAMMAR", "VOCABULARY", "TOEIC"]);
export const statusSchema = z.enum(["IN_PROGRESS", "SUBMITTED", "ABANDONED"]);
export const attemptModeSchema = z.enum(["PRACTICE", "EXAM"]);
export const sourceTypeSchema = z.enum([
  "GRAMMAR_TOPIC",
  "MIXED_GRAMMAR",
  "PRACTICE_SET",
  "MISTAKES",
]);
const distinctPartSchema = z
  .number()
  .refine((n) => Number.isSafeInteger(n) && n >= 1 && n <= 7);

export const practiceSetSchema = z.object({
  id: uuidSchema,
  category: categorySchema,
  title: z.string(),
  partNumber: nullableCountSchema,
  difficulty: z.enum(["EASY", "MEDIUM", "HARD"]).nullable(),
  selectionMode: z.enum(["FIXED", "DYNAMIC"]),
  questionCount: nullableCountSchema,
  groupCount: countSchema,
  timeLimitSeconds: nullableCountSchema,
});

export const practiceSetDetailSchema = practiceSetSchema.extend({
  description: z.string().nullable(),
  partBreakdown: z.array(
    z.object({
      partNumber: countSchema,
      section: z.string(),
      title: z.string(),
      description: z.string(),
      questionCount: nullableCountSchema,
      groupCount: nullableCountSchema,
    })
  ),
});

export const attemptHistorySchema = z.object({
  id: uuidSchema,
  category: categorySchema,
  sourceType: sourceTypeSchema,
  sourceSetId: nullableUuidSchema,
  topicIds: z.array(uuidSchema),
  status: statusSchema,
  totalCount: countSchema,
  correctCount: nullableCountSchema,
  score: nullableCountSchema,
  startedAt: dateSchema,
  submittedAt: nullableDateSchema,
  attemptMode: attemptModeSchema.optional(),
  partNumbers: z
    .array(distinctPartSchema)
    .max(7)
    .refine((arr) => new Set(arr).size === arr.length)
    .nullable()
    .optional(),
  listeningCorrect: nullableCountSchema.optional(),
  readingCorrect: nullableCountSchema.optional(),
  durationSeconds: nullableCountSchema.optional(),
});

export const topicStatisticsSchema = z.array(
  z.object({
    topicId: uuidSchema,
    attemptCount: countSchema,
    questionCount: countSchema,
    correctCount: countSchema,
    accuracyPercent: nullableCountSchema,
    view: z.literal("allocation"),
  })
);

export const startAttemptRequestSchema = z
  .object({
    key: uuidSchema,
    body: z.object({
      source: z.discriminatedUnion("type", [
        z.object({
          type: z.literal("PRACTICE_SET"),
          practiceSetId: uuidSchema,
          partNumbers: z
            .array(distinctPartSchema)
            .min(1)
            .max(7)
            .refine((arr) => new Set(arr).size === arr.length)
            .optional(),
        }),
        z.object({ type: z.literal("GRAMMAR_TOPIC"), topicId: uuidSchema }),
        z.object({
          type: z.literal("MIXED_GRAMMAR"),
          topicIds: z
            .array(uuidSchema)
            .min(2)
            .max(10)
            .refine((arr) => new Set(arr).size === arr.length),
        }),
        z.object({
          type: z.literal("MISTAKES"),
          mistakeIds: z
            .array(uuidSchema)
            .min(1)
            .max(100)
            .refine((arr) => new Set(arr).size === arr.length),
        }),
      ]),
      questionCount: countSchema.refine((n) => n >= 1 && n <= 100).optional(),
      mode: attemptModeSchema.optional(),
      timeLimitSeconds: z
        .number()
        .refine((n) => Number.isSafeInteger(n) && n >= 60 && n <= 14400)
        .nullable()
        .optional(),
    }),
  })
  .refine(({ body }) => {
    const mode = body.mode ?? "PRACTICE";
    const s = body.source;
    const validTime =
      body.timeLimitSeconds == null ||
      (s.type === "PRACTICE_SET" && mode === "PRACTICE");
    if (!validTime) return false;
    if (s.type === "MISTAKES")
      return mode === "PRACTICE" && body.questionCount === undefined;
    if (s.type === "PRACTICE_SET") {
      return (
        body.questionCount === undefined &&
        (s.partNumbers === undefined || mode === "PRACTICE")
      );
    }
    return mode === "PRACTICE" && body.questionCount !== undefined;
  });

export const saveAnswerInputSchema = z.object({
  id: uuidSchema,
  snapshotId: uuidSchema,
  key: uuidSchema,
  selectedOptionId: nullableUuidSchema,
  expectedVersion: countSchema,
});
