import { test, mock } from "node:test";
import assert from "node:assert/strict";
import {
  fetchPartStatistics,
  fetchPracticeSetAvailability,
  fetchStatisticsOverview,
  fetchStatisticsTrends,
} from "./practice-reports-client.ts";

const SET = "e5000000-0030-4000-8000-000000000001";
const counts = {
  attemptCount: 2,
  questionCount: 10,
  correctCount: 8,
  wrongCount: 2,
  unansweredCount: 0,
  accuracyPercent: 80,
  sampleSize: 10,
  insufficientData: false,
};

test("practice reports client calls overview, parts, trends, and availability endpoints", async () => {
  const original = globalThis.fetch;
  const urls: string[] = [];
  globalThis.fetch = mock.fn(async (input: RequestInfo | URL) => {
    const url = String(input);
    urls.push(url);
    if (url.includes("/availability"))
      return new Response(
        JSON.stringify({ status: "READY", maxQuestionCount: 24 }),
        { status: 200 }
      );
    if (url.includes("/overview"))
      return new Response(
        JSON.stringify({
          view: "allocation",
          totals: counts,
          listening: counts,
          reading: counts,
        }),
        { status: 200 }
      );
    if (url.includes("/parts"))
      return new Response(
        JSON.stringify({
          view: "allocation",
          items: [{ partNumber: 5, ...counts }],
        }),
        { status: 200 }
      );
    return new Response(
      JSON.stringify({
        view: "allocation",
        granularity: "WEEK",
        points: [{ from: "2026-11-24", to: "2026-11-30", ...counts }],
        comparison: { accuracyDeltaPoints: 5 },
      }),
      { status: 200 }
    );
  });
  try {
    assert.equal((await fetchStatisticsOverview("TOEIC")).ok, true);
    assert.equal((await fetchPartStatistics()).ok, true);
    assert.equal((await fetchStatisticsTrends("WEEK")).ok, true);
    assert.equal((await fetchPracticeSetAvailability(SET)).ok, true);
    assert.deepEqual(urls, [
      "/api/v1/attempts/statistics/overview?category=TOEIC",
      "/api/v1/attempts/statistics/parts?category=TOEIC",
      "/api/v1/attempts/statistics/trends?granularity=WEEK",
      `/api/v1/practice-sets/${SET}/availability`,
    ]);
  } finally {
    globalThis.fetch = original;
  }
});

test("statistics clients add the chosen date range", async () => {
  const original = globalThis.fetch;
  const urls: string[] = [];
  globalThis.fetch = mock.fn(async (input: RequestInfo | URL) => {
    urls.push(String(input));
    return new Response("{}", { status: 200 });
  });
  const range = { from: "2026-11-01", to: "2026-11-30" };
  try {
    await fetchStatisticsOverview(undefined, undefined, range);
    await fetchStatisticsOverview("GRAMMAR", undefined, range);
    await fetchPartStatistics(undefined, range);
    await fetchStatisticsTrends("DAY", undefined, range);
    assert.deepEqual(urls, [
      "/api/v1/attempts/statistics/overview?from=2026-11-01&to=2026-11-30",
      "/api/v1/attempts/statistics/overview?category=GRAMMAR&from=2026-11-01&to=2026-11-30",
      "/api/v1/attempts/statistics/parts?category=TOEIC&from=2026-11-01&to=2026-11-30",
      "/api/v1/attempts/statistics/trends?granularity=DAY&from=2026-11-01&to=2026-11-30",
    ]);
  } finally {
    globalThis.fetch = original;
  }
});
