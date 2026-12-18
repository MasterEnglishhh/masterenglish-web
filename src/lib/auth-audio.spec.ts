import assert from "node:assert/strict";
import { afterEach, describe, it, vi } from "vitest";
import { fetchAuthenticatedAudioBlob } from "./auth-audio";

afterEach(() => {
  vi.restoreAllMocks();
});

describe("fetchAuthenticatedAudioBlob", () => {
  it("từ chối đường dẫn ngoài /api/", async () => {
    const res = await fetchAuthenticatedAudioBlob("https://evil.example/a.mp3");
    assert.equal(res.ok, false);
  });

  it("trả blob khi API trả 200 có dữ liệu", async () => {
    vi.spyOn(globalThis, "fetch").mockResolvedValue(
      new Response(new Uint8Array([1, 2, 3]), {
        status: 200,
        headers: { "content-type": "audio/webm" },
      })
    );
    const res = await fetchAuthenticatedAudioBlob(
      "/api/v1/vocabulary/voice-submissions/1/audio"
    );
    assert.equal(res.ok, true);
    if (res.ok) assert.equal(res.blob.size, 3);
  });

  it("trả thông báo lỗi phù hợp khi 403/404", async () => {
    vi.spyOn(globalThis, "fetch").mockResolvedValue(
      new Response(null, { status: 403 })
    );
    const res = await fetchAuthenticatedAudioBlob(
      "/api/v1/vocabulary/voice-submissions/1/audio"
    );
    assert.equal(res.ok, false);
    if (!res.ok) assert.match(res.message, /không có quyền/);
  });
});
