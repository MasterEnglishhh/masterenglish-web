import assert from "node:assert/strict";
import { randomBytes } from "node:crypto";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import ts from "typescript";
import {
  checkApiExports,
  collectModuleSpecifiers,
  findForbiddenE2eLocators,
  findOverfullDirs,
  inspectEslintDisables,
} from "../scripts/check-architecture.mjs";
import { evaluateBuildRatchet } from "../scripts/check-build-ratchet.mjs";
import { parseTapSummary } from "../scripts/check-test-ratchet.mjs";

test("folder limit includes colocated tests and excludes child folders", () => {
  const files = Array.from({ length: 8 }, (_, i) => "src/demo/" + i + ".tsx");
  assert.deepEqual(
    findOverfullDirs([...files, "src/demo/a.css", "src/demo/sub/a.ts"]),
    []
  );
  for (const suffix of ["spec.ts", "test.tsx"]) {
    assert.deepEqual(findOverfullDirs([...files, "src/demo/a." + suffix]), [
      { dir: "src/demo", count: 9 },
    ]);
  }
});

test("collectModuleSpecifiers detects static imports and dynamic import() calls", () => {
  const source = `
    import { ok } from "./ok";
    export { helper } from "@/lib/cn";
    async function load() {
      const mod = await import("@/features/admin/secret");
      const plain = await import(\`@/features/auth/internal\`);
      return { mod, plain, ok, helper };
    }
  `;
  const ast = ts.createSourceFile(
    "sample.ts",
    source,
    ts.ScriptTarget.Latest,
    true
  );
  const found = collectModuleSpecifiers(ast);
  assert.deepEqual(
    found.map((item) => ({ specifier: item.specifier, dynamic: item.dynamic })),
    [
      { specifier: "./ok", dynamic: false },
      { specifier: "@/lib/cn", dynamic: false },
      { specifier: "@/features/admin/secret", dynamic: true },
      { specifier: "@/features/auth/internal", dynamic: true },
    ]
  );
});

