import assert from "node:assert/strict";
import { afterEach, describe, it, vi } from "vitest";
import {
  fetchAiQuotaConfig,
  fetchAiQuotaMetrics,
  fetchAiQuotaPolicy,
  fetchStorageQuota,
  updateAiQuotaPolicy,
  updateFeatureFlag,
} from "./system.api";

interface Call {
  url: string;
  method: string;
  headers: Headers;
  body: unknown;
}

const originalFetch = globalThis.fetch;

afterEach(() => {
  globalThis.fetch = originalFetch;
});

function mockFetch(handler: (call: Call, index: number) => Response) {
  const calls: Call[] = [];
  globalThis.fetch = vi.fn(
    async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = String(input);
      if (url.includes("/auth/csrf")) {
        return new Response(
          JSON.stringify({ headerName: "X-XSRF-TOKEN", token: "test-csrf" }),
          { status: 200 }
        );
      }
      const call: Call = {
        url,
        method: init?.method ?? "GET",
        headers: new Headers(init?.headers),
        body: init?.body ? JSON.parse(String(init.body)) : undefined,
      };
      calls.push(call);
      return handler(call, calls.length - 1);
    }
  );
  return calls;
}

const ok = (body: unknown = {}) =>
  new Response(JSON.stringify(body), { status: 200 });

const aiPolicy = {
  userDailyRequests: 10,
  globalDailyRequests: 1000,
  userDailyTokens: 200000,
  globalDailyTokens: 5000000,
  userDailyCostMicros: 0,
  globalDailyCostMicros: 0,
  userConcurrency: 2,
  globalConcurrency: 20,
};

describe("system.api", () => {
  it("redacts 5xx internal details and marks server failure retryable", async () => {
    mockFetch(
      () =>
        new Response(
          JSON.stringify({
            code: "INTERNAL_ERROR",
            detail: "jdbc password=secret",
            message: "internal host",
          }),
          { status: 500 }
        )
    );

    const result = await fetchStorageQuota();
    assert.equal(result.ok, false);
    if (!result.ok) {
      assert.doesNotMatch(result.error.message, /jdbc|secret|internal host/);
      assert.equal(result.error.retryable, true);
    }
  });

  it("calls /quotas/* endpoints, validates DTOs, and URL-encodes flag key in single path segment", async () => {
    const calls = mockFetch(() => ok({}));

    await fetchStorageQuota();
    await fetchAiQuotaMetrics();
    assert.equal(calls[0].url, "/api/v1/admin/system/quotas/storage");
    assert.equal(calls[1].url, "/api/v1/admin/system/quotas/ai");

    await updateFeatureFlag("ai /flag?x", false);
    assert.equal(
      calls[2].url,
      "/api/v1/admin/system/feature-flags/ai%20%2Fflag%3Fx"
    );
    assert.equal(calls[2].headers.get("X-XSRF-TOKEN"), "test-csrf");
    assert.deepEqual(calls[2].body, { enabled: false });
  });

  it("rejects malformed storage quota DTO as INVALID_RESPONSE", async () => {
    mockFetch(() => ok({ bucket: "media", percentUsed: "10" }));
    const result = await fetchStorageQuota();
    assert.equal(result.ok, false);
    if (!result.ok) {
      assert.equal(result.error.code, "INVALID_RESPONSE");
    }
  });

  it("turns a network error into retryable NETWORK_ERROR", async () => {
    globalThis.fetch = vi.fn(async () => {
      throw new TypeError("offline");
    });
    const result = await fetchStorageQuota();
    assert.equal(result.ok, false);
    if (!result.ok) {
      assert.equal(result.error.code, "NETWORK_ERROR");
      assert.equal(result.error.retryable, true);
    }
  });

  it("retries once after successful refresh then reports UNAUTHENTICATED if 401 persists", async () => {
    let refreshes = 0;
    let resourceCalls = 0;
    globalThis.fetch = vi.fn(async (input: RequestInfo | URL) => {
      const url = String(input);
      if (url.includes("/users/me")) return new Response(null, { status: 401 });
      if (url.includes("/auth/csrf")) {
        return new Response(
          JSON.stringify({ headerName: "X-XSRF-TOKEN", token: "test-csrf" }),
          { status: 200 }
        );
      }
      if (url.includes("/auth/refresh")) {
        refreshes++;
        return new Response(null, { status: 204 });
      }
      resourceCalls++;
      return new Response(null, { status: 401 });
    });

    const result = await fetchStorageQuota();
    assert.equal(result.ok, false);
    if (!result.ok) {
      assert.equal(result.error.code, "UNAUTHENTICATED");
      assert.equal(result.error.status, 401);
    }
    assert.equal(refreshes, 1);
    assert.equal(resourceCalls, 2);
  });

  it("reads AI quota config/policy and updates all eight policy keys while blocking invalid values client-side", async () => {
    const putCalls = mockFetch(() => ok(aiPolicy));
    const updated = await updateAiQuotaPolicy(aiPolicy);
    assert.equal(updated.ok, true);
    assert.equal(putCalls[0].url, "/api/v1/admin/system/quotas/ai/policy");
    assert.equal(putCalls[0].method, "PUT");
    assert.deepEqual(putCalls[0].body, aiPolicy);

    const blockedCalls = mockFetch(() => ok(aiPolicy));
    const empty = await updateAiQuotaPolicy({
      ...aiPolicy,
      userDailyRequests: Number.NaN,
    });
    const negative = await updateAiQuotaPolicy({
      ...aiPolicy,
      globalDailyTokens: -1,
    });
    assert.equal(empty.ok, false);
    assert.equal(negative.ok, false);
    assert.equal(blockedCalls.length, 0);

    const configCalls = mockFetch(() =>
      ok({
        masterEnabled: true,
        providerAvailable: false,
        budgetConfigured: true,
        flagEnabled: false,
      })
    );
    const config = await fetchAiQuotaConfig();
    assert.equal(configCalls[0].url, "/api/v1/admin/system/quotas/ai/config");
    assert.equal(config.ok, true);

    mockFetch(() => ok({ ...aiPolicy, globalConcurrency: undefined }));
    const invalidPolicy = await fetchAiQuotaPolicy();
    assert.equal(invalidPolicy.ok, false);
    if (!invalidPolicy.ok) {
      assert.equal(invalidPolicy.error.code, "INVALID_RESPONSE");
    }
  });
});
