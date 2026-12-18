import { z } from "zod";
import { isPageResponse, isUuid } from "@/lib/http/api-validation";
import {
  requestJson,
  type HttpOutcome,
  type PageResponse,
} from "@/lib/http/http";
import { toApiResult, type ApiResult } from "@/lib/http/result";
import {
  isActiveAttempt,
  isAttemptResult,
  resultSummarySchema,
} from "../model/attempt-validation.schema";
import {
  attemptHistorySchema,
  countSchema,
  nullableDateSchema,
  practiceSetDetailSchema,
  practiceSetSchema,
  saveAnswerInputSchema,
  startAttemptRequestSchema,
  topicStatisticsSchema,
  type ActiveAttempt,
  type AttemptHistory,
  type AttemptResult,
  type AttemptSubmit,
  type PracticeSet,
  type PracticeSetDetail,
  type SaveAnswerInput,
  type SaveAnswerResponse,
  type StartAttemptInput,
} from "../model/practice.model";

export {
  isActiveAttempt,
  isAttemptResult,
} from "../model/attempt-validation.schema";

function invalid<T>(
  message = "Tham số bài luyện không hợp lệ."
): Promise<ApiResult<T>> {
  return Promise.resolve({
    ok: false,
    error: {
      code: "VALIDATION_ERROR",
      message,
      status: 400,
      retryable: false,
    },
  });
}

export function isUncertain(
  outcome: ApiResult<unknown> | HttpOutcome<unknown>
) {
  if (outcome.ok) return false;
  const status = "error" in outcome ? outcome.error.status : outcome.status;
  return status === 0 || status >= 500 || (status >= 200 && status < 300);
}

export async function startAttempt(
  body: StartAttemptInput,
  key: string
): Promise<ApiResult<ActiveAttempt>> {
  if (!startAttemptRequestSchema.safeParse({ key, body }).success) {
    return invalid<ActiveAttempt>();
  }
  const outcome = await requestJson<ActiveAttempt>("/api/v1/attempts", {
    method: "POST",
    body,
    headers: { "Idempotency-Key": key },
    validate: isActiveAttempt,
  });
  return toApiResult(outcome);
}

export async function fetchAttempt(
  id: string,
  signal?: AbortSignal
): Promise<ApiResult<ActiveAttempt>> {
  if (!isUuid(id)) return invalid<ActiveAttempt>();
  const outcome = await requestJson<ActiveAttempt>(`/api/v1/attempts/${id}`, {
    signal,
    validate: isActiveAttempt,
  });
  return toApiResult(outcome);
}

export async function saveAnswer(
  id: string,
  snapshotId: string,
  body: SaveAnswerInput,
  key: string
): Promise<ApiResult<SaveAnswerResponse>> {
  if (
    !saveAnswerInputSchema.safeParse({
      id,
      snapshotId,
      key,
      selectedOptionId: body.selectedOptionId,
      expectedVersion: body.expectedVersion,
    }).success
  ) {
    return invalid<SaveAnswerResponse>();
  }
  const responseSchema = z.object({
    snapshotId: z.literal(snapshotId),
    selectedOptionId: z.literal(body.selectedOptionId),
    version: z.literal(body.expectedVersion + 1),
    answeredAt: nullableDateSchema,
  });
  const outcome = await requestJson<SaveAnswerResponse>(
    `/api/v1/attempts/${id}/answers/${snapshotId}`,
    {
      method: "PUT",
      body,
      headers: { "Idempotency-Key": key },
      validate: (v) => responseSchema.safeParse(v).success,
    }
  );
  return toApiResult(outcome);
}

export async function submitAttempt(
  id: string
): Promise<ApiResult<AttemptSubmit>> {
  if (!isUuid(id)) return invalid<AttemptSubmit>();
  const submitSchema = z.object({
    attemptId: z.literal(id),
    status: z.literal("SUBMITTED"),
    result: resultSummarySchema,
    resultsUrl: z.literal(`/api/v1/attempts/${id}/results`),
  });
  const outcome = await requestJson<AttemptSubmit>(
    `/api/v1/attempts/${id}/submit`,
    {
      method: "POST",
      validate: (v) => submitSchema.safeParse(v).success,
    }
  );
  return toApiResult(outcome);
}

