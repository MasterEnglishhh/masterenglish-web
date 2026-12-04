import { test } from "node:test";
import assert from "node:assert/strict";
import { dateRange } from "./date-range.ts";

const today = "2026-12-04";

test("date range follows the backend rules before any request", () => {
  assert.deepEqual(dateRange("", "", today), {});
  assert.deepEqual(dateRange("2026-11-01", "2026-12-04", today), {
    range: { from: "2026-11-01", to: "2026-12-04" },
  });
  for (const [from, to] of [
    ["2026-11-01", ""],
    ["2026-12-02", "2026-12-01"],
    ["2026-12-01", "2026-12-05"],
    ["2025-12-01", "2026-12-04"],
    ["abc", "2026-12-04"],
  ]) {
    const result = dateRange(from, to, today);
    assert.equal(result.range, undefined, `${from}..${to}`);
    assert.ok(result.error, `${from}..${to}`);
  }
  assert.ok(dateRange("2025-12-04", "2026-12-04", today).range);
});
