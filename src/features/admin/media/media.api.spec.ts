import { test, vi } from "vitest";
import assert from "node:assert/strict";
import {
  archiveMediaAsset,
  completeMediaUpload,
  fetchMediaAsset,
  fetchMediaAssets,
  fetchMediaUploadStatus,
  mediaFileProblem,
  mediaSizeLimit,
  reserveMediaUpload,
  stageMediaBytes,
  uploadMediaAsset,
} from "./media.api";

const UP = "e5000000-0080-4000-8000-000000000001";
const ASSET = "e5000000-0081-4000-8000-000000000001";
const SHA = "a".repeat(64);

test("media client calls all 6 AdminMediaController endpoints", async () => {
  const original = globalThis.fetch;
  const calls: { method: string; url: string; contentType: string | null }[] =
    [];
  globalThis.fetch = vi.fn(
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
        return new Response(JSON.stringify({ id: ASSET, status: "READY" }), {
          status: 200,
        });
      if (url.endsWith("/bytes"))
        return new Response(
          JSON.stringify({
            uploadRequestId: UP,
            mediaId: ASSET,
            sizeBytes: 3,
            sha256Checksum: SHA,
            status: "STAGED",
          }),
          { status: 200 }
        );
      return new Response(
        JSON.stringify({
          uploadRequestId: UP,
          mediaId: ASSET,
          status: "READY",
          failureCode: null,
        }),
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
      ).ok,
      true
    );
    assert.equal(
      (
        await stageMediaBytes(
          UP,
          new Blob([new Uint8Array([1, 2, 3])], { type: "audio/mpeg" }),
          "audio/mpeg"
        )
      ).ok,
      true
    );
    assert.equal((await completeMediaUpload(UP, true)).ok, true);
    assert.equal((await fetchMediaUploadStatus(UP)).ok, true);
    assert.equal((await fetchMediaAsset(ASSET)).ok, true);
    assert.equal((await archiveMediaAsset(ASSET)).ok, true);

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

test("stageMediaBytes từ chối response theo tên field cũ (stagedSizeBytes)", async () => {
  const original = globalThis.fetch;
  globalThis.fetch = vi.fn(async (input: RequestInfo | URL) => {
    if (String(input).includes("/auth/csrf"))
      return new Response(
        JSON.stringify({ headerName: "X-XSRF-TOKEN", token: "csrf-ok" }),
        { status: 200 }
      );
    return new Response(
      JSON.stringify({
        uploadRequestId: UP,
        stagedSizeBytes: 3,
        status: "STAGED",
      }),
      { status: 200 }
    );
  });
  try {
    assert.equal(
      (await stageMediaBytes(UP, new Blob([new Uint8Array([1])]), "image/png"))
        .ok,
      false
    );
  } finally {
    globalThis.fetch = original;
  }
});

test("mediaSizeLimit: ảnh 5 MiB, âm thanh 20 MiB, loại khác không có giới hạn", () => {
  assert.equal(mediaSizeLimit("image/png"), 5242880);
  assert.equal(mediaSizeLimit("audio/mpeg"), 20971520);
  assert.equal(mediaSizeLimit("text/plain"), null);
  assert.equal(mediaSizeLimit(""), null);
});

test("mediaFileProblem chặn tệp sai loại hoặc quá cỡ trước khi đặt chỗ upload", () => {
  assert.equal(mediaFileProblem({ type: "image/png", size: 5242880 }), null);
  assert.match(
    mediaFileProblem({ type: "image/png", size: 5242881 }) ?? "",
    /5 MiB/
  );
  assert.equal(mediaFileProblem({ type: "audio/mpeg", size: 20971520 }), null);
  assert.match(
    mediaFileProblem({ type: "audio/mpeg", size: 20971521 }) ?? "",
    /20 MiB/
  );
  assert.match(
    mediaFileProblem({ type: "text/plain", size: 10 }) ?? "",
    /ảnh hoặc âm thanh/
  );
});

test("thư viện media gọi đúng trang và từ chối phần tử sai hợp đồng", async () => {
  const original = globalThis.fetch;
  let url = "";
  globalThis.fetch = vi.fn(async (input: RequestInfo | URL) => {
    url = String(input);
    return Response.json({
      items: [{ id: ASSET }],
      page: 0,
      size: 12,
      totalItems: 1,
      totalPages: 1,
      hasNext: false,
    });
  });
  try {
    const result = await fetchMediaAssets();
    assert.equal(url, "/api/v1/admin/media/assets?page=0&size=12");
    assert.equal(result.ok, false);
  } finally {
    globalThis.fetch = original;
  }
});

test("uploadMediaAsset thực hiện đủ 3 bước và trả asset READY", async () => {
  const original = globalThis.fetch;
  const steps: string[] = [];
  globalThis.fetch = vi.fn(async (input: RequestInfo | URL) => {
    const url = String(input);
    if (url.includes("/auth/csrf"))
      return Response.json({ headerName: "X-XSRF-TOKEN", token: "csrf-ok" });
    if (url.endsWith(`/assets/${ASSET}`))
      return Response.json({
        id: ASSET,
        mediaType: "AUDIO",
        originalFilename: "part3.mp3",
        durationMs: 42000,
        status: "READY",
      });
    if (url.endsWith("/bytes"))
      return Response.json({
        uploadRequestId: UP,
        mediaId: ASSET,
        sizeBytes: 3,
        sha256Checksum: SHA,
        status: "STAGED",
      });
    return Response.json({
      uploadRequestId: UP,
      mediaId: ASSET,
      status: "READY",
      failureCode: null,
    });
  });
  try {
    const file = new File([new Uint8Array([1, 2, 3])], "part3.mp3", {
      type: "audio/mpeg",
    });
    const wrongType = await uploadMediaAsset(file, { expectedType: "IMAGE" });
    assert.equal(wrongType.ok, false);
    const res = await uploadMediaAsset(file, {
      expectedType: "AUDIO",
      onStep: (label) => steps.push(label),
    });
    assert.equal(res.ok, true);
    if (res.ok) {
      assert.equal(res.data.id, ASSET);
      assert.equal(res.data.durationMs, 42000);
    }
    assert.equal(steps.length, 3);
  } finally {
    globalThis.fetch = original;
  }
});

test("uploadMediaAsset polls when backend returns VERIFYING until READY", async () => {
  let statusPolls = 0;
  let completeUrl = "";
  const original = globalThis.fetch;
  globalThis.fetch = vi.fn(async (input: string | URL | Request) => {
    const url =
      typeof input === "string"
        ? input
        : input instanceof URL
          ? input.href
          : input.url;
    if (url.endsWith("/csrf"))
      return Response.json({ headerName: "X-XSRF-TOKEN", token: "csrf" });
    if (url.endsWith("/upload-requests"))
      return Response.json({
        uploadRequestId: UP,
        mediaId: ASSET,
        status: "PENDING",
        expiresAt: "2026-12-01T00:05:00Z",
        maxBytes: 20_971_520,
        acceptedMimeTypes: ["audio/mpeg"],
      });
    if (url.endsWith("/bytes"))
      return Response.json({
        uploadRequestId: UP,
        mediaId: ASSET,
        sizeBytes: 3,
        sha256Checksum: SHA,
        status: "STAGED",
      });
    if (url.includes("/complete")) {
      completeUrl = url;
      return Response.json(
        {
          uploadRequestId: UP,
          mediaId: ASSET,
          status: "VERIFYING",
          failureCode: null,
        },
        { status: 202 }
      );
    }
    if (url.endsWith(`/upload-requests/${UP}`)) {
      statusPolls += 1;
      return Response.json({
        uploadRequestId: UP,
        mediaId: ASSET,
        status: statusPolls < 3 ? "VERIFYING" : "READY",
        failureCode: null,
      });
    }
    return Response.json({
      id: ASSET,
      mediaType: "AUDIO",
      originalFilename: "part3.mp3",
      durationMs: 42000,
      status: "READY",
    });
  });
  try {
    const file = new File([new Uint8Array([1, 2, 3])], "part3.mp3", {
      type: "audio/mpeg",
    });
    const res = await uploadMediaAsset(file, {
      expectedType: "AUDIO",
      pollDelayMs: 0,
    });
    assert.equal(res.ok, true);
    assert.match(completeUrl, /\/complete\?sync=false$/);
    assert.equal(statusPolls, 3);
  } finally {
    globalThis.fetch = original;
  }
});
