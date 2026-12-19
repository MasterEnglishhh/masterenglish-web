import { test, vi } from "vitest";
import assert from "node:assert/strict";
import { fetchPracticeSets } from "./practice.api";

const DECK = "e5000000-0110-4000-8000-000000000001";

function captureCatalogUrls() {
  const original = globalThis.fetch;
  const urls: string[] = [];
  globalThis.fetch = vi.fn(async (input: RequestInfo | URL) => {
    urls.push(String(input));
    return new Response(
      JSON.stringify({
        items: [],
        page: 0,
        size: 12,
        totalItems: 0,
        totalPages: 0,
        hasNext: false,
      }),
      { status: 200 }
    );
  });
  return { urls, restore: () => (globalThis.fetch = original) };
}

test("fetchPracticeSets gửi cả category VOCABULARY và deckId của bộ thẻ", async () => {
  const capture = captureCatalogUrls();
  try {
    assert.equal(
      (await fetchPracticeSets({ category: "VOCABULARY", deckId: DECK })).ok,
      true
    );
    assert.deepEqual(capture.urls, [
      `/api/v1/practice-sets?category=VOCABULARY&page=0&size=12&deckId=${DECK}`,
    ]);
  } finally {
    capture.restore();
  }
});

test("fetchPracticeSets không truyền gì vẫn gửi category=TOEIC và không có deckId", async () => {
  const capture = captureCatalogUrls();
  try {
    assert.equal((await fetchPracticeSets({})).ok, true);
    assert.deepEqual(capture.urls, [
      "/api/v1/practice-sets?category=TOEIC&page=0&size=12",
    ]);
  } finally {
    capture.restore();
  }
});

test("fetchPracticeSets từ chối deckId không phải UUID mà không gọi mạng", async () => {
  const capture = captureCatalogUrls();
  try {
    assert.equal(
      (
        await fetchPracticeSets({
          category: "VOCABULARY",
          deckId: "không-phải-uuid",
        })
      ).ok,
      false
    );
    assert.deepEqual(capture.urls, []);
  } finally {
    capture.restore();
  }
});
