import { z } from "zod";
import { isUuid } from "@/lib/http/api-validation";
import {
  attemptModeSchema,
  categorySchema,
  countSchema,
  dateSchema,
  nullableCountSchema,
  nullableDateSchema,
  nullableUuidSchema,
  sourceTypeSchema,
  statusSchema,
  uuidSchema,
  type ActiveAttempt,
  type AttemptResult,
  type Material,
} from "./practice.model";

const questionKindSchema = z.enum([
  "STANDARD",
  "GRAPHIC",
  "INTENT",
  "SENTENCE_INSERTION",
  "INSERTION_POSITION",
  "NOT_EXCEPT",
]);
const materialRefSchema = z.object({
  materialKey: z.string(),
  anchor: z.string().nullable(),
});
const sourceSchema = z.object({
  type: sourceTypeSchema,
  practiceSetId: nullableUuidSchema,
  topicIds: z.array(uuidSchema),
});

const inlineNodeSchema = z.discriminatedUnion("type", [
  z.object({
    type: z.literal("text"),
    text: z.string(),
    marks: z.array(z.enum(["BOLD", "ITALIC", "UNDERLINE"])).optional(),
  }),
  z.object({ type: z.literal("blank"), blank_key: z.string() }),
  z.object({
    type: z.literal("insert"),
    position: countSchema.refine((n) => n >= 1 && n <= 4),
  }),
  z.object({ type: z.literal("line_break") }),
]);
const inlinesSchema = z.array(inlineNodeSchema).max(400);

const blockSchema = z.discriminatedUnion("type", [
  z.object({ type: z.literal("paragraph"), inlines: inlinesSchema }),
  z.object({
    type: z.literal("heading"),
    level: countSchema,
    inlines: inlinesSchema,
  }),
  z.object({
    type: z.literal("list"),
    ordered: z.boolean(),
    items: z.array(z.object({ inlines: inlinesSchema })),
  }),
]);

function validateMaterialBody(
  type: Material["materialType"],
  body: Record<string, unknown>
): boolean {
  switch (type) {
    case "AUDIO":
      return (
        (body.duration_seconds === undefined ||
          countSchema.safeParse(body.duration_seconds).success) &&
        (body.directions_text === undefined ||
          typeof body.directions_text === "string")
      );
    case "IMAGE":
      return (
        typeof body.alt_text === "string" &&
        (body.caption === undefined || typeof body.caption === "string")
      );
    case "RICH_TEXT":
      return (
        typeof body.document_kind === "string" &&
        (body.header === undefined ||
          z.record(z.string(), z.string()).safeParse(body.header).success) &&
        z.array(blockSchema).max(200).safeParse(body.blocks).success
      );
    case "TABLE":
      return z
        .object({
          headers: z.array(z.string()),
          rows: z.array(z.array(z.string())),
        })
        .safeParse(body).success;
    case "CHAT":
      return z
        .object({
          channel: z.string(),
          messages: z.array(
            z.object({
              anchor: z.string(),
              author: z.string(),
              time: z.string(),
              text: z.string(),
            })
          ),
        })
        .safeParse(body).success;
    case "TRANSCRIPT":
      return z
        .object({
          segments: z.array(
            z.discriminatedUnion("type", [
              z.object({
                type: z.literal("speech"),
                speaker: z.string(),
                text: z.string(),
              }),
              z.object({ type: z.literal("pause"), seconds: countSchema }),
            ])
          ),
        })
        .safeParse(body).success;
  }
}

function makeMaterialSchema(attemptId: string, review: boolean) {
  const prefix = `/api/v1/attempts/${attemptId}/media/`;
  const allowedTypes = review
    ? (["AUDIO", "IMAGE", "RICH_TEXT", "CHAT", "TABLE", "TRANSCRIPT"] as const)
    : (["AUDIO", "IMAGE", "RICH_TEXT", "CHAT", "TABLE"] as const);
  return z
    .object({
      materialKey: z.string(),
      materialType: z.enum(allowedTypes),
      position: countSchema,
      mediaUrl: z
        .string()
        .refine((u) => u.startsWith(prefix) && isUuid(u.slice(prefix.length)))
        .nullable(),
      body: z.record(z.string(), z.unknown()),
    })
    .refine((m) => validateMaterialBody(m.materialType, m.body));
}

const FORBIDDEN_ACTIVE_KEYS = [
  "review",
  "answer",
  "correctOptionId",
  "explanation",
  "answerKey",
];

function makeQuestionSchema(attemptId: string, review: boolean) {
  return z
    .object({
      snapshotId: uuidSchema,
      ordinal: countSchema,
      displayNumber: countSchema,
      groupSnapshotId: nullableUuidSchema,
      partNumber: nullableCountSchema,
      questionKind: questionKindSchema,
      optionDisplay: z.enum(["TEXT", "LABEL_ONLY"]),
      prompt: z.string().nullable(),
      blankKey: z.string().nullable(),
      insertSentence: z.string().nullable(),
      refs: z.array(materialRefSchema),
      materials: z.array(makeMaterialSchema(attemptId, review)).max(100),
      options: z
        .array(
          z.object({
            optionId: uuidSchema,
            label: z.string(),
            body: z.string().nullable(),
          })
        )
        .min(1)
        .max(10),
    })
    .passthrough()
    .refine(
      (q) =>
        (q.optionDisplay !== "LABEL_ONLY" ||
          q.options.every((o) => o.body === null)) &&
        (review || !FORBIDDEN_ACTIVE_KEYS.some((key) => key in q))
    );
}

