import { requestJson, type HttpOutcome } from "../../../lib/http.ts";
import { isRecord, isUuid } from "../../../lib/api-validation.ts";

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

export interface PartStatisticItem {
  partNumber: number;
  attemptCount: number;
  questionCount: number;
  correctCount: number;
  wrongCount: number;
  unansweredCount: number;
  accuracyPercent: number | null;
  sampleSize: number;
  insufficientData: boolean;
}

export interface PartStatistics {
  view: string;
  items: PartStatisticItem[];
}

export interface TrendPoint {
  from: string;
  to: string;
  attemptCount: number;
  questionCount: number;
  correctCount: number;
  wrongCount: number;
  unansweredCount: number;
  accuracyPercent: number | null;
  sampleSize: number;
  insufficientData: boolean;
}

export interface StatisticsTrends {
  view: string;
  granularity: string;
  points: TrendPoint[];
  comparison?: {
    accuracyDeltaPoints: number | null;
  } | null;
}

export type AvailabilityStatus =
  | "READY"
  | "NOT_SELECTABLE"
  | "DECK_NOT_STUDIED"
  | "NO_ELIGIBLE_QUESTIONS";

export interface PracticeSetAvailability {
  status: AvailabilityStatus;
  maxQuestionCount: number;
}

const num = (v: unknown) =>
  typeof v === "number" && Number.isFinite(v) && v >= 0;
const nullNum = (v: unknown) => v === null || num(v);
const isCounts = (v: unknown): v is StatisticsCounts =>
  isRecord(v) &&
  [
    v.attemptCount,
    v.questionCount,
    v.correctCount,
    v.wrongCount,
    v.unansweredCount,
    v.sampleSize,
  ].every(num) &&
  nullNum(v.accuracyPercent) &&
  typeof v.insufficientData === "boolean";

export function fetchStatisticsOverview(
  category?: string,
  signal?: AbortSignal
): Promise<HttpOutcome<StatisticsOverview>> {
  const qs = category ? `?category=${encodeURIComponent(category)}` : "";
  return requestJson<StatisticsOverview>(
    `/api/v1/attempts/statistics/overview${qs}`,
    {
      signal,
      validate: (v) =>
        isRecord(v) &&
        typeof v.view === "string" &&
        isCounts(v.totals) &&
        isCounts(v.listening) &&
        isCounts(v.reading),
    }
  );
}

export function fetchPartStatistics(
  signal?: AbortSignal
): Promise<HttpOutcome<PartStatistics>> {
  return requestJson<PartStatistics>(
    "/api/v1/attempts/statistics/parts?category=TOEIC",
    {
      signal,
      validate: (v) =>
        isRecord(v) &&
        typeof v.view === "string" &&
        Array.isArray(v.items) &&
        v.items.every(
          (i) =>
            isRecord(i) &&
            num(i.partNumber) &&
            isCounts(i)
        ),
    }
  );
}

export function fetchStatisticsTrends(
  granularity: "DAY" | "WEEK" = "WEEK",
  signal?: AbortSignal
): Promise<HttpOutcome<StatisticsTrends>> {
  return requestJson<StatisticsTrends>(
    `/api/v1/attempts/statistics/trends?granularity=${granularity}`,
    {
      signal,
      validate: (v) =>
        isRecord(v) &&
        typeof v.view === "string" &&
        typeof v.granularity === "string" &&
        Array.isArray(v.points) &&
        v.points.every(
          (p) =>
            isRecord(p) &&
            typeof p.from === "string" &&
            typeof p.to === "string" &&
            isCounts(p)
        ),
    }
  );
}

export function fetchPracticeSetAvailability(
  practiceSetId: string,
  signal?: AbortSignal
): Promise<HttpOutcome<PracticeSetAvailability>> {
  if (!isUuid(practiceSetId)) {
    return Promise.resolve({
      ok: false,
      reason: "http",
      status: 400,
      problem: { code: "VALIDATION_ERROR", detail: "Mã bộ đề không hợp lệ." },
      retryAfterSeconds: null,
    });
  }
  return requestJson<PracticeSetAvailability>(
    `/api/v1/practice-sets/${encodeURIComponent(practiceSetId)}/availability`,
    {
      signal,
      validate: (v) =>
        isRecord(v) &&
        typeof v.status === "string" &&
        [
          "READY",
          "NOT_SELECTABLE",
          "DECK_NOT_STUDIED",
          "NO_ELIGIBLE_QUESTIONS",
        ].includes(v.status) &&
        num(v.maxQuestionCount),
    }
  );
}
