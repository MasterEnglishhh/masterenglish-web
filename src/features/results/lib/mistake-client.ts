import { requestJson, type HttpOutcome, type PageResponse } from "../../../lib/http.ts";
import { isPageResponse, isRecord, isUuid } from "../../../lib/api-validation.ts";

export interface MistakeItem {
  id: string;
  questionId: string;
  category: string;
  partNumber: number | null;
  topicIds: string[];
  displayNumber: number;
  prompt: string | null;
  status: string;
  wrongCount: number;
  consecutiveCorrectCount: number;
  sourceAttemptId: string;
  sourceSnapshotId: string;
  lastWrongAt: string;
  lastEvaluatedAt: string | null;
  resolvedAt: string | null;
  canPractice: boolean;
  unavailableReason: string | null;
}

const isMistake = (v: unknown): v is MistakeItem =>
  isRecord(v) &&
  isUuid(v.id) &&
  isUuid(v.questionId) &&
  typeof v.category === "string" &&
  typeof v.status === "string" &&
  typeof v.wrongCount === "number" &&
  isUuid(v.sourceAttemptId) &&
  typeof v.canPractice === "boolean";

export function fetchMistakes(
  query: { category?: string; status?: string; page?: number; size?: number } = {},
  signal?: AbortSignal
): Promise<HttpOutcome<PageResponse<MistakeItem>>> {
  const params = new URLSearchParams({
    page: String(query.page ?? 0),
    size: String(query.size ?? 12),
  });
  if (query.category) params.set("category", query.category);
  if (query.status) params.set("status", query.status);
  return requestJson<PageResponse<MistakeItem>>(
    `/api/v1/learning/mistakes?${params}`,
    {
      signal,
      validate: (v) => isPageResponse(v, isMistake),
    }
  );
}
