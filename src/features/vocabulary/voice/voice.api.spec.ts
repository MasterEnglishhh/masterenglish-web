import assert from "node:assert/strict";
import { afterEach, describe, it, vi } from "vitest";
import { fetchMyVoiceSubmissions, submitVoiceRecording } from "./voice.api";

const WORD_ID = "a1000000-0000-4000-8000-000000000001";
const SUB_ID = "b2000000-0000-4000-8000-000000000002";

const sampleSubmission = {
  id: SUB_ID,
  wordId: WORD_ID,
  lemma: "abandon",
  ipa: "/əˈbændən/",
  standardAudioUrl: null,
  voiceAudioUrl: `/api/v1/vocabulary/voice-submissions/${SUB_ID}/audio`,
  mimeType: "audio/webm",
  sizeBytes: 1200,
  durationMs: 2400,
  status: "PENDING",
  feedbackNote: null,
  reviewedAt: null,
  createdAt: "2026-12-12T10:00:00Z",
  updatedAt: "2026-12-12T10:00:00Z",
};

afterEach(() => {
  vi.restoreAllMocks();
});

describe("voice.api", () => {
  it("gửi bài thu âm multipart và trả ApiResult ok", async () => {
    vi.spyOn(globalThis, "fetch").mockImplementation(async (input) => {
      if (String(input).includes("/api/v1/auth/csrf")) {
        return new Response(
          JSON.stringify({ headerName: "X-XSRF-TOKEN", token: "csrf-test" }),
          { status: 200, headers: { "content-type": "application/json" } }
        );
      }
      return new Response(JSON.stringify(sampleSubmission), {
        status: 201,
        headers: { "content-type": "application/json" },
      });
    });
    const res = await submitVoiceRecording({
      wordId: WORD_ID,
      durationMs: 2400,
      blob: new Blob(["abc"], { type: "audio/webm" }),
    });
    assert.equal(res.ok, true);
    if (res.ok) assert.equal(res.data.id, SUB_ID);
  });

  it("lấy danh sách bài thu âm có phân trang", async () => {
    vi.spyOn(globalThis, "fetch").mockResolvedValue(
      new Response(
        JSON.stringify({
          items: [sampleSubmission],
          page: 0,
          size: 10,
          totalItems: 1,
          totalPages: 1,
          hasNext: false,
        }),
        { status: 200, headers: { "content-type": "application/json" } }
      )
    );
    const res = await fetchMyVoiceSubmissions({ status: "PENDING" });
    assert.equal(res.ok, true);
    if (res.ok) assert.equal(res.data.items.length, 1);
  });
});
