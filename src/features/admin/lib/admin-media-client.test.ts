import { test, mock } from "node:test";
import assert from "node:assert/strict";
import {
  archiveMediaAsset,
  completeMediaUpload,
  fetchMediaAsset,
  fetchMediaUploadStatus,
  reserveMediaUpload,
  stageMediaBytes,
} from "./admin-media-client.ts";

const UP = "e5000000-0080-4000-8000-000000000001";
const ASSET = "e5000000-0081-4000-8000-000000000001";

test("media client calls all 6 AdminMediaController endpoints", async () => {
  const original = globalThis.fetch;
  const calls: { method: string; url: string; contentType: string | null }[] = [];
  globalThis.fetch = mock.fn(
    async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = String(input);
      if (url.includes("/auth/csrf"))
        return new Response(
          JSON.stringify({ headerName: "X-XSRF-TOKEN", token: "csrf-ok" }),
          { status: 200 }
        );
      const headers = new Headers(init?.headers);
      calls.push({
        method: init?.method ?? "GET",
        url,
        contentType: headers.get("Content-Type"),
      });
      if (url.includes("/assets/"))
        return new Response(
          JSON.stringify({ id: ASSET, status: "READY" }),
          { status: 200 }
        );
      return new Response(
        JSON.stringify({ uploadRequestId: UP, mediaId: ASSET, status: "READY" }),
        { status: 200 }
      );
    }
  );
  try {
    assert.equal(
      (
        await reserveMediaUpload({
          fileName: "sample.mp3",
          sizeBytes: 128,
          mimeType: "audio/mpeg",
        })
      ).success,
      true
    );
    assert.equal(
      (
        await stageMediaBytes(
          UP,
          new Blob([new Uint8Array([1, 2, 3])], { type: "audio/mpeg" }),
          "audio/mpeg"
        )
      ).success,
      true
    );
    assert.equal((await completeMediaUpload(UP, true)).success, true);
    assert.equal((await fetchMediaUploadStatus(UP)).success, true);
    assert.equal((await fetchMediaAsset(ASSET)).success, true);
    assert.equal((await archiveMediaAsset(ASSET)).success, true);

    assert.equal(calls[1].contentType, "audio/mpeg");
    assert.deepEqual(
      calls.map((c) => `${c.method} ${c.url}`),
      [
        "POST /api/v1/admin/media/upload-requests",
        `PUT /api/v1/admin/media/upload-requests/${UP}/bytes`,
        `POST /api/v1/admin/media/upload-requests/${UP}/complete?sync=true`,
        `GET /api/v1/admin/media/upload-requests/${UP}`,
        `GET /api/v1/admin/media/assets/${ASSET}`,
        `POST /api/v1/admin/media/assets/${ASSET}/archive`,
      ]
    );
  } finally {
    globalThis.fetch = original;
  }
});
