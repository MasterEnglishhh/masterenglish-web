import { z } from "zod";
import type { StartAttemptInput } from "@/features/practice";

export const mistakeItemSchema = z.object({
  id: z.string().uuid(),
  questionId: z.string().uuid(),
  category: z.string(),
  partNumber: z
    .number()
    .nullable()
    .optional()
    .transform((v) => v ?? null),
  topicIds: z.array(z.string()).optional().default([]),
  displayNumber: z.number().optional().default(1),
  prompt: z
    .string()
    .nullable()
    .optional()
    .transform((v) => v ?? null),
  status: z.string(),
  wrongCount: z.number(),
  consecutiveCorrectCount: z.number().optional().default(0),
  sourceAttemptId: z.string().uuid(),
  sourceSnapshotId: z.string().uuid().optional().default(""),
  lastWrongAt: z.string().optional().default(""),
  lastEvaluatedAt: z
    .string()
    .nullable()
    .optional()
    .transform((v) => v ?? null),
  resolvedAt: z
    .string()
    .nullable()
    .optional()
    .transform((v) => v ?? null),
  canPractice: z.boolean(),
  unavailableReason: z
    .string()
    .nullable()
    .optional()
    .transform((v) => v ?? null),
});

export const mistakePageSchema = z.object({
  items: z.array(mistakeItemSchema),
  page: z.number().int().min(0),
  size: z.number().int().min(1),
  totalItems: z.number().int().min(0),
  totalPages: z.number().int().min(0),
  hasNext: z.boolean(),
});

export type MistakeItem = z.infer<typeof mistakeItemSchema>;

const MAX_RETRY_MISTAKES = 100;

/** Gom câu sai còn luyện được của một phân hệ thành lượt MISTAKES; null nếu không còn câu nào. */
export function mistakeRetryInput(
  items: MistakeItem[],
  category: string
): StartAttemptInput | null {
  const mistakeIds = items
    .filter(
      (m) => m.category === category && m.status !== "RESOLVED" && m.canPractice
    )
    .slice(0, MAX_RETRY_MISTAKES)
    .map((m) => m.id);
  return mistakeIds.length
    ? { source: { type: "MISTAKES", mistakeIds } }
    : null;
}
