import { test } from "node:test";
import assert from "node:assert/strict";
import {
  fetchMediaTicket,
  isSafeMediaUrl,
  mediaTicketPath,
} from "./media-ticket.ts";

test("mediaTicketPath appends /ticket before query string without duplicating", () => {
  assert.equal(
    mediaTicketPath("/api/v1/attempts/a1/media/m1"),
    "/api/v1/attempts/a1/media/m1/ticket"
  );
  assert.equal(
    mediaTicketPath("/api/v1/admin/media/assets/m1/content?v=1"),
    "/api/v1/admin/media/assets/m1/content/ticket?v=1"
  );
  assert.equal(
    mediaTicketPath("/api/v1/attempts/a1/media/m1/ticket?v=1"),
    "/api/v1/attempts/a1/media/m1/ticket?v=1"
  );
});

test("isSafeMediaUrl allows https and local http only", () => {
  assert.equal(isSafeMediaUrl("https://cdn.example.test/file.mp3"), true);
  assert.equal(isSafeMediaUrl("http://127.0.0.1:19000/bucket/file.mp3"), true);
  assert.equal(isSafeMediaUrl("http://localhost:19000/bucket/file.mp3"), true);
  assert.equal(isSafeMediaUrl("http://evil.example.test/file.mp3"), false);
  assert.equal(isSafeMediaUrl("javascript:alert(1)"), false);
});

test("fetchMediaTicket refreshes once on 401 and rejects unsafe URLs", async () => {
  const original = globalThis.fetch;
  const calls: string[] = [];
  let ticketAttempts = 0;

  globalThis.fetch = async (input) => {
    const url = String(input);
    calls.push(url);
    if (url.endsWith("/api/v1/users/me")) {
      return Response.json(
        { code: "UNAUTHENTICATED", detail: "Expired" },
        { status: 401 }
      );
    }
    if (url.endsWith("/api/v1/auth/csrf")) {
      return Response.json({ headerName: "X-XSRF-TOKEN", token: "csrf-ok" });
    }
    if (url.endsWith("/api/v1/auth/refresh")) {
      return Response.json({ message: "refreshed" });
    }
    if (url.endsWith("/ticket")) {
      ticketAttempts += 1;
      if (ticketAttempts === 1) {
        return Response.json(
          { code: "UNAUTHENTICATED", detail: "Expired" },
          { status: 401 }
        );
      }
      return Response.json({ url: "https://r2.example.test/signed.mp3" });
    }
    return new Response(null, { status: 404 });
  };

  try {
    const ok = await fetchMediaTicket("/api/v1/attempts/a1/media/m1");
    assert.equal(ok.ok, true, JSON.stringify({ ok, calls }));
    if (ok.ok) {
      assert.equal(ok.data.url, "https://r2.example.test/signed.mp3");
    }
    assert.equal(calls.includes("/api/v1/auth/refresh"), true);

    globalThis.fetch = async () =>
      Response.json({ url: "http://evil.example.test/signed.mp3" });
    const bad = await fetchMediaTicket("/api/v1/attempts/a1/media/m1");
    assert.equal(bad.ok, false);
    if (!bad.ok) {
      assert.equal(bad.problem?.code, "INVALID_RESPONSE");
    }
  } finally {
    globalThis.fetch = original;
  }
});