test("checkApiExports requires ApiResult on exported async/Promise API functions and detects stale allowlist", () => {
  const rel = "src/features/demo/demo.api.ts";
  const badSource = `
    import type { ApiResult } from "@/lib/http/result";
    export async function badFn(): Promise<string> { return "x"; }
    export const badArrow = async (): Promise<void> => {};
    export async function goodFn(): Promise<ApiResult<string>> {
      return { ok: true, data: "x" };
    }
    export function isSyncHelper(v: unknown): v is string {
      return typeof v === "string";
    }
  `;
  const badAst = ts.createSourceFile(
    rel,
    badSource,
    ts.ScriptTarget.Latest,
    true
  );
  const violations = checkApiExports(badAst, badSource, rel, new Set());
  assert.equal(violations.length, 2);
  assert.match(violations[0], /demo\.api\.ts#badFn:/);
  assert.match(violations[1], /demo\.api\.ts#badArrow:/);

  const staleAllowlist = new Set([`${rel}#goodFn`]);
  const seen = new Set();
  const staleViolations = checkApiExports(
    badAst,
    badSource,
    rel,
    staleAllowlist,
    seen
  );
  assert.ok(seen.has(`${rel}#goodFn`));
  assert.ok(
    staleViolations.some((msg) =>
      msg.includes("Stale API_NON_RESULT_ALLOWLIST")
    )
  );
});

test("findForbiddenE2eLocators blocks multiline and attribute CSS class selectors while allowing semantic/href locators", () => {
  const specSource = `
    async function run(page: any) {
      await page.locator(".card").click();
      await page.locator(
        "div.card-body"
      ).click();
      await page.locator("main > .btn").click();
      await page.locator("[class*='btn']").click();
      await page.locator('a[href="/learn/vocab.html"]').click();
      await page.locator('[data-slot="slide-indicator"]').count();
      await page.locator("main button:visible").first().click();
      await page.locator("audio").count();
    }
  `;
  const hits = findForbiddenE2eLocators(specSource, "e2e/sample.spec.ts");
  assert.deepEqual(
    hits.map((h) => h.selector),
    [".card", "div.card-body", "main > .btn", "[class*='btn']"]
  );
});

test("inspectEslintDisables counts valid next-line disables, ignores strings, and rejects block disables", () => {
  const source = `
    export function Demo() {
      const note = "/* eslint-disable @next/next/no-img-element */";
      // eslint-disable-next-line @next/next/no-img-element -- cần URL ký sẵn
      return { note };
    }
    /* eslint-disable no-console */
    console.log("x");
  `;
  const result = inspectEslintDisables(source, "src/demo.tsx");
  assert.equal(result.count, 2);
  assert.equal(result.violations.length, 1);
  assert.match(
    result.violations[0],
    /File-wide or block eslint-disable forbidden/
  );
});

test("evaluateBuildRatchet catches missing routes, dropped HTML count, and Landing JS budget overruns", () => {
  const root = mkdtempSync(join(tmpdir(), "me-build-ratchet-"));
  try {
    const appDir = join(root, "app");
    const outDir = join(root, "out");
    const chunksDir = join(outDir, "_next", "static", "chunks");
    mkdirSync(join(appDir, "(auth)", "login"), { recursive: true });
    mkdirSync(join(appDir, "privacy"), { recursive: true });
    mkdirSync(chunksDir, { recursive: true });

    writeFileSync(join(appDir, "page.tsx"), "export default function Home(){}");
    writeFileSync(
      join(appDir, "(auth)", "login", "page.tsx"),
      "export default function Login(){}"
    );
    writeFileSync(
      join(appDir, "privacy", "page.tsx"),
      "export default function Privacy(){}"
    );

    const sharedChunk = "/_next/static/chunks/shared.js";
    const landingChunk = "/_next/static/chunks/landing.js";
    const privacyChunk = "/_next/static/chunks/privacy.js";
    writeFileSync(
      join(outDir, "_next", "static", "chunks", "shared.js"),
      "console.log('shared');"
    );
    writeFileSync(
      join(outDir, "_next", "static", "chunks", "landing.js"),
      "console.log('landing');"
    );
    writeFileSync(
      join(outDir, "_next", "static", "chunks", "privacy.js"),
      "console.log('privacy');"
    );

    writeFileSync(
      join(outDir, "index.html"),
      `<script src="${sharedChunk}"></script><script src="${landingChunk}"></script>`
    );
    writeFileSync(
      join(outDir, "privacy.html"),
      `<script src="${sharedChunk}"></script><script src="${privacyChunk}"></script>`
    );
    writeFileSync(join(outDir, "login.html"), "");
    writeFileSync(join(outDir, "404.html"), "");
    writeFileSync(join(outDir, "_not-found.html"), "");

    const passReport = evaluateBuildRatchet({
      outDir,
      appDir,
      minHtmlCount: 5,
      maxLandingIncrementalBytes: 30 * 1024,
      maxLandingTotalBytes: 260 * 1024,
    });
    assert.equal(passReport.htmlCount, 5);
    assert.deepEqual(passReport.incrementalChunks, [landingChunk]);

    assert.throws(
      () =>
        evaluateBuildRatchet({
          outDir,
          appDir,
          minHtmlCount: 6,
        }),
      /Exported HTML count regressed/
    );

    // Tạo dữ liệu ngẫu nhiên không nén được (> 30 KB gzip) để vượt ngân sách Landing JS.
    const uncompressible = randomBytes(48_000).toString("base64");
    writeFileSync(
      join(outDir, "_next", "static", "chunks", "landing.js"),
      `window.__x="${uncompressible}";`
    );
    assert.throws(
      () =>
        evaluateBuildRatchet({
          outDir,
          appDir,
          minHtmlCount: 5,
          maxLandingIncrementalBytes: 30 * 1024,
          maxLandingTotalBytes: 260 * 1024,
        }),
      /Landing incremental JS budget exceeded/
    );
    assert.throws(
      () =>
        evaluateBuildRatchet({
          outDir,
          appDir,
          minHtmlCount: 5,
          maxLandingIncrementalBytes: 100 * 1024,
          maxLandingTotalBytes: 20 * 1024,
        }),
      /Landing total modern JS budget exceeded/
    );

    rmSync(join(outDir, "login.html"));
    assert.throws(
      () =>
        evaluateBuildRatchet({
          outDir,
          appDir,
          minHtmlCount: 4,
          maxLandingIncrementalBytes: 100 * 1024,
          maxLandingTotalBytes: 260 * 1024,
        }),
      /Missing exported HTML route: login\.html/
    );
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test("parseTapSummary parses Node test TAP totals", () => {
  const tap = `
TAP version 13
ok 1 - inner suite
    # pass 2
    # fail 0
# tests 38
# pass 38
# fail 0
`;
  assert.deepEqual(parseTapSummary(tap), { pass: 38, fail: 0 });
  assert.throws(
    () => parseTapSummary("TAP version 13\n"),
    /Missing TAP summary/
  );
});
