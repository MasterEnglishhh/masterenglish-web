import assert from "node:assert/strict";
import { afterEach, describe, it, vi } from "vitest";
import {
  fetchAdminVoiceReviews,
  gradeAdminVoiceReview,
} from "./voice-reviews.api";

const SUB_ID = "b2000000-0000-4000-8000-000000000002";
const sampleItem = {
  id: SUB_ID,
  userId: "d4000000-0000-4000-8000-000000000004",
  learnerEmail: "learner@example.com",
  learnerDisplayName: "Học viên",
  wordId: "a1000000-0000-4000-8000-000000000001",
  lemma: "abandon",
  ipa: "/əˈbændən/",
  standardAudioUrl: null,
  voiceAudioUrl: `/api/v1/admin/voice-reviews/${SUB_ID}/audio`,
  mimeType: "audio/webm",
  sizeBytes: 1200,
  durationMs: 2500,
  status: "PENDING",
  feedbackNote: null,
  reviewedBy: null,
  reviewerEmail: null,
  reviewerDisplayName: null,
  reviewedAt: null,
  createdAt: "2026-12-12T10:00:00Z",
  updatedAt: "2026-12-12T10:00:00Z",
};

afterEach(() => {
  vi.restoreAllMocks();
});

describe("voice-reviews.api", () => {
  it("tải hàng đợi chấm phát âm phân trang", async () => {
    vi.spyOn(globalThis, "fetch").mockResolvedValue(
      new Response(
        JSON.stringify({
          items: [sampleItem],
          page: 0,
          size: 15,
          totalItems: 1,
          totalPages: 1,
          hasNext: false,
        }),
        { status: 200, headers: { "content-type": "application/json" } }
      )
    );
    const res = await fetchAdminVoiceReviews({ status: "PENDING" });
    assert.equal(res.ok, true);
    if (res.ok) assert.equal(res.data.items[0].id, SUB_ID);
  });

  it("trả thông báo xung đột khi 409 Conflict", async () => {
    vi.spyOn(globalThis, "fetch").mockImplementation(async (input) => {
      if (String(input).includes("/api/v1/auth/csrf")) {
        return new Response(
          JSON.stringify({ headerName: "X-XSRF-TOKEN", token: "csrf-test" }),
          { status: 200, headers: { "content-type": "application/json" } }
        );
      }
      return new Response(JSON.stringify({ title: "Conflict" }), {
        status: 409,
        headers: { "content-type": "application/problem+json" },
      });
    });
    const res = await gradeAdminVoiceReview({
      id: SUB_ID,
      decision: "PASS",
      expectedUpdatedAt: "2026-12-12T10:00:00Z",
    });
    assert.equal(res.ok, false);
    if (!res.ok) assert.match(res.error.message, /cập nhật/);
  });
});