function makeGroupSchema(attemptId: string, review: boolean) {
  const material = makeMaterialSchema(attemptId, review);
  return z
    .object({
      groupSnapshotId: uuidSchema,
      ordinal: countSchema,
      partNumber: countSchema,
      groupType: z.string(),
      title: z.string().nullable(),
      speakerCount: nullableCountSchema,
      materials: z.array(material).max(100),
      ...(review
        ? {
            reviewMaterials: z
              .array(makeMaterialSchema(attemptId, true))
              .max(100),
          }
        : {}),
    })
    .passthrough()
    .refine((g) => review || !("reviewMaterials" in g));
}

export const resultSummarySchema = z.object({
  totalCount: countSchema,
  correctCount: countSchema,
  wrongCount: countSchema,
  unansweredCount: countSchema,
  accuracyPercent: countSchema,
  listeningCorrect: nullableCountSchema,
  readingCorrect: nullableCountSchema,
  partBreakdown: z.array(
    z.object({
      partNumber: countSchema,
      totalCount: countSchema,
      correctCount: countSchema,
      wrongCount: countSchema,
      unansweredCount: countSchema,
    })
  ),
  submittedAt: dateSchema,
  effectiveFinishedAt: dateSchema,
  submitReason: z.enum(["MANUAL", "TIME_LIMIT"]),
  durationSeconds: countSchema,
});

const savedAnswerSchema = z.object({
  selectedOptionId: nullableUuidSchema,
  version: countSchema,
});

/** Kiểm tra strict cấu trúc bài đang làm: chặn field đáp án/transcript rò rỉ và media ngoài phạm vi. */
export function isActiveAttempt(value: unknown): value is ActiveAttempt {
  const base = z
    .object({
      id: uuidSchema,
      category: categorySchema,
      attemptMode: attemptModeSchema,
      status: statusSchema,
      source: sourceSchema,
      totalCount: countSchema,
      startedAt: dateSchema,
      lastActiveAt: dateSchema,
      deadlineAt: nullableDateSchema,
      serverNow: nullableDateSchema.optional(),
      groups: z.array(z.unknown()),
      questions: z.array(z.unknown()).max(1000),
      savedAnswers: z.record(z.string(), savedAnswerSchema),
    })
    .passthrough()
    .safeParse(value);
  if (
    !base.success ||
    "result" in base.data ||
    base.data.totalCount !== base.data.questions.length
  ) {
    return false;
  }
  const { id } = base.data;
  const groupSchema = makeGroupSchema(id, false);
  const questionSchema = makeQuestionSchema(id, false);
  if (!base.data.groups.every((g) => groupSchema.safeParse(g).success))
    return false;
  for (const item of base.data.questions) {
    const parsed = questionSchema.safeParse(item);
    if (!parsed.success) return false;
    const saved = base.data.savedAnswers[parsed.data.snapshotId];
    if (
      !saved ||
      (saved.selectedOptionId !== null &&
        !parsed.data.options.some((o) => o.optionId === saved.selectedOptionId))
    ) {
      return false;
    }
  }
  return true;
}

const reviewExtraSchema = z.object({
  answer: z.object({
    selectedOptionId: nullableUuidSchema,
    isCorrect: z.boolean(),
  }),
  review: z.object({
    correctOptionId: uuidSchema,
    correctOptionLabel: z.string(),
    explanation: z.string().nullable(),
    evidence: z.array(materialRefSchema),
    optionTranscripts: z.array(
      z.object({
        label: z.string(),
        speaker: z.string().nullable(),
        text: z.string(),
      })
    ),
    promptTranscript: z
      .object({ speaker: z.string().nullable(), text: z.string() })
      .nullable(),
  }),
});

/** Kiểm tra strict kết quả bài đã nộp trước khi hiển thị đáp án và lời giải. */
export function isAttemptResult(value: unknown): value is AttemptResult {
  const base = z
    .object({
      id: uuidSchema,
      category: categorySchema,
      attemptMode: attemptModeSchema,
      status: z.literal("SUBMITTED"),
      source: sourceSchema,
      result: resultSummarySchema,
      groups: z.array(z.unknown()),
      questions: z.array(z.unknown()).max(1000),
    })
    .safeParse(value);
  if (!base.success) return false;
  const { id } = base.data;
  const groupSchema = makeGroupSchema(id, true);
  const questionSchema = makeQuestionSchema(id, true).and(reviewExtraSchema);
  return (
    base.data.groups.every((g) => groupSchema.safeParse(g).success) &&
    base.data.questions.every((q) => questionSchema.safeParse(q).success)
  );
}
