import { test, mock } from "node:test";
import assert from "node:assert/strict";
import {
  canConfirmImport,
  confirmImportJob,
  createImportJob,
  fetchImportJob,
  fetchImportJobRows,
  fetchImportJobs,
  rowErrors,
} from "./admin-import-client.ts";

const JOB = "e5000000-0090-4000-8000-000000000001";
const JOB_OLD_SHAPE = "e5000000-0092-4000-8000-000000000001";
const REQ = "e5000000-0091-4000-8000-000000000001";

test("import client calls all 4 AdminImportController endpoints with FormData and CSRF", async () => {
  const original = globalThis.fetch;
  const calls: { method: string; url: string; isForm: boolean }[] = [];
  globalThis.fetch = mock.fn(
    async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = String(input);
      if (url.includes("/auth/csrf"))
        return new Response(
          JSON.stringify({ headerName: "X-XSRF-TOKEN", token: "csrf-ok" }),
          { status: 200 }
        );
      calls.push({
        method: init?.method ?? "GET",
        url,
        isForm: init?.body instanceof FormData,
      });
      if (url.includes("/rows?"))
        return new Response(
          JSON.stringify({
            items: [
              { rowNumber: 1, status: "VALID", externalKey: "hello", errors: null },
            ],
            page: 0,
            size: 20,
            totalItems: 1,
            totalPages: 1,
            hasNext: false,
          }),
          { status: 200 }
        );
      if (url.endsWith("/confirm"))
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
  try {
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
      ).success,
      true
    );
    assert.equal((await fetchImportJob(JOB)).success, true);
    assert.equal((await fetchImportJobRows(JOB)).success, true);
    assert.equal((await confirmImportJob(JOB)).success, true);

    assert.equal(calls[0].isForm, true);
    assert.deepEqual(
      calls.map((c) => `${c.method} ${c.url}`),
      [
        "POST /api/v1/admin/import/jobs",
        `GET /api/v1/admin/import/jobs/${JOB}`,
        `GET /api/v1/admin/import/jobs/${JOB}/rows?page=0&size=20`,
        `POST /api/v1/admin/import/jobs/${JOB}/confirm`,
      ]
    );
  } finally {
    globalThis.fetch = original;
  }
});

test("rowErrors đọc chuỗi lỗi JSON của dòng và trả [] khi dữ liệu không hợp lệ", () => {
  assert.deepEqual(
    rowErrors('[{"field":"lemma","message":"Bắt buộc"}]'),
    [{ field: "lemma", message: "Bắt buộc" }]
  );
  assert.deepEqual(rowErrors(null), []);
  assert.deepEqual(rowErrors("không phải JSON"), []);
  assert.deepEqual(rowErrors('{"field":"lemma","message":"Bắt buộc"}'), []);
});

test("canConfirmImport chỉ bật khi job READY hoặc PROCESSING", () => {
  assert.deepEqual(
    ["READY", "PROCESSING", "FAILED", "COMPLETED", "EXPIRED"].map(canConfirmImport),
    [true, true, false, false, false]
  );
});

test("fetchImportJob từ chối response theo hình dạng cũ (validRows/errorRows)", async () => {
  const original = globalThis.fetch;
  globalThis.fetch = mock.fn(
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
  try {
    assert.equal((await fetchImportJob(JOB_OLD_SHAPE)).success, false);
  } finally {
    globalThis.fetch = original;
  }
});

test("lịch sử import gọi đúng trang và từ chối phần tử sai hợp đồng", async () => {
  const original = globalThis.fetch;
  let url = "";
  globalThis.fetch = mock.fn(async (input: RequestInfo | URL) => {
    url = String(input);
    return Response.json({ items: [{ id: "x" }], page: 1, size: 10, totalItems: 1, totalPages: 1, hasNext: false });
  });
  try {
    const result = await fetchImportJobs(1);
    assert.equal(url, "/api/v1/admin/import/jobs?page=1&size=10");
    assert.equal(result.success, false);
  } finally {
    globalThis.fetch = original;
  }
});
