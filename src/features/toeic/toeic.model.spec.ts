import assert from "node:assert/strict";
import { describe, it } from "vitest";
import { formatDuration, parseToeicCatalogQuery } from "./toeic.model";

describe("toeic.model", () => {
  it("parses and sanitizes TOEIC catalog URL parameters via Zod", () => {
    const valid = parseToeicCatalogQuery(
      new URLSearchParams("q=ETS&part=5&difficulty=HARD&page=2")
    );
    assert.deepEqual(valid, {
      q: "ETS",
      part: "5",
      difficulty: "HARD",
      page: 2,
    });

    const invalid = parseToeicCatalogQuery(
      new URLSearchParams("part=99&difficulty=INVALID&page=-3")
    );
    assert.deepEqual(invalid, {
      q: "",
      part: "",
      difficulty: "",
      page: 0,
    });
  });

  it("formats durations consistently", () => {
    assert.equal(formatDuration(null), "—");
    assert.equal(formatDuration(45), "45 giây");
    assert.equal(formatDuration(120), "2 phút");
    assert.equal(formatDuration(125), "2 phút 5 giây");
  });
});
