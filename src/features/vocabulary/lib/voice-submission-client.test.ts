import test, { afterEach } from "node:test";
import assert from "node:assert/strict";
import {
  fetchMyVoiceSubmissions,
  submitVoiceRecording,
} from "./voice-submission-client.ts";

const originalFetch = globalThis.fetch;

afterEach(() => {
  globalThis.fetch = originalFetch;
});

test("submitVoiceRecording sends multipart FormData with CSRF and parses submission", async () => {
  const wordId = "a1000000-0000-4000-8000-000000000001";
  const subId = "b2000000-0000-4000-8000-000000000002";
  let sawForm = false;

  globalThis.fetch = async (input, init) => {
    const url = String(input);
    if (url.endsWith("/api/v1/auth/csrf")) {
      return new Response(
        JSON.stringify({ headerName: "X-XSRF-TOKEN", token: "csrf-ok" }),
        { status: 200, headers: { "Content-Type": "application/json" } }
      );
    }
    assert.equal(url, "/api/v1/vocabulary/voice-submissions");
    assert.equal(init?.method, "POST");
    assert.ok(init?.body instanceof FormData);
    sawForm = true;
    assert.equal(init.body.get("wordId"), wordId);
    assert.equal(init.body.get("durationMs"), "3500");

    return new Response(
      JSON.stringify({
        id: subId,
        wordId,
        lemma: "abandon",
        ipa: "/əˈbændən/",
        standardAudioUrl: null,
        voiceAudioUrl: `/api/v1/vocabulary/voice-submissions/${subId}/audio`,
        mimeType: "audio/webm",
        sizeBytes: 1024,
        durationMs: 3500,
        status: "PENDING",
        feedbackNote: null,
        reviewedAt: null,
        createdAt: "2026-12-12T10:00:00Z",
        updatedAt: "2026-12-12T10:00:00Z",
      }),
      { status: 201, headers: { "Content-Type": "application/json" } }
    );
  };

  const result = await submitVoiceRecording({
    wordId,
    durationMs: 3500,
    blob: new Blob([new Uint8Array([0x1a, 0x45, 0xdf, 0xa3])], {
      type: "audio/webm",
    }),
  });
  assert.equal(sawForm, true);
  assert.equal(result.success, true);
  if (result.success) {
    assert.equal(result.data.id, subId);
    assert.equal(result.data.status, "PENDING");
  }
});

test("fetchMyVoiceSubmissions forwards status and wordId filters", async () => {
  const wordId = "a1000000-0000-4000-8000-000000000001";
  let requestedUrl = "";

  globalThis.fetch = async (input) => {
    requestedUrl = String(input);
    return new Response(
      JSON.stringify({
        items: [],
        page: 0,
        size: 10,
        totalItems: 0,
        totalPages: 0,
        hasNext: false,
      }),
      { status: 200, headers: { "Content-Type": "application/json" } }
    );
  };

  const result = await fetchMyVoiceSubmissions({
    status: "NEEDS_PRACTICE",
    wordId,
    page: 0,
    size: 10,
  });
  assert.equal(result.success, true);
  assert.match(requestedUrl, /status=NEEDS_PRACTICE/);
  assert.match(requestedUrl, new RegExp(`wordId=${wordId}`));
});
