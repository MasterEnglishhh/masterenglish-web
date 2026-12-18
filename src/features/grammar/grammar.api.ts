import { isPageResponse, isUuid } from "@/lib/http/api-validation";
import { requestJson, type PageResponse } from "@/lib/http/http";
import { toApiResult, type ApiResult } from "@/lib/http/result";
import {
  grammarLessonSchema,
  grammarTopicSchema,
  lessonProgressSchema,
  lessonSummarySchema,
  topicExercisesSummarySchema,
  topicProgressSchema,
  type GrammarLesson,
  type GrammarTopic,
  type LessonProgress,
  type LessonSummary,
  type TopicExercisesSummary,
  type TopicFilters,
  type TopicProgress,
} from "./grammar.model";

export {
  GRAMMAR_DIFFICULTIES,
  isLesson,
  type GrammarLesson,
  type GrammarTopic,
  type LessonBlock,
  type LessonProgress,
  type LessonSummary,
  type TopicExercisesSummary,
  type TopicFilters,
  type TopicProgress,
} from "./grammar.model";

const GRAMMAR_RESULT_OPTIONS = {
  fallback5xxMessage: "Dịch vụ ngữ pháp tạm gián đoạn. Vui lòng thử lại sau.",
};

function badId<T>(): Promise<ApiResult<T>> {
  return Promise.resolve({
    ok: false,
    error: {
      code: "VALIDATION_ERROR",
      message: "Mã nội dung trong đường dẫn không hợp lệ.",
      status: 400,
      retryable: false,
    },
  });
}

export async function fetchTopics(
  page = 0,
  signal?: AbortSignal,
  filters: TopicFilters = {}
): Promise<ApiResult<PageResponse<GrammarTopic>>> {
  const params = new URLSearchParams({ page: String(page), size: "12" });
  const q = filters.q?.trim();
  if (q) params.set("q", q.slice(0, 200));
  if (filters.difficulty) params.set("difficulty", filters.difficulty);
  const outcome = await requestJson<PageResponse<GrammarTopic>>(
    `/api/v1/grammar/topics?${params}`,
    {
      signal,
      validate: (value): value is PageResponse<GrammarTopic> =>
        isPageResponse(
          value,
          (item): item is GrammarTopic =>
            grammarTopicSchema.safeParse(item).success
        ),
    }
  );
  return toApiResult(outcome, GRAMMAR_RESULT_OPTIONS);
}

export async function fetchLessons(
  topicId: string,
  signal?: AbortSignal
): Promise<ApiResult<LessonSummary[]>> {
  if (!isUuid(topicId)) return badId<LessonSummary[]>();
  const outcome = await requestJson<LessonSummary[]>(
    `/api/v1/grammar/topics/${encodeURIComponent(topicId)}/lessons`,
    {
      signal,
      validate: (value): value is LessonSummary[] =>
        Array.isArray(value) &&
        value.every((item) => lessonSummarySchema.safeParse(item).success),
    }
  );
  return toApiResult(outcome, GRAMMAR_RESULT_OPTIONS);
}

export async function fetchLesson(
  lessonId: string,
  signal?: AbortSignal
): Promise<ApiResult<GrammarLesson>> {
  if (!isUuid(lessonId)) return badId<GrammarLesson>();
  const outcome = await requestJson<GrammarLesson>(
    `/api/v1/grammar/lessons/${encodeURIComponent(lessonId)}`,
    {
      signal,
      validate: (value): value is GrammarLesson =>
        grammarLessonSchema.safeParse(value).success,
    }
  );
  return toApiResult(outcome, GRAMMAR_RESULT_OPTIONS);
}

export async function fetchLessonProgress(
  signal?: AbortSignal
): Promise<ApiResult<LessonProgress[]>> {
  const outcome = await requestJson<LessonProgress[]>(
    "/api/v1/grammar/progress",
    {
      signal,
      validate: (value): value is LessonProgress[] =>
        Array.isArray(value) &&
        value.every((item) => lessonProgressSchema.safeParse(item).success),
    }
  );
  return toApiResult(outcome, GRAMMAR_RESULT_OPTIONS);
}

export async function fetchTopicProgress(
  signal?: AbortSignal
): Promise<ApiResult<TopicProgress[]>> {
  const outcome = await requestJson<TopicProgress[]>(
    "/api/v1/grammar/progress/topics",
    {
      signal,
      validate: (value): value is TopicProgress[] =>
        Array.isArray(value) &&
        value.every((item) => topicProgressSchema.safeParse(item).success),
    }
  );
  return toApiResult(outcome, GRAMMAR_RESULT_OPTIONS);
}

export async function updateLessonProgress(
  lessonId: string,
  state: LessonProgress["state"],
  signal?: AbortSignal
): Promise<ApiResult<LessonProgress>> {
  if (!isUuid(lessonId)) return badId<LessonProgress>();
  const outcome = await requestJson<LessonProgress>(
    `/api/v1/grammar/lessons/${encodeURIComponent(lessonId)}/progress`,
    {
      method: "PUT",
      body: { state },
      signal,
      validate: (value): value is LessonProgress =>
        lessonProgressSchema.safeParse(value).success,
    }
  );
  return toApiResult(outcome, GRAMMAR_RESULT_OPTIONS);
}

export async function fetchExercises(
  topicId: string,
  signal?: AbortSignal
): Promise<ApiResult<TopicExercisesSummary>> {
  if (!isUuid(topicId)) return badId<TopicExercisesSummary>();
  const outcome = await requestJson<TopicExercisesSummary>(
    `/api/v1/grammar/topics/${encodeURIComponent(topicId)}/exercises`,
    {
      signal,
      validate: (value): value is TopicExercisesSummary =>
        topicExercisesSummarySchema.safeParse(value).success,
    }
  );
  return toApiResult(outcome, GRAMMAR_RESULT_OPTIONS);
}
