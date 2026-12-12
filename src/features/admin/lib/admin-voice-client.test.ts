import test, { afterEach } from "node:test";
import assert from "node:assert/strict";
import {
  fetchAdminVoiceReviews,
  gradeAdminVoiceReview,
} from "./admin-voice-client.ts";

const originalFetch = globalThis.fetch;

afterEach(() => {
  globalThis.fetch = originalFetch;
});

test("fetchAdminVoiceReviews builds query parameters and parses page response", async () => {
  const id = "c1000000-0000-4000-8000-000000000001";
  const userId = "c2000000-0000-4000-8000-000000000002";
  const wordId = "c3000000-0000-4000-8000-000000000003";
  let requestedUrl = "";

  globalThis.fetch = async (input) => {
    requestedUrl = String(input);
    return new Response(
      JSON.stringify({
        items: [
          {
            id,
            userId,
            learnerEmail: "hocvien@test.com",
            learnerDisplayName: "Học Viên",
            wordId,
            lemma: "abandon",
            ipa: "/əˈbændən/",
            standardAudioUrl: null,
            voiceAudioUrl: `/api/v1/admin/voice-reviews/${id}/audio`,
            mimeType: "audio/webm",
            sizeBytes: 1200,
            durationMs: 3200,
            status: "PENDING",
            feedbackNote: null,
            reviewedBy: null,
            reviewerEmail: null,
            reviewerDisplayName: null,
            reviewedAt: null,
            createdAt: "2026-12-12T10:00:00Z",
            updatedAt: "2026-12-12T10:00:00Z",
          },
        ],
        page: 0,
        size: 15,
        totalItems: 1,
        totalPages: 1,
        hasNext: false,
      }),
      { status: 200, headers: { "Content-Type": "application/json" } }
    );
  };

  const res = await fetchAdminVoiceReviews({
    status: "PENDING",
    q: "abandon",
    page: 0,
    size: 15,
  });
  assert.equal(res.success, true);
  assert.match(requestedUrl, /status=PENDING/);
  assert.match(requestedUrl, /q=abandon/);
});

test("gradeAdminVoiceReview sends PUT with decision and feedbackNote", async () => {
  const id = "c1000000-0000-4000-8000-000000000001";
  const userId = "c2000000-0000-4000-8000-000000000002";
  const wordId = "c3000000-0000-4000-8000-000000000003";
  let sentBody: unknown = null;

  globalThis.fetch = async (input, init) => {
    const url = String(input);
    if (url.endsWith("/api/v1/auth/csrf")) {
      return new Response(
        JSON.stringify({ headerName: "X-XSRF-TOKEN", token: "csrf-ok" }),
        { status: 200, headers: { "Content-Type": "application/json" } }
      );
    }
    assert.equal(url, `/api/v1/admin/voice-reviews/${id}`);
    assert.equal(init?.method, "PUT");
    sentBody = JSON.parse(String(init?.body));
    return new Response(
      JSON.stringify({
        id,
        userId,
        learnerEmail: "hocvien@test.com",
        learnerDisplayName: "Học Viên",
        wordId,
        lemma: "abandon",
        ipa: "/əˈbændən/",
        standardAudioUrl: null,
        voiceAudioUrl: `/api/v1/admin/voice-reviews/${id}/audio`,
        mimeType: "audio/webm",
        sizeBytes: 1200,
        durationMs: 3200,
        status: "PASS",
        feedbackNote: "Phát âm chuẩn",
        reviewedBy: userId,
        reviewerEmail: "giaovien@test.com",
        reviewerDisplayName: "Giáo Viên",
        reviewedAt: "2026-12-12T10:05:00Z",
        createdAt: "2026-12-12T10:00:00Z",
        updatedAt: "2026-12-12T10:05:00Z",
      }),
      { status: 200, headers: { "Content-Type": "application/json" } }
    );
  };

  const res = await gradeAdminVoiceReview(id, {
    decision: "PASS",
    feedbackNote: "  Phát âm chuẩn  ",
    expectedUpdatedAt: "2026-12-12T10:00:00Z",
  });
  assert.deepEqual(sentBody, {
    decision: "PASS",
    feedbackNote: "Phát âm chuẩn",
    expectedUpdatedAt: "2026-12-12T10:00:00Z",
  });
  assert.equal(res.success, true);
  if (res.success) {
    assert.equal(res.data.status, "PASS");
  }
});
