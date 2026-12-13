import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { existsSync, readdirSync, readFileSync, rmSync } from "node:fs";
import { createRequire } from "node:module";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

export const MIN_VITEST_PASS = 435;
export const MIN_NODE_TEST_PASS = 38;

/** Trích số ca `# pass` và `# fail` từ output TAP của `node --test`. */
export function parseTapSummary(tapText) {
  const passMatches = [...tapText.matchAll(/^# pass (\d+)\r?$/gm)];
  const failMatches = [...tapText.matchAll(/^# fail (\d+)\r?$/gm)];
  assert.ok(
    passMatches.length > 0 && failMatches.length > 0,
    "Missing TAP summary (# pass / # fail)"
  );
  return {
    pass: Number(passMatches[passMatches.length - 1][1]),
    fail: Number(failMatches[failMatches.length - 1][1]),
  };
}

function resolveVitestEntry() {
  const require = createRequire(import.meta.url);
  const pkgPath = require.resolve("vitest/package.json");
  const pkg = JSON.parse(readFileSync(pkgPath, "utf8"));
  const binRel = typeof pkg.bin === "string" ? pkg.bin : pkg.bin?.vitest;
  assert.ok(binRel, "Unable to locate Vitest CLI entrypoint");
  return resolve(dirname(pkgPath), binRel);
}

export function runTestRatchet() {
  const stamp = `${process.pid}-${Date.now()}`;
  const vitestJsonPath = join(tmpdir(), `me-vitest-${stamp}.json`);
  const nodeTapPath = join(tmpdir(), `me-nodetest-${stamp}.tap`);

  try {
    const vitestBin = resolveVitestEntry();
    const vitestRun = spawnSync(
      process.execPath,
      [
        vitestBin,
        "run",
        "--reporter=default",
        "--reporter=json",
        `--outputFile=${vitestJsonPath}`,
      ],
      { stdio: "inherit" }
    );
    if (vitestRun.error) throw vitestRun.error;
    assert.equal(
      vitestRun.status,
      0,
      `Vitest exited with status ${vitestRun.status}`
    );

    const vitestReport = JSON.parse(readFileSync(vitestJsonPath, "utf8"));
    assert.equal(vitestReport.success, true, "Vitest reported failure");
    assert.equal(
      vitestReport.numFailedTests,
      0,
      `Vitest had ${vitestReport.numFailedTests} failed tests`
    );
    assert.ok(
      vitestReport.numPassedTests >= MIN_VITEST_PASS,
      `Vitest pass count regressed (${vitestReport.numPassedTests} < ${MIN_VITEST_PASS})`
    );

    const testsDir = resolve("tests");
    const nodeTestFiles = readdirSync(testsDir)
      .filter((name) => /\.test\.(ts|mjs)$/.test(name))
      .sort()
      .map((name) => join("tests", name));
    assert.ok(nodeTestFiles.length > 0, "No test files found in tests/");

    const nodeRun = spawnSync(
      process.execPath,
      [
        "--test",
        "--test-reporter=spec",
        "--test-reporter-destination=stdout",
        "--test-reporter=tap",
        `--test-reporter-destination=${nodeTapPath}`,
        ...nodeTestFiles,
      ],
      { stdio: "inherit" }
    );
    if (nodeRun.error) throw nodeRun.error;

    const tapSummary = existsSync(nodeTapPath)
      ? parseTapSummary(readFileSync(nodeTapPath, "utf8"))
      : { pass: 0, fail: 1 };

    assert.equal(
      nodeRun.status,
      0,
      `node --test exited with status ${nodeRun.status} (pass=${tapSummary.pass}, fail=${tapSummary.fail})`
    );
    assert.equal(
      tapSummary.fail,
      0,
      `node --test had ${tapSummary.fail} failed tests`
    );
    assert.ok(
      tapSummary.pass >= MIN_NODE_TEST_PASS,
      `node --test pass count regressed (${tapSummary.pass} < ${MIN_NODE_TEST_PASS})`
    );

    return {
      vitestPassed: vitestReport.numPassedTests,
      minVitestPass: MIN_VITEST_PASS,
      nodeTestPassed: tapSummary.pass,
      minNodeTestPass: MIN_NODE_TEST_PASS,
    };
  } finally {
    rmSync(vitestJsonPath, { force: true });
    rmSync(nodeTapPath, { force: true });
  }
}

if (
  process.argv[1] &&
  resolve(process.argv[1]) === fileURLToPath(import.meta.url)
) {
  console.log(JSON.stringify(runTestRatchet(), null, 2));
}
