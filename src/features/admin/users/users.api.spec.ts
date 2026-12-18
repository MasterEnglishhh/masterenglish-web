import assert from "node:assert/strict";
import { afterEach, describe, expect, it, vi } from "vitest";
import {
  fetchAdminUsers,
  lockAdminUser,
  updateAdminUserRoles,
} from "./users.api";

interface Call {
  url: string;
  method: string;
  headers: Headers;
  body: unknown;
}

const emptyPage = {
  items: [],
  page: 0,
  size: 10,
  totalItems: 0,
  totalPages: 1,
  hasNext: false,
};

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

describe("users.api", () => {
  it("converts 1-based UI page to 0-based API page, omits ALL filters, and forwards sortBy/sortDirection only when selected", async () => {
    const calls = mockFetch(
      () => new Response(JSON.stringify(emptyPage), { status: 200 })
    );

    const ok = await fetchAdminUsers({
      search: "  an  ",
      role: "ALL",
      status: "LOCKED",
      page: 3,
      pageSize: 25,
      sort: "email,desc",
    });
    expect(ok.ok).toBe(true);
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
    assert.equal(params.get("sortBy"), "email");
    assert.equal(params.get("sortDirection"), "desc");

    await fetchAdminUsers({
      search: "",
      role: "ALL",
      status: "ALL",
      page: 1,
      pageSize: 10,
    });
    assert.equal(
      new URL(calls[1].url, "http://x").searchParams.has("sortBy"),
      false
    );
  });

  it("sends CSRF header and exact body shapes on role update and lock mutations", async () => {
    const calls = mockFetch(
      () => new Response(JSON.stringify({}), { status: 200 })
    );

    await updateAdminUserRoles("u1", ["LEARNER", "CONTENT_ADMIN"]);
    await lockAdminUser("u1", "Vi phạm điều khoản");

    assert.deepEqual(
      calls.map((c) => `${c.method} ${c.url}`),
      ["PUT /api/v1/admin/users/u1/roles", "POST /api/v1/admin/users/u1/lock"]
    );
    for (const call of calls) {
      assert.equal(call.headers.get("X-XSRF-TOKEN"), "test-csrf");
    }
    assert.deepEqual(calls[0].body, { roles: ["LEARNER", "CONTENT_ADMIN"] });
    assert.deepEqual(calls[1].body, {
      reason: "Vi phạm điều khoản",
      lockedUntil: null,
    });
  });

  it("keeps backend 403 reason without triggering token refresh retry", async () => {
    const calls = mockFetch(
      () =>
        new Response(
          JSON.stringify({
            code: "ACCESS_DENIED",
            detail: "Bạn không có quyền quản trị.",
          }),
          { status: 403 }
        )
    );

    const result = await fetchAdminUsers({
      search: "",
      role: "ALL",
      status: "ALL",
      page: 1,
      pageSize: 10,
    });
    expect(result.ok).toBe(false);
    if (!result.ok) {
      assert.equal(result.error.status, 403);
      assert.equal(result.error.message, "Bạn không có quyền quản trị.");
    }
    assert.equal(calls.length, 1);
  });
});
