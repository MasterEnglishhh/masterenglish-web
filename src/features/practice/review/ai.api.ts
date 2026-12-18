import { z } from "zod";
import { isUuid } from "@/lib/http/api-validation";
import { requestJson } from "@/lib/http/http";
import { toApiResult, type ApiResult } from "@/lib/http/result";

export type AiIntent =
  "EXPLAIN_MISTAKE" | "EXPLAIN_CORRECT" | "EXPLAIN_OPTIONS" | "EXPLAIN_CONCEPT";
export interface ExplainBody {
  attemptId: string;
  snapshotId: string;
  intent: AiIntent;
  language: "vi";
}
export interface AiStatus {
  enabled: boolean;
  remainingRequests: number;
  dailyRequestLimit: number;
}
export interface AiResource {
  id: string;
  title: string;
}
export interface TutorAnswer {
  summary: string;
  mistakeAnalysis: string;
  correctAnswerReason: string;
  optionAnalysis: { label: string; reason: string }[];
  keyConcepts: { name: string; explanation: string; example: string | null }[];
  evidenceReferences: { materialKey: string; anchor: string | null }[];
  learningTip: string;
  limitations: string[];
}
export type TutorStatus =
  "RESERVED" | "PROCESSING" | "SUCCEEDED" | "FAILED" | "UNCERTAIN";
export interface TutorResult {
  id: string;
  status: TutorStatus;
  answer: TutorAnswer | null;
  errorCode: string | null;
  relatedLessons: AiResource[];
  relatedDecks: AiResource[];
}

/** Lịch hỏi lại khi backend trả 202: 1, 2, 4, 8, 15 giây rồi dừng. */
export const AI_POLL_DELAYS_MS = [1000, 2000, 4000, 8000, 15000];

const uuidSchema = z.string().refine(isUuid);
const aiResourceSchema = z.object({ id: uuidSchema, title: z.string() });
const tutorAnswerSchema = z.object({
  summary: z.string(),
  mistakeAnalysis: z.string(),
  correctAnswerReason: z.string(),
  learningTip: z.string(),
  optionAnalysis: z.array(z.object({ label: z.string(), reason: z.string() })),
  keyConcepts: z.array(
    z.object({
      name: z.string(),
      explanation: z.string(),
      example: z.string().nullable().optional(),
    })
  ),
  evidenceReferences: z.array(
    z.object({
      materialKey: z.string(),
      anchor: z.string().nullable().optional(),
    })
  ),
  limitations: z.array(z.string()),
});

const tutorResultSchema = z
  .object({
    id: uuidSchema,
    status: z.enum([
      "RESERVED",
      "PROCESSING",
      "SUCCEEDED",
      "FAILED",
      "UNCERTAIN",
    ]),
    answer: tutorAnswerSchema.nullable(),
    errorCode: z.string().nullable().optional(),
    relatedLessons: z.array(aiResourceSchema),
    relatedDecks: z.array(aiResourceSchema),
  })
  .refine((v) => v.status !== "SUCCEEDED" || v.answer !== null);

const aiStatusSchema = z.object({
  enabled: z.boolean(),
  remainingRequests: z.number(),
  dailyRequestLimit: z.number(),
});

export function isTutorResult(v: unknown): v is TutorResult {
  return tutorResultSchema.safeParse(v).success;
}

// Cùng câu và cùng intent dùng lại một khóa, để thử lại không tạo lượt mới; xóa khi thất bại để lần sau tạo yêu cầu mới.
const keys = new Map<string, string>();

function tupleKey(body: ExplainBody): string {
  return `${body.attemptId}:${body.snapshotId}:${body.intent}`;
}

export function idempotencyKeyFor(body: ExplainBody): string {
  const tuple = tupleKey(body);
  let key = keys.get(tuple);
  if (!key) {
    key = crypto.randomUUID();
    keys.set(tuple, key);
  }
  return key;
}

export function clearIdempotencyKey(body: ExplainBody): void {
  keys.delete(tupleKey(body));
}

export async function fetchAiStatus(): Promise<ApiResult<AiStatus>> {
  const outcome = await requestJson<AiStatus>("/api/v1/ai/status", {
    validate: (v) => aiStatusSchema.safeParse(v).success,
  });
  return toApiResult(outcome);
}

export async function explainQuestion(
  body: ExplainBody,
  idempotencyKey: string
): Promise<ApiResult<TutorResult>> {
  const outcome = await requestJson<TutorResult>(
    "/api/v1/ai/explain-question",
    {
      method: "POST",
      body,
      headers: { "Idempotency-Key": idempotencyKey },
      validate: isTutorResult,
    }
  );
  if (!outcome.ok || outcome.data.status === "FAILED") {
    clearIdempotencyKey(body);
  }
  return toApiResult(outcome);
}

export async function fetchAiRequest(
  id: string,
  signal?: AbortSignal
): Promise<ApiResult<TutorResult>> {
  const outcome = await requestJson<TutorResult>(
    `/api/v1/ai/requests/${encodeURIComponent(id)}`,
    { signal, validate: isTutorResult }
  );
  return toApiResult(outcome);
}

export async function sendAiFeedback(input: {
  requestId: string;
  helpful: boolean;
}): Promise<ApiResult<void>> {
  const outcome = await requestJson<void>("/api/v1/ai/feedback", {
    method: "POST",
    body: input,
    validate: () => true,
  });
  return toApiResult(outcome);
}

function sleep(ms: number, signal: AbortSignal): Promise<void> {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(resolve, ms);
    signal.addEventListener(
      "abort",
      () => {
        clearTimeout(timer);
        reject(new DOMException("aborted", "AbortError"));
      },
      { once: true }
    );
  });
}

/**
 * Hỏi lại theo lịch khi còn 202. Trả kết quả khi có 200 hoặc lỗi; trả null
 * khi hết lịch mà vẫn đang xử lý, để giao diện cho người dùng bấm "Xem lại".
 */
export async function pollAiRequest(
  id: string,
  signal: AbortSignal,
  delays: number[] = AI_POLL_DELAYS_MS
): Promise<ApiResult<TutorResult> | null> {
  for (const delay of delays) {
    await sleep(delay, signal);
    const outcome = await requestJson<TutorResult>(
      `/api/v1/ai/requests/${encodeURIComponent(id)}`,
      { signal, validate: isTutorResult }
    );
    if (!outcome.ok || outcome.status !== 202) {
      return toApiResult(outcome);
    }
  }
  return null;
}
