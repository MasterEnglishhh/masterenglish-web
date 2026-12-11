import { afterEach, test } from "vitest";
import assert from "node:assert/strict";
import {
  deactivateAccount,
  fetchActiveSessions,
  revokeAllSessions,
} from "./account-client";

const originalFetch = globalThis.fetch;
const SESSION_ID = "e5000000-0080-4000-8000-000000000001";

afterEach(() => {
  globalThis.fetch = originalFetch;
});

test("fetchActiveSessions validates session array items", async () => {
  globalThis.fetch = async () =>
    new Response(
      JSON.stringify([
        {
          sessionId: SESSION_ID,
          ipAddress: "127.0.0.1",
          userAgent: "Mozilla/5.0",
          createdAt: "2026-12-06T00:00:00Z",
          lastActiveAt: "2026-12-06T01:00:00Z",
          expiresAt: "2026-12-13T00:00:00Z",
          current: true,
        },
      ]),
      { status: 200 }
    );
  const res = await fetchActiveSessions();
  assert.equal(res.success, true);
  if (res.success) {
    assert.equal(res.data.length, 1);
    assert.equal(res.data[0].current, true);
  }
});

test("revokeAllSessions sends includeCurrent with CSRF and handles 204", async () => {
  let sentBody = "";
  globalThis.fetch = async (input, init) => {
    const url = typeof input === "string" ? input : input.toString();
    if (url.includes("/api/v1/auth/csrf")) {
      return new Response(
        JSON.stringify({ headerName: "X-XSRF-TOKEN", token: "tok" }),
        {
          status: 200,
        }
      );
    }
    sentBody = String(init?.body ?? "");
    return new Response(null, { status: 204 });
  };
  const res = await revokeAllSessions(false);
  assert.equal(res.success, true);
  assert.equal(sentBody, JSON.stringify({ includeCurrent: false }));
});

test("deactivateAccount sends DELETE /api/v1/users/me with currentPassword", async () => {
  let sentMethod = "";
  globalThis.fetch = async (input, init) => {
    const url = typeof input === "string" ? input : input.toString();
    if (url.includes("/api/v1/auth/csrf")) {
      return new Response(
        JSON.stringify({ headerName: "X-XSRF-TOKEN", token: "tok" }),
        {
          status: 200,
        }
      );
    }
    sentMethod = init?.method ?? "";
    return new Response(null, { status: 204 });
  };
  const res = await deactivateAccount("CorrectPassword123!");
  assert.equal(res.success, true);
  assert.equal(sentMethod, "DELETE");
});
