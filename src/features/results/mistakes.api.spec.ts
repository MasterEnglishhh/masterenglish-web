import assert from "node:assert/strict";
import { afterEach, test, vi } from "vitest";
import { fetchMistakes } from "./mistakes.api";

const ID = "e5000000-0070-4000-8000-000000000001";
const originalFetch = globalThis.fetch;

afterEach(() => {
  globalThis.fetch = originalFetch;
});

test("mistake client calls GET /api/v1/learning/mistakes with filters and returns ApiResult", async () => {
  const urls: string[] = [];
  globalThis.fetch = vi.fn(async (input: RequestInfo | URL) => {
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
  const res = await fetchMistakes({
    category: "TOEIC",
    status: "OPEN",
    page: 0,
  });
  assert.equal(res.ok, true);
  assert.deepEqual(urls, [
    "/api/v1/learning/mistakes?page=0&size=12&category=TOEIC&status=OPEN",
  ]);
});

test("mistake client rejects malformed payloads via Zod and hides 5xx internal details", async () => {
  globalThis.fetch = vi.fn(async () =>
    Response.json({
      items: [{ id: "not-a-uuid" }],
      page: 0,
      size: 12,
      totalItems: 1,
      totalPages: 1,
      hasNext: false,
    })
  );
  const invalid = await fetchMistakes();
  assert.equal(invalid.ok, false);
  if (!invalid.ok) {
    assert.equal(invalid.error.code, "INVALID_RESPONSE");
    assert.equal(invalid.error.retryable, true);
  }

  globalThis.fetch = vi.fn(
    async () =>
      new Response(JSON.stringify({ detail: "secret sql stack" }), {
        status: 500,
      })
  );
  const serverErr = await fetchMistakes();
  assert.equal(serverErr.ok, false);
  if (!serverErr.ok) {
    assert.equal(serverErr.error.status, 500);
    assert.doesNotMatch(serverErr.error.message, /secret sql/);
  }
});
