import { test, mock } from "node:test";
import assert from "node:assert/strict";
import {
  approveContentRevision,
  fetchAdminOverviewAnalytics,
  fetchAiQuotaMetrics,
  fetchAdminUsers,
  fetchContentItems,
  fetchStorageQuota,
  lockAdminUser,
  rejectContentRevision,
  updateAdminUserRoles,
  updateFeatureFlag,
} from "./admin-client.ts";
import {
  fetchAiQuotaConfig,
  fetchAiQuotaPolicy,
  updateAiQuotaPolicy,
} from "./admin-quota-client.ts";

interface Call {
  url: string;
  method: string;
  headers: Headers;
  body: unknown;
}

/** Thay `fetch`; mọi yêu cầu (trừ CSRF) được ghi lại và trả về bởi `handler`. */
function withFetch(
  handler: (call: Call, index: number) => Response,
  run: (calls: Call[]) => Promise<void>
) {
  const original = globalThis.fetch;
  const calls: Call[] = [];
  globalThis.fetch = mock.fn(
    async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = String(input);
      if (url.includes("/auth/csrf"))
        return new Response(
          JSON.stringify({ headerName: "X-XSRF-TOKEN", token: "test-csrf" }),
          { status: 200 }
        );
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
  return run(calls).finally(() => {
    globalThis.fetch = original;
  });
}

const emptyPage = {
  items: [],
  page: 0,
  size: 10,
  totalItems: 0,
  totalPages: 1,
  hasNext: false,
};
const ok = (body: unknown = emptyPage) =>
  new Response(JSON.stringify(body), { status: 200 });

test("admin server failures do not expose internal details or messages", () =>
  withFetch(
    () =>
      new Response(
        JSON.stringify({
          code: "INTERNAL_ERROR",
          detail: "jdbc password=secret",
          message: "internal host",
        }),
        { status: 500 }
      ),
    async () => {
      const result = await fetchStorageQuota();
      assert.equal(result.success, false);
      if (!result.success) {
        assert.doesNotMatch(result.error.message, /jdbc|secret|internal host/);
        assert.equal(result.error.retryable, true);
      }
    }
  ));

test("user list converts the 1-based UI page to the 0-based API page and omits ALL filters", () =>
  withFetch(
    () => ok(),
    async (calls) => {
      await fetchAdminUsers({
        search: "  an  ",
        role: "ALL",
        status: "LOCKED",
        page: 3,
        pageSize: 25,
      });
      const params = new URL(calls[0].url, "http://x").searchParams;
      assert.equal(
        new URL(calls[0].url, "http://x").pathname,
        "/api/v1/admin/users"
      );
      assert.equal(params.get("search"), "an");
      assert.equal(params.get("role"), null);
      assert.equal(params.get("status"), "LOCKED");
      assert.equal(params.get("page"), "2");
      assert.equal(params.get("size"), "25");
    }
  ));

test("content list filters by contentType (WORD | DECK) and never sends a module", () =>
  withFetch(
    () => ok(),
    async (calls) => {
      await fetchContentItems({
        search: "",
        contentType: "DECK",
        status: "IN_REVIEW",
        page: 1,
        pageSize: 10,
      });
      await fetchContentItems({
        search: "",
        contentType: "ALL",
        status: "ALL",
        page: 1,
        pageSize: 10,
      });
      const first = new URL(calls[0].url, "http://x").searchParams;
      assert.equal(first.get("contentType"), "DECK");
      assert.equal(first.get("status"), "IN_REVIEW");
      assert.equal(first.get("page"), "0");
      const second = new URL(calls[1].url, "http://x").searchParams;
      assert.equal(second.get("contentType"), null);
      assert.equal(second.get("status"), null);
      assert.equal(second.get("module"), null);
    }
  ));

test("content list accepts VOCABULARY, GRAMMAR, and PRACTICE items and rejects unknown types", () =>
  withFetch(
    () =>
      ok({
        ...emptyPage,
        totalItems: 3,
        items: [
          {
            id: "e5000000-0040-4000-8000-000000000001",
            title: "resilient",
            code: "WORD-e5000000",
            module: "VOCABULARY",
            type: "WORD",
            status: "PUBLISHED",
            versionNo: 1,
            summary: "kiên cường",
            author: "M05 Seed",
            reviewer: null,
            updatedAt: "2026-11-26T00:00:00Z",
            level: "B2",
            latestRevisionId: "e5000000-0041-4000-8000-000000000001",
          },
          {
            id: "e5000000-0050-4000-8000-000000000001",
            title: "Prepositions of time",
            code: "GRAMMAR_TOPIC-e5000000",
            module: "GRAMMAR",
            type: "GRAMMAR_TOPIC",
            status: "PUBLISHED",
            versionNo: 1,
            summary: "at, on, in",
            author: "M05 Seed",
            reviewer: null,
            updatedAt: "2026-11-26T00:00:00Z",
            level: "BASIC",
            latestRevisionId: "e5000000-0051-4000-8000-000000000001",
          },
          {
            id: "e5000000-0030-4000-8000-000000000001",
            title: "Seed TOEIC mixed (P1-P7)",
            code: "PRACTICE_SET-e5000000",
            module: "PRACTICE",
            type: "PRACTICE_SET",
            status: "PUBLISHED",
            versionNo: 1,
            summary: "",
            author: "M05 Seed",
            reviewer: null,
            updatedAt: "2026-11-26T00:00:00Z",
            level: "B1",
            latestRevisionId: "e5000000-0031-4000-8000-000000000001",
          },
        ],
      }),
    async () => {
      const result = await fetchContentItems({
        search: "",
        contentType: "ALL",
        status: "ALL",
        page: 1,
        pageSize: 10,
      });
      assert.equal(result.success, true);
      if (result.success) {
        assert.equal(result.data.items.length, 3);
      }
    }
  ));

test("content list rejects unknown module or contentType as INVALID_RESPONSE", () =>
  withFetch(
    () =>
      ok({
        ...emptyPage,
        totalItems: 1,
        items: [
          {
            id: "e5000000-0030-4000-8000-000000000099",
            title: "Unknown",
            code: "UNKNOWN-1",
            module: "UNKNOWN_MODULE",
            type: "UNKNOWN_TYPE",
            status: "DRAFT",
            versionNo: 1,
            summary: "",
            author: "Admin",
            reviewer: null,
            updatedAt: "2026-11-26T00:00:00Z",
            level: null,
            latestRevisionId: null,
          },
        ],
      }),
    async () => {
      const result = await fetchContentItems({
        search: "",
        contentType: "ALL",
        status: "ALL",
        page: 1,
        pageSize: 10,
      });
      assert.equal(result.success, false);
      if (!result.success) {
        assert.equal(result.error.code, "INVALID_RESPONSE");
      }
    }
  ));

test("mutations send the CSRF header and the body shapes from the admin contract", () =>
  withFetch(
    () => ok({}),
    async (calls) => {
      await updateAdminUserRoles("u1", ["LEARNER", "CONTENT_ADMIN"]);
      await lockAdminUser("u1", "Vi phạm điều khoản");
      await rejectContentRevision("r1", "Cần thêm ví dụ");
      await approveContentRevision("r1", "Đạt chuẩn");
      await updateFeatureFlag("ai_tutor_chat", false);

      assert.deepEqual(
        calls.map((c) => `${c.method} ${c.url}`),
        [
          "PUT /api/v1/admin/users/u1/roles",
          "POST /api/v1/admin/users/u1/lock",
          "POST /api/v1/admin/content/revisions/r1/reject",
          "POST /api/v1/admin/content/revisions/r1/approve",
          "PUT /api/v1/admin/system/feature-flags/ai_tutor_chat",
        ]
      );
      for (const call of calls)
        assert.equal(call.headers.get("X-XSRF-TOKEN"), "test-csrf");
      assert.deepEqual(calls[0].body, { roles: ["LEARNER", "CONTENT_ADMIN"] });
      assert.deepEqual(calls[1].body, {
        reason: "Vi phạm điều khoản",
        lockedUntil: null,
      });
      assert.deepEqual(calls[2].body, { reviewNote: "Cần thêm ví dụ" });
      assert.deepEqual(calls[3].body, { reviewNote: "Đạt chuẩn" });
      assert.deepEqual(calls[4].body, { enabled: false });
    }
  ));

test("quota endpoints use the /quotas/* paths from the contract", () =>
  withFetch(
    () => ok({}),
    async (calls) => {
      await fetchStorageQuota();
      await fetchAiQuotaMetrics();
      assert.equal(calls[0].url, "/api/v1/admin/system/quotas/storage");
      assert.equal(calls[1].url, "/api/v1/admin/system/quotas/ai");
    }
  ));

test("quota trả 200 với DTO sai được báo lỗi", () =>
  withFetch(
    () => ok({ bucket: "media", percentUsed: "10" }),
    async () => {
      const result = await fetchStorageQuota();
      assert.ok(!result.success);
      assert.equal(result.error.code, "INVALID_RESPONSE");
    }
  ));

test("chỉ gửi khóa cờ trong một đoạn URL", () =>
  withFetch(
    () => ok({}),
    async (calls) => {
      await updateFeatureFlag("ai /flag?x", false);
      assert.equal(
        calls[0].url,
        "/api/v1/admin/system/feature-flags/ai%20%2Fflag%3Fx"
      );
    }
  ));

test("a 403 keeps the backend's reason and is never retried as an expired session", () =>
  withFetch(
    () =>
      new Response(
        JSON.stringify({
          code: "ACCESS_DENIED",
          detail: "Bạn không có quyền quản trị.",
        }),
        { status: 403 }
      ),
    async (calls) => {
      const result = await fetchAdminUsers({
        search: "",
        role: "ALL",
        status: "ALL",
        page: 1,
        pageSize: 10,
      });
      assert.equal(result.success, false);
      if (result.success) return;
      assert.equal(result.error.status, 403);
      assert.equal(result.error.message, "Bạn không có quyền quản trị.");
      assert.equal(calls.length, 1);
    }
  ));

test("a network failure becomes a retryable NETWORK_ERROR", async () => {
  const original = globalThis.fetch;
  globalThis.fetch = mock.fn(async () => {
    throw new TypeError("offline");
  });
  try {
    const result = await fetchStorageQuota();
    assert.equal(result.success, false);
    if (result.success) return;
    assert.equal(result.error.code, "NETWORK_ERROR");
    assert.equal(result.error.retryable, true);
  } finally {
    globalThis.fetch = original;
  }
});

test("a 401 that persists after a successful refresh is reported as an expired session", async () => {
  const original = globalThis.fetch;
  let refreshes = 0;
  let resourceCalls = 0;
  globalThis.fetch = mock.fn(async (input: RequestInfo | URL) => {
    const url = String(input);
    if (url.includes("/users/me")) return new Response(null, { status: 401 });
    if (url.includes("/auth/csrf"))
      return new Response(
        JSON.stringify({ headerName: "X-XSRF-TOKEN", token: "test-csrf" }),
        { status: 200 }
      );
    if (url.includes("/auth/refresh")) {
      refreshes++;
      return new Response(null, { status: 204 });
    }
    resourceCalls++;
    return new Response(null, { status: 401 });
  });
  try {
    const result = await fetchStorageQuota();
    assert.equal(result.success, false);
    if (result.success) return;
    assert.equal(result.error.code, "UNAUTHENTICATED");
    assert.equal(result.error.status, 401);
    assert.equal(refreshes, 1, "refresh exactly once, never a loop");
    assert.equal(resourceCalls, 2, "the request is retried only once");
  } finally {
    globalThis.fetch = original;
  }
});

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

test("AI quota PUT sends all eight policy keys to the policy path", () =>
  withFetch(
    () => ok(aiPolicy),
    async (calls) => {
      const result = await updateAiQuotaPolicy(aiPolicy);
      assert.equal(result.success, true);
      assert.equal(calls[0].url, "/api/v1/admin/system/quotas/ai/policy");
      assert.equal(calls[0].method, "PUT");
      assert.deepEqual(calls[0].body, aiPolicy);
    }
  ));

test("AI quota blocks an empty or negative value before any request", () =>
  withFetch(
    () => ok(aiPolicy),
    async (calls) => {
      const empty = await updateAiQuotaPolicy({ ...aiPolicy, userDailyRequests: NaN });
      const negative = await updateAiQuotaPolicy({ ...aiPolicy, globalDailyTokens: -1 });
      assert.equal(empty.success, false);
      assert.equal(negative.success, false);
      assert.equal(calls.length, 0);
    }
  ));

test("AI quota config and policy GET read the contract shapes", async () => {
  await withFetch(
    () =>
      ok({ masterEnabled: true, providerAvailable: false, budgetConfigured: true, flagEnabled: false }),
    async (calls) => {
      const config = await fetchAiQuotaConfig();
      assert.equal(calls[0].url, "/api/v1/admin/system/quotas/ai/config");
      assert.equal(config.success, true);
    }
  );
  await withFetch(
    () => ok({ ...aiPolicy, globalConcurrency: undefined }),
    async () => {
      const result = await fetchAiQuotaPolicy();
      assert.equal(result.success, false);
      if (!result.success) assert.equal(result.error.code, "INVALID_RESPONSE");
    }
  );
});

test("danh sách người dùng gửi thứ tự sắp xếp chỉ khi được chọn", async () => {
  const original = globalThis.fetch;
  const urls: string[] = [];
  globalThis.fetch = async (input) => {
    urls.push(String(input));
    return Response.json({ items: [], page: 0, size: 10, totalItems: 0, totalPages: 0, hasNext: false });
  };
  const filter = { search: "", role: "ALL" as const, status: "ALL" as const, page: 1, pageSize: 10 };
  try {
    await fetchAdminUsers({ ...filter, sort: "email,desc" });
    await fetchAdminUsers(filter);
    const sorted = new URL(urls[0], "http://x").searchParams;
    assert.equal(sorted.get("sortBy"), "email");
    assert.equal(sorted.get("sortDirection"), "desc");
    assert.equal(new URL(urls[1], "http://x").searchParams.has("sortBy"), false);
  } finally {
    globalThis.fetch = original;
  }
});

test("fetchAdminOverviewAnalytics requests days param and validates payload", async () => {
  const validAnalytics = {
    periodDays: 7,
    timezone: "Asia/Ho_Chi_Minh",
    users: {
      newUsersInPeriod: 2,
      statusBreakdown: [{ key: "ACTIVE", count: 6 }],
      roleBreakdown: [{ key: "LEARNER", count: 6 }],
      dailyRegistrations: [{ date: "2026-12-07", count: 1 }],
    },
    content: {
      totalActiveItems: 535,
      publishedItems: 530,
      inReviewItems: 0,
      draftItems: 5,
      archivedItems: 0,
      typeBreakdown: [{ key: "WORD", count: 400 }],
      statusBreakdown: [{ key: "PUBLISHED", count: 530 }],
    },
    practice: {
      totalAttempts: 10,
      submittedAttempts: 8,
      inProgressAttempts: 1,
      abandonedAttempts: 1,
      averageAccuracyPercent: 75,
      categoryBreakdown: [{ category: "TOEIC", submittedCount: 8, accuracyPercent: 75 }],
      dailyAttempts: [{ date: "2026-12-07", submittedCount: 3, accuracyPercent: 80 }],
    },
  };

  await withFetch(
    () => ok(validAnalytics),
    async (calls) => {
      const res = await fetchAdminOverviewAnalytics(7);
      assert.equal(calls[0].url, "/api/v1/admin/overview/analytics?days=7");
      assert.equal(res.success, true);
      if (res.success) {
        assert.equal(res.data.periodDays, 7);
        assert.equal(res.data.practice.averageAccuracyPercent, 75);
      }
    }
  );

  await withFetch(
    () => ok({ ...validAnalytics, practice: { ...validAnalytics.practice, submittedAttempts: -1 } }),
    async () => {
      const invalid = await fetchAdminOverviewAnalytics(14);
      assert.equal(invalid.success, false);
      if (!invalid.success) assert.equal(invalid.error.code, "INVALID_RESPONSE");
    }
  );
});
