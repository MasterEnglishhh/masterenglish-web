import { test, mock } from "node:test";
import assert from "node:assert/strict";
import {
  confirmImportJob,
  createImportJob,
  fetchImportJob,
  fetchImportJobRows,
} from "./admin-import-client.ts";

const JOB = "e5000000-0090-4000-8000-000000000001";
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
            items: [{ rowNumber: 1, status: "VALID" }],
            page: 0,
            size: 20,
            totalItems: 1,
            totalPages: 1,
            hasNext: false,
          }),
          { status: 200 }
        );
      if (url.endsWith("/confirm"))
        return new Response(JSON.stringify({ status: "CONFIRMED" }), {
          status: 200,
        });
      return new Response(
        JSON.stringify({
          id: JOB,
          module: "VOCABULARY",
          namespace: "default",
          originalFilename: "words.csv",
          status: "VALIDATED",
          totalRows: 1,
          validRows: 1,
          errorRows: 0,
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
