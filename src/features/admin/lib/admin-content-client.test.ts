import { test, mock } from "node:test";
import assert from "node:assert/strict";
import {
  createGrammarLessonDraft,
  createGrammarTopicDraft,
  createPracticeSetDraft,
  createQuestionDraft,
  createQuestionGroupDraft,
  createRevisionFromPublished,
  fetchContentItemDetail,
  fetchContentRevisions,
  unpublishContentItem,
  updateDraftRevision,
  validateContentRevision,
} from "./admin-content-client.ts";
import { updateContentSource } from "./content-lookup-client.ts";

const ID = "e5000000-0010-4000-8000-000000000001";
const REV = "e5000000-0011-4000-8000-000000000001";
const USER = "e5000000-0001-4000-8000-000000000001";

function withFetch(
  handler: (url: string, method: string, body: unknown) => Response,
  run: (calls: { method: string; url: string; body: unknown }[]) => Promise<void>
) {
  const original = globalThis.fetch;
  const calls: { method: string; url: string; body: unknown }[] = [];
  globalThis.fetch = mock.fn(
    async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = String(input);
      if (url.includes("/auth/csrf"))
        return new Response(
          JSON.stringify({ headerName: "X-XSRF-TOKEN", token: "csrf-ok" }),
          { status: 200 }
        );
      const method = init?.method ?? "GET";
      const body = init?.body ? JSON.parse(String(init.body)) : undefined;
      calls.push({ method, url, body });
      return handler(url, method, body);
    }
  );
  return run(calls).finally(() => {
    globalThis.fetch = original;
  });
}

const ok = (data: unknown) =>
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
      assert.equal(detail.success, true);
      assert.equal(revs.success, true);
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
      if (url.endsWith("/unpublish")) return ok({ message: "Đã ngừng xuất bản" });
      if (url.includes("/sources/"))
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
      if (url.includes("/revisions")) return ok(sampleRev);
      return ok(sampleItem);
    },
    async (calls) => {
      const draft = { data: { title: "Demo" }, sourceIds: [ID] };
      assert.equal((await createGrammarTopicDraft(draft)).success, true);
      assert.equal((await createGrammarLessonDraft(draft)).success, true);
      assert.equal((await createQuestionDraft(draft)).success, true);
      assert.equal((await createQuestionGroupDraft(draft)).success, true);
      assert.equal((await createPracticeSetDraft(draft)).success, true);
      assert.equal(
        (
          await updateDraftRevision(REV, {
            expectedVersion: 0,
            data: { title: "Edit" },
            sourceIds: [ID],
          })
        ).success,
        true
      );
      assert.equal(
        (await createRevisionFromPublished(ID, { changeSummary: "v2" })).success,
        true
      );
      assert.equal((await validateContentRevision(REV)).success, true);
      assert.equal((await unpublishContentItem(ID, "Cập nhật")).success, true);
      assert.equal(
        (
          await updateContentSource(ID, {
            title: "Updated",
            sourceType: "EXTERNAL",
            status: "ACTIVE",
          })
        ).success,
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
