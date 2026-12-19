import { z } from "zod";

export const GRAMMAR_DIFFICULTIES = [
  "BASIC",
  "INTERMEDIATE",
  "ADVANCED",
] as const;

export interface TopicFilters {
  q?: string;
  difficulty?: string;
}

const nullableStringSchema = z.string().nullable();
const nullableFiniteNumberSchema = z.number().finite().nullable();

export interface GrammarTopic {
  id: string;
  slug: string;
  name: string;
  description: string | null;
  difficulty: string | null;
  sortOrder: number;
}

export const grammarTopicSchema = z.object({
  id: z.string(),
  slug: z.string(),
  name: z.string(),
  description: nullableStringSchema,
  difficulty: nullableStringSchema,
  sortOrder: z.number(),
});

export interface LessonSummary {
  id: string;
  title: string;
  sortOrder: number;
  estimatedMinutes: number | null;
}

export const lessonSummarySchema = z.object({
  id: z.string(),
  title: z.string(),
  sortOrder: z.number(),
  estimatedMinutes: nullableFiniteNumberSchema,
});

export type LessonBlock =
  | { type: "heading" | "paragraph" | "note"; text: string }
  | { type: "example"; example_en: string; example_vi?: string | null }
  | { type: "table"; rows: string[][] };

export const lessonBlockSchema: z.ZodType<LessonBlock> = z.union([
  z.object({
    type: z.enum(["heading", "paragraph", "note"]),
    text: z.string(),
  }),
  z.object({
    type: z.literal("example"),
    example_en: z.string(),
    example_vi: z.union([z.string(), z.null()]).optional(),
  }),
  z.object({
    type: z.literal("table"),
    rows: z.array(z.array(z.string()).max(20)).max(100),
  }),
]);

export interface GrammarLesson {
  id: string;
  topicId: string;
  title: string;
  estimatedMinutes: number | null;
  body: { blocks: LessonBlock[] };
}

export const grammarLessonSchema = z.object({
  id: z.string(),
  topicId: z.string(),
  title: z.string(),
  estimatedMinutes: nullableFiniteNumberSchema,
  body: z.object({
    blocks: z.array(lessonBlockSchema).max(100),
  }),
});

export function isLesson(value: unknown): value is GrammarLesson {
  return grammarLessonSchema.safeParse(value).success;
}

export interface LessonProgress {
  lessonId: string;
  state: "IN_PROGRESS" | "COMPLETED";
  completedAt: string | null;
  lastCompletedRevisionId: string | null;
}

export const lessonProgressSchema = z.object({
  lessonId: z.string(),
  state: z.enum(["IN_PROGRESS", "COMPLETED"]),
  completedAt: nullableStringSchema,
  lastCompletedRevisionId: nullableStringSchema,
});

export interface TopicProgress {
  topicId: string;
  name: string;
  completedLessonCount: number;
  totalLessonCount: number;
  hasUpdate: boolean;
}

export const topicProgressSchema = z.object({
  topicId: z.string(),
  name: z.string(),
  completedLessonCount: z.number(),
  totalLessonCount: z.number(),
  hasUpdate: z.boolean(),
});

export interface TopicExercisesSummary {
  topicId: string;
  availableQuestions: number;
}

export const topicExercisesSummarySchema = z.object({
  topicId: z.string(),
  availableQuestions: z.number().min(0),
});
