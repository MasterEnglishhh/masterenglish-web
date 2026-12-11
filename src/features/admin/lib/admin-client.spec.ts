import { test, vi } from "vitest";
import assert from "node:assert/strict";
import {
  approveContentRevision,
  fetchContentItems,
  rejectContentRevision,
} from "./admin-client";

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

test("content mutations send the CSRF header and reviewNote body", () =>
  withFetch(
    () => ok({}),
    async (calls) => {
      await rejectContentRevision("r1", "Cần thêm ví dụ");
      await approveContentRevision("r1", "Đạt chuẩn");

      assert.deepEqual(
        calls.map((c) => `${c.method} ${c.url}`),
        [
          "POST /api/v1/admin/content/revisions/r1/reject",
          "POST /api/v1/admin/content/revisions/r1/approve",
        ]
      );
      for (const call of calls) {
        assert.equal(call.headers.get("X-XSRF-TOKEN"), "test-csrf");
      }
      assert.deepEqual(calls[0].body, { reviewNote: "Cần thêm ví dụ" });
      assert.deepEqual(calls[1].body, { reviewNote: "Đạt chuẩn" });
    }
  ));