export async function fetchResults(
  id: string,
  signal?: AbortSignal
): Promise<ApiResult<AttemptResult>> {
  if (!isUuid(id)) return invalid<AttemptResult>();
  const outcome = await requestJson<AttemptResult>(
    `/api/v1/attempts/${id}/results`,
    {
      signal,
      validate: isAttemptResult,
    }
  );
  return toApiResult(outcome);
}

export interface CatalogQuery {
  q?: string;
  partNumber?: string;
  difficulty?: string;
  page?: number;
  category?: "TOEIC" | "VOCABULARY";
  deckId?: string;
}

export async function fetchPracticeSets(
  query: CatalogQuery,
  signal?: AbortSignal
): Promise<ApiResult<PageResponse<PracticeSet>>> {
  if (query.deckId !== undefined && !isUuid(query.deckId)) {
    return invalid<PageResponse<PracticeSet>>();
  }
  const params = new URLSearchParams({
    category: query.category ?? "TOEIC",
    page: String(query.page ?? 0),
    size: "12",
  });
  if (query.deckId) params.set("deckId", query.deckId);
  for (const field of ["q", "partNumber", "difficulty"] as const) {
    if (query[field]) params.set(field, query[field]!.trim());
  }
  const outcome = await requestJson<PageResponse<PracticeSet>>(
    `/api/v1/practice-sets?${params}`,
    {
      signal,
      validate: (v) =>
        isPageResponse(
          v,
          (item): item is PracticeSet =>
            practiceSetSchema.safeParse(item).success
        ),
    }
  );
  return toApiResult(outcome);
}

export async function fetchPracticeSet(
  id: string,
  signal?: AbortSignal
): Promise<ApiResult<PracticeSetDetail>> {
  if (!isUuid(id)) return invalid<PracticeSetDetail>();
  const outcome = await requestJson<PracticeSetDetail>(
    `/api/v1/practice-sets/${id}`,
    {
      signal,
      validate: (v) => practiceSetDetailSchema.safeParse(v).success,
    }
  );
  return toApiResult(outcome);
}

export async function fetchHistory(
  query: {
    category?: string;
    status?: string;
    sourceSetId?: string;
    page: number;
    from?: string;
    to?: string;
  },
  signal?: AbortSignal
): Promise<ApiResult<PageResponse<AttemptHistory>>> {
  if (query.sourceSetId !== undefined && !isUuid(query.sourceSetId)) {
    return invalid<PageResponse<AttemptHistory>>();
  }
  const params = new URLSearchParams({ page: String(query.page), size: "12" });
  if (query.category) params.set("category", query.category);
  if (query.status) params.set("status", query.status);
  if (query.sourceSetId) params.set("sourceSetId", query.sourceSetId);
  if (query.from && query.to) {
    params.set("from", query.from);
    params.set("to", query.to);
  }
  const outcome = await requestJson<PageResponse<AttemptHistory>>(
    `/api/v1/attempts?${params}`,
    {
      signal,
      validate: (v) =>
        isPageResponse(
          v,
          (item): item is AttemptHistory =>
            attemptHistorySchema.safeParse(item).success
        ),
    }
  );
  return toApiResult(outcome);
}

export interface TopicStatItem {
  topicId: string;
  attemptCount: number;
  questionCount: number;
  correctCount: number;
  accuracyPercent: number | null;
  view: "allocation";
}

export async function fetchTopicStatistics(
  signal?: AbortSignal,
  range?: { from: string; to: string }
): Promise<ApiResult<TopicStatItem[]>> {
  const params = new URLSearchParams({
    category: "GRAMMAR",
    view: "allocation",
    ...range,
  });
  const outcome = await requestJson<TopicStatItem[]>(
    `/api/v1/attempts/statistics/topics?${params}`,
    {
      signal,
      validate: (v) => topicStatisticsSchema.safeParse(v).success,
    }
  );
  return toApiResult(outcome);
}

export { countSchema };
