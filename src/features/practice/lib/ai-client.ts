import { requestJson, type HttpOutcome } from "../../../lib/http/http.ts";
import { isRecord, isUuid } from "../../../lib/http/api-validation.ts";

export type AiIntent =
  | "EXPLAIN_MISTAKE"
  | "EXPLAIN_CORRECT"
  | "EXPLAIN_OPTIONS"
  | "EXPLAIN_CONCEPT";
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
export type TutorStatus = "RESERVED" | "PROCESSING" | "SUCCEEDED" | "FAILED" | "UNCERTAIN";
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

const STATUSES: readonly string[] = ["RESERVED", "PROCESSING", "SUCCEEDED", "FAILED", "UNCERTAIN"];
const text = (v: unknown) => typeof v === "string";
const nullableText = (v: unknown) => v === null || v === undefined || typeof v === "string";
const resources = (v: unknown) =>
  Array.isArray(v) && v.every((r) => isRecord(r) && isUuid(r.id) && text(r.title));
const answer = (v: unknown): v is TutorAnswer =>
  isRecord(v) &&
  text(v.summary) &&
  text(v.mistakeAnalysis) &&
  text(v.correctAnswerReason) &&
  text(v.learningTip) &&
  Array.isArray(v.optionAnalysis) &&
  v.optionAnalysis.every((o) => isRecord(o) && text(o.label) && text(o.reason)) &&
  Array.isArray(v.keyConcepts) &&
  v.keyConcepts.every(
    (c) => isRecord(c) && text(c.name) && text(c.explanation) && nullableText(c.example)
  ) &&
  Array.isArray(v.evidenceReferences) &&
  v.evidenceReferences.every(
    (e) => isRecord(e) && text(e.materialKey) && nullableText(e.anchor)
  ) &&
  Array.isArray(v.limitations) &&
  v.limitations.every(text);

export function isTutorResult(v: unknown): v is TutorResult {
  return (
    isRecord(v) &&
    isUuid(v.id) &&
    typeof v.status === "string" &&
    STATUSES.includes(v.status) &&
    (v.status !== "SUCCEEDED" || answer(v.answer)) &&
    nullableText(v.errorCode) &&
    resources(v.relatedLessons) &&
    resources(v.relatedDecks)
  );
}

const isAiStatus = (v: unknown): v is AiStatus =>
  isRecord(v) &&
  typeof v.enabled === "boolean" &&
  typeof v.remainingRequests === "number" &&
  typeof v.dailyRequestLimit === "number";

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

export function fetchAiStatus(): Promise<HttpOutcome<AiStatus>> {
  return requestJson<AiStatus>("/api/v1/ai/status", { validate: isAiStatus });
}

export async function explainQuestion(
  body: ExplainBody,
  idempotencyKey: string
): Promise<HttpOutcome<TutorResult>> {
  const res = await requestJson<TutorResult>("/api/v1/ai/explain-question", {
    method: "POST",
    body,
    headers: { "Idempotency-Key": idempotencyKey },
    validate: isTutorResult,
  });
  if (!res.ok || res.data.status === "FAILED") {
    clearIdempotencyKey(body);
  }
  return res;
}

export function fetchAiRequest(id: string, signal?: AbortSignal): Promise<HttpOutcome<TutorResult>> {
  return requestJson<TutorResult>(`/api/v1/ai/requests/${encodeURIComponent(id)}`, {
    signal,
    validate: isTutorResult,
  });
}

export function sendAiFeedback(input: { requestId: string; helpful: boolean }) {
  return requestJson<void>("/api/v1/ai/feedback", {
    method: "POST",
    body: input,
    validate: () => true,
  });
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
): Promise<HttpOutcome<TutorResult> | null> {
  for (const delay of delays) {
    await sleep(delay, signal);
    const outcome = await fetchAiRequest(id, signal);
    if (!outcome.ok || outcome.status !== 202) return outcome;
  }
  return null;
}
