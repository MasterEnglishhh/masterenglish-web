import { z } from "zod";
import { isUuid } from "@/lib/http/api-validation";
import { requestJson } from "@/lib/http/http";
import { toApiResult, type ApiResult } from "@/lib/http/result";

export interface StatisticsCounts {
  attemptCount: number;
  questionCount: number;
  correctCount: number;
  wrongCount: number;
  unansweredCount: number;
  accuracyPercent: number | null;
  sampleSize: number;
  insufficientData: boolean;
}

export interface StatisticsOverview {
  view: string;
  totals: StatisticsCounts;
  listening: StatisticsCounts;
  reading: StatisticsCounts;
}

export interface PartStatisticItem extends StatisticsCounts {
  partNumber: number;
}

export interface PartStatistics {
  view: string;
  items: PartStatisticItem[];
}

export interface StatisticsTrendPoint extends StatisticsCounts {
  from: string;
  to: string;
}

export interface StatisticsTrends {
  view: string;
  granularity: string;
  points: StatisticsTrendPoint[];
}

export type AvailabilityStatus =
  "READY" | "NOT_SELECTABLE" | "DECK_NOT_STUDIED" | "NO_ELIGIBLE_QUESTIONS";

export interface PracticeSetAvailability {
  status: AvailabilityStatus;
  maxQuestionCount: number;
}

export interface DateRange {
  from: string;
  to: string;
}

const finiteNonNegative = z
  .number()
  .refine((v) => Number.isFinite(v) && v >= 0);

const countsSchema = z.object({
  attemptCount: finiteNonNegative,
  questionCount: finiteNonNegative,
  correctCount: finiteNonNegative,
  wrongCount: finiteNonNegative,
  unansweredCount: finiteNonNegative,
  accuracyPercent: finiteNonNegative.nullable(),
  sampleSize: finiteNonNegative,
  insufficientData: z.boolean(),
});

const overviewSchema = z.object({
  view: z.string(),
  totals: countsSchema,
  listening: countsSchema,
  reading: countsSchema,
});

const partsSchema = z.object({
  view: z.string(),
  items: z.array(countsSchema.extend({ partNumber: finiteNonNegative })),
});

const trendsSchema = z.object({
  view: z.string(),
  granularity: z.string(),
  points: z.array(countsSchema.extend({ from: z.string(), to: z.string() })),
});

const availabilitySchema = z.object({
  status: z.enum([
    "READY",
    "NOT_SELECTABLE",
    "DECK_NOT_STUDIED",
    "NO_ELIGIBLE_QUESTIONS",
  ]),
  maxQuestionCount: finiteNonNegative,
});

const reportUrl = (
  report: string,
  params: Record<string, string>,
  range?: DateRange
) => {
  const query = new URLSearchParams({ ...params, ...range }).toString();
  return `/api/v1/attempts/statistics/${report}${query ? `?${query}` : ""}`;
};

export async function fetchStatisticsOverview(
  category?: string,
  signal?: AbortSignal,
  range?: DateRange
): Promise<ApiResult<StatisticsOverview>> {
  const outcome = await requestJson<StatisticsOverview>(
    reportUrl("overview", category ? { category } : {}, range),
    { signal, validate: (v) => overviewSchema.safeParse(v).success }
  );
  return toApiResult(outcome);
}

export async function fetchPartStatistics(
  signal?: AbortSignal,
  range?: DateRange
): Promise<ApiResult<PartStatistics>> {
  const outcome = await requestJson<PartStatistics>(
    reportUrl("parts", { category: "TOEIC" }, range),
    { signal, validate: (v) => partsSchema.safeParse(v).success }
  );
  return toApiResult(outcome);
}

export async function fetchStatisticsTrends(
  granularity: "DAY" | "WEEK" = "WEEK",
  signal?: AbortSignal,
  range?: DateRange
): Promise<ApiResult<StatisticsTrends>> {
  const outcome = await requestJson<StatisticsTrends>(
    reportUrl("trends", { granularity }, range),
    { signal, validate: (v) => trendsSchema.safeParse(v).success }
  );
  return toApiResult(outcome);
}

export async function fetchPracticeSetAvailability(
  practiceSetId: string,
  signal?: AbortSignal
): Promise<ApiResult<PracticeSetAvailability>> {
  if (!isUuid(practiceSetId)) {
    return {
      ok: false,
      error: {
        code: "VALIDATION_ERROR",
        message: "Mã bộ đề không hợp lệ.",
        status: 400,
        retryable: false,
      },
    };
  }
  const outcome = await requestJson<PracticeSetAvailability>(
    `/api/v1/practice-sets/${encodeURIComponent(practiceSetId)}/availability`,
    { signal, validate: (v) => availabilitySchema.safeParse(v).success }
  );
  return toApiResult(outcome);
}
