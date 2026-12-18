import { test, vi } from "vitest";
import assert from "node:assert/strict";
import {
  approveContentRevision,
  createGrammarLessonDraft,
  createGrammarTopicDraft,
  createPracticeSetDraft,
  createQuestionDraft,
  createQuestionGroupDraft,
  createRevisionFromPublished,
  fetchContentItemDetail,
  fetchContentItems,
  fetchContentRevisions,
  rejectContentRevision,
  unpublishContentItem,
  updateDraftRevision,
  validateContentRevision,
} from "./content.api";
import { updateContentSource } from "./content-lookup.api";

const ID = "e5000000-0010-4000-8000-000000000001";
const REV = "e5000000-0011-4000-8000-000000000001";
const USER = "e5000000-0001-4000-8000-000000000001";

function withFetch(
  handler: (
    url: string,
    method: string,
    body: unknown,
    headers: Headers
  ) => Response,
  run: (
    calls: { method: string; url: string; body: unknown; headers: Headers }[]
  ) => Promise<void>
) {
  const original = globalThis.fetch;
  const calls: {
    method: string;
    url: string;
    body: unknown;
    headers: Headers;
  }[] = [];
  globalThis.fetch = vi.fn(
    async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = String(input);
      if (url.includes("/auth/csrf")) {
        return new Response(
          JSON.stringify({ headerName: "X-XSRF-TOKEN", token: "csrf-ok" }),
          { status: 200 }
        );
      }
      const method = init?.method ?? "GET";
      const headers = new Headers(init?.headers);
      const body = init?.body ? JSON.parse(String(init.body)) : undefined;
      calls.push({ method, url, body, headers });
      return handler(url, method, body, headers);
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

const ok = (data: unknown = emptyPage) =>
  new Response(JSON.stringify(data), { status: 200 });

const sampleItem = {
  id: ID,
  title: "Sample",
  code: "QUESTION-1",
  module: "PRACTICE",
  type: "QUESTION",
  status: "DRAFT",
  versionNo: 1,
  summary: "",
  author: "Admin",
  reviewer: null,
  updatedAt: "2026-12-01T00:00:00Z",
  level: "MEDIUM",
  latestRevisionId: REV,
};

const sampleRev = {
  revisionId: REV,
  contentItemId: ID,
  status: "DRAFT",
  versionNo: 2,
  reviewNote: null,
  publishedAt: null,
  updatedAt: "2026-12-01T00:00:00Z",
};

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

test("content list accepts VOCABULARY, GRAMMAR, and PRACTICE items and rejects unknown types", async () => {
  await withFetch(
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
      assert.equal(result.ok, true);
      if (result.ok) {
        assert.equal(result.data.items.length, 3);
      }
    }
  );

  await withFetch(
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
      assert.equal(result.ok, false);
      if (!result.ok) {
        assert.equal(result.error.code, "INVALID_RESPONSE");
      }
    }
  );
});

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
        assert.equal(call.headers.get("X-XSRF-TOKEN"), "csrf-ok");
      }
      assert.deepEqual(calls[0].body, { reviewNote: "Cần thêm ví dụ" });
      assert.deepEqual(calls[1].body, { reviewNote: "Đạt chuẩn" });
    }
  ));

test("fetches content detail and revision history with strict validation", () =>
  withFetch(
    (url) =>
      url.includes("/revisions?")
        ? ok({
            items: [
              {
                revisionId: REV,
                contentItemId: ID,
                versionNo: 1,
                status: "PUBLISHED",
                version: 0,
                changeSummary: "v1",
                sourceIds: [ID],
                createdBy: USER,
                reviewedBy: null,
                reviewedAt: null,
                reviewNote: null,
                publishedAt: "2026-12-01T00:00:00Z",
                createdAt: "2026-12-01T00:00:00Z",
                updatedAt: "2026-12-01T00:00:00Z",
              },
            ],
            page: 0,
            size: 10,
            totalItems: 1,
            totalPages: 1,
            hasNext: false,
          })
        : ok({
            id: ID,
            revisionId: REV,
            contentType: "QUESTION",
            status: "DRAFT",
            versionNo: 1,
            version: 0,
            itemVersion: 0,
            data: { prompt: "Hello" },
            sourceIds: [ID],
            changeSummary: "init",
            createdBy: USER,
            reviewedBy: null,
            reviewedAt: null,
            reviewNote: null,
            publishedAt: null,
            createdAt: "2026-12-01T00:00:00Z",
            updatedAt: "2026-12-01T00:00:00Z",
          }),
    async (calls) => {
      const detail = await fetchContentItemDetail(ID);
      const revs = await fetchContentRevisions(ID, 0, 10);
      assert.equal(detail.ok, true);
      assert.equal(revs.ok, true);
      assert.deepEqual(
        calls.map((c) => `${c.method} ${c.url}`),
        [
          `GET /api/v1/admin/content/items/${ID}`,
          `GET /api/v1/admin/content/items/${ID}/revisions?page=0&size=10`,
        ]
      );
    }
  ));

test("creates drafts for all 5 M08 structured types and updates/validates/unpublishes", () =>
  withFetch(
    (url) => {
      if (url.endsWith("/validate")) return ok({ valid: true, errors: [] });
      if (url.endsWith("/unpublish"))
        return ok({ message: "Đã ngừng xuất bản" });
      if (url.includes("/sources/")) {
        return ok({
          id: ID,
          title: "Updated",
          sourceType: "EXTERNAL",
          licenseCode: "CC-BY-4.0",
          sourceUrl: null,
          author: null,
          status: "ACTIVE",
          createdAt: "2026-12-01T00:00:00Z",
        });
      }
      if (url.includes("/revisions")) return ok(sampleRev);
      return ok(sampleItem);
    },
    async (calls) => {
      const draft = { data: { title: "Demo" }, sourceIds: [ID] };
      assert.equal((await createGrammarTopicDraft(draft)).ok, true);
      assert.equal((await createGrammarLessonDraft(draft)).ok, true);
      assert.equal((await createQuestionDraft(draft)).ok, true);
      assert.equal((await createQuestionGroupDraft(draft)).ok, true);
      assert.equal((await createPracticeSetDraft(draft)).ok, true);
      assert.equal(
        (
          await updateDraftRevision(REV, {
            expectedVersion: 0,
            data: { title: "Edit" },
            sourceIds: [ID],
          })
        ).ok,
        true
      );
      assert.equal(
        (await createRevisionFromPublished(ID, { changeSummary: "v2" })).ok,
        true
      );
      assert.equal((await validateContentRevision(REV)).ok, true);
      assert.equal((await unpublishContentItem(ID, "Cập nhật")).ok, true);
      assert.equal(
        (
          await updateContentSource(ID, {
            title: "Updated",
            sourceType: "EXTERNAL",
            status: "ACTIVE",
          })
        ).ok,
        true
      );

      assert.deepEqual(
        calls.map((c) => `${c.method} ${c.url}`),
        [
          "POST /api/v1/admin/content/grammar/topics",
          "POST /api/v1/admin/content/grammar/lessons",
          "POST /api/v1/admin/content/questions",
          "POST /api/v1/admin/content/question-groups",
          "POST /api/v1/admin/content/practice-sets",
          `PUT /api/v1/admin/content/revisions/${REV}`,
          `POST /api/v1/admin/content/items/${ID}/revisions`,
          `POST /api/v1/admin/content/revisions/${REV}/validate`,
          `POST /api/v1/admin/content/items/${ID}/unpublish`,
          `PUT /api/v1/admin/content/sources/${ID}`,
        ]
      );
    }
  ));
