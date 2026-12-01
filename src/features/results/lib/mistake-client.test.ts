import { test, mock } from "node:test";
import assert from "node:assert/strict";
import { fetchMistakes } from "./mistake-client.ts";

const ID = "e5000000-0070-4000-8000-000000000001";

test("mistake client calls GET /api/v1/learning/mistakes with filters", async () => {
  const original = globalThis.fetch;
  const urls: string[] = [];
  globalThis.fetch = mock.fn(async (input: RequestInfo | URL) => {
    urls.push(String(input));
    return new Response(
      JSON.stringify({
        items: [
          {
            id: ID,
            questionId: ID,
            category: "TOEIC",
            partNumber: 5,
            topicIds: [],
            displayNumber: 1,
            prompt: "Sample prompt",
            status: "OPEN",
            wrongCount: 2,
            consecutiveCorrectCount: 0,
            sourceAttemptId: ID,
            sourceSnapshotId: ID,
            lastWrongAt: "2026-12-01T00:00:00Z",
            lastEvaluatedAt: null,
            resolvedAt: null,
            canPractice: true,
            unavailableReason: null,
          },
        ],
        page: 0,
        size: 12,
        totalItems: 1,
        totalPages: 1,
        hasNext: false,
      }),
      { status: 200 }
    );
  });
  try {
    const res = await fetchMistakes({ category: "TOEIC", status: "OPEN", page: 0 });
    assert.equal(res.ok, true);
    assert.deepEqual(urls, [
      "/api/v1/learning/mistakes?page=0&size=12&category=TOEIC&status=OPEN",
    ]);
  } finally {
    globalThis.fetch = original;
  }
});
