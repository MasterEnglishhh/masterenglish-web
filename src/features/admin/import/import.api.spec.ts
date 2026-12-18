import assert from "node:assert/strict";
import { afterEach, describe, it, vi } from "vitest";
import {
  canConfirmImport,
  confirmImportJob,
  createImportJob,
  fetchImportJob,
  fetchImportJobRows,
  fetchImportJobs,
  reviewImportJob,
  rowErrors,
} from "./import.api";

const JOB = "e5000000-0090-4000-8000-000000000001";
const JOB_OLD_SHAPE = "e5000000-0092-4000-8000-000000000001";
const REQ = "e5000000-0091-4000-8000-000000000001";

const originalFetch = globalThis.fetch;

afterEach(() => {
  globalThis.fetch = originalFetch;
});

describe("import.api", () => {
  it("import client calls import and publish endpoints with FormData and CSRF", async () => {
    const calls: { method: string; url: string; isForm: boolean }[] = [];
    globalThis.fetch = vi.fn(
      async (input: RequestInfo | URL, init?: RequestInit) => {
        const url = String(input);
        if (url.includes("/auth/csrf")) {
          return new Response(
            JSON.stringify({ headerName: "X-XSRF-TOKEN", token: "csrf-ok" }),
            { status: 200 }
          );
        }
        calls.push({
          method: init?.method ?? "GET",
          url,
          isForm: init?.body instanceof FormData,
        });
        if (url.includes("/rows?")) {
          return new Response(
            JSON.stringify({
              items: [
                {
                  rowNumber: 1,
                  status: "VALID",
                  externalKey: "hello",
                  errors: null,
                },
              ],
              page: 0,
              size: 20,
              totalItems: 1,
              totalPages: 1,
              hasNext: false,
            }),
            { status: 200 }
          );
        }
        if (url.endsWith("/review/publish")) {
          return Response.json({ success: true, processed: 1, issues: [] });
        }
        if (url.endsWith("/confirm")) {
          return new Response(
            JSON.stringify({
              jobId: JOB,
              status: "COMPLETED",
              totalRows: 1,
              successRows: 1,
              failedRows: 0,
              skippedRows: 0,
            }),
            { status: 200 }
          );
        }
        return new Response(
          JSON.stringify({
            id: JOB,
            importType: "VOCABULARY",
            importNamespace: "default",
            originalFilename: "words.csv",
            status: "READY",
            totalRows: 1,
            successRows: 0,
            failedRows: 0,
            skippedRows: 0,
            failureCode: null,
            createdAt: "2026-12-01T00:00:00Z",
          }),
          { status: 201 }
        );
      }
    );

    const file = new Blob(["lemma,meaning_vi\nhello,xin chao"], {
      type: "text/csv",
    });
    assert.equal(
      (
        await createImportJob({
          file,
          filename: "words.csv",
          module: "VOCABULARY",
          requestId: REQ,
        })
      ).ok,
      true
    );
    assert.equal((await fetchImportJob(JOB)).ok, true);
    assert.equal((await fetchImportJobRows(JOB)).ok, true);
    assert.equal((await confirmImportJob(JOB)).ok, true);
    assert.equal((await reviewImportJob(JOB, "publish")).ok, true);

    assert.equal(calls[0].isForm, true);
    assert.deepEqual(
      calls.map((c) => `${c.method} ${c.url}`),
      [
        "POST /api/v1/admin/import/jobs",
        `GET /api/v1/admin/import/jobs/${JOB}`,
        `GET /api/v1/admin/import/jobs/${JOB}/rows?page=0&size=20`,
        `POST /api/v1/admin/import/jobs/${JOB}/confirm`,
        `POST /api/v1/admin/import/jobs/${JOB}/review/publish`,
      ]
    );
  });

  it("rowErrors đọc chuỗi lỗi JSON của dòng và trả [] khi dữ liệu không hợp lệ", () => {
    assert.deepEqual(rowErrors('[{"field":"lemma","message":"Bắt buộc"}]'), [
      { field: "lemma", message: "Bắt buộc" },
    ]);
    assert.deepEqual(rowErrors(null), []);
    assert.deepEqual(rowErrors("không phải JSON"), []);
    assert.deepEqual(rowErrors('{"field":"lemma","message":"Bắt buộc"}'), []);
  });

  it("canConfirmImport chỉ bật khi job READY hoặc PROCESSING", () => {
    assert.deepEqual(
      ["READY", "PROCESSING", "FAILED", "COMPLETED", "EXPIRED"].map(
        canConfirmImport
      ),
      [true, true, false, false, false]
    );
  });

  it("fetchImportJob từ chối response theo hình dạng cũ (validRows/errorRows)", async () => {
    globalThis.fetch = vi.fn(
      async () =>
        new Response(
          JSON.stringify({
            id: JOB_OLD_SHAPE,
            module: "VOCABULARY",
            namespace: "default",
            originalFilename: "words.csv",
            status: "VALIDATED",
            totalRows: 1,
            validRows: 1,
            errorRows: 0,
            createdAt: "2026-12-01T00:00:00Z",
          }),
          { status: 200 }
        )
    );
    assert.equal((await fetchImportJob(JOB_OLD_SHAPE)).ok, false);
  });

  it("lịch sử import gọi đúng trang và từ chối phần tử sai hợp đồng", async () => {
    let url = "";
    globalThis.fetch = vi.fn(async (input: RequestInfo | URL) => {
      url = String(input);
      return Response.json({
        items: [{ id: "x" }],
        page: 1,
        size: 10,
        totalItems: 1,
        totalPages: 1,
        hasNext: false,
      });
    });
    const result = await fetchImportJobs(1);
    assert.equal(url, "/api/v1/admin/import/jobs?page=1&size=10");
    assert.equal(result.ok, false);
  });

  it("createImportJob gửi sourceId tùy chọn trong FormData và fetchImportJobRows giữ publishIssues", async () => {
    const captured = { form: null as FormData | null };
    globalThis.fetch = vi.fn(
      async (input: RequestInfo | URL, init?: RequestInit) => {
        const url = String(input);
        if (url.includes("/auth/csrf")) {
          return Response.json({
            headerName: "X-XSRF-TOKEN",
            token: "csrf-ok",
          });
        }
        if (url.includes("/rows?")) {
          return Response.json({
            items: [
              {
                rowNumber: 1,
                status: "SUCCESS",
                externalKey: "g1",
                errors: null,
                reviewItems: [
                  {
                    itemId: "item-1",
                    contentType: "QUESTION",
                    title: "Ngữ pháp",
                    status: "DRAFT",
                    data: {},
                  },
                ],
                publishIssues: [
                  {
                    field: "topic_ids",
                    message: "Thiếu chủ điểm",
                    hint: "Chọn topic",
                  },
                ],
              },
            ],
            page: 0,
            size: 20,
            totalItems: 1,
            totalPages: 1,
            hasNext: false,
          });
        }
        captured.form = init?.body instanceof FormData ? init.body : null;
        return Response.json(
          {
            id: JOB,
            importType: "QUESTIONS_JSON",
            importNamespace: "default",
            originalFilename: "grammar.json",
            status: "READY",
            totalRows: 1,
            successRows: 0,
            failedRows: 0,
            skippedRows: 0,
            failureCode: null,
            createdAt: "2026-12-01T00:00:00Z",
          },
          { status: 201 }
        );
      }
    );

    const blob = new Blob(['{"schema_version":1,"items":[]}'], {
      type: "application/json",
    });
    const created = await createImportJob({
      file: blob,
      filename: "grammar.json",
      module: "QUESTION_BANK",
      requestId: REQ,
      sourceId: "src-123",
      defaultTopicId: "top-456",
    });
    assert.equal(created.ok, true);
    assert.equal(captured.form?.get("sourceId"), "src-123");
    assert.equal(captured.form?.get("defaultTopicId"), "top-456");

    const rows = await fetchImportJobRows(JOB);
    assert.equal(rows.ok, true);
    if (rows.ok) {
      assert.equal(rows.data.items[0].publishIssues?.[0].field, "topic_ids");
      assert.equal(rows.data.items[0].reviewItems?.[0].contentType, "QUESTION");
      assert.equal(rows.data.items[0].reviewItems?.[0].title, "Ngữ pháp");
    }
  });
});
