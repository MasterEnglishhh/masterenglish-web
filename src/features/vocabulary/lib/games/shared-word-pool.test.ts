import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { buildClozeSentence, pickDistractors } from "./shared-word-pool.ts";
import type { GameWordItem } from "../../types/vocab-games.ts";

function makeItem(id: string, word: string, meaningVi: string, pos = "NOUN", exampleEn: string | null = null): GameWordItem {
  return {
    wordSenseId: id,
    headword: word,
    normalizedWord: word,
    meaningVi,
    ipa: null,
    partOfSpeech: pos,
    audioUrl: null,
    exampleEn,
  };
}

describe("shared-word-pool", () => {
  it("pickDistractors excludes duplicate meanings and prioritizes same partOfSpeech", () => {
    const target = makeItem("1", "apple", "quả táo", "NOUN");
    const pool = [
      target,
      makeItem("2", "apple-dup", "quả táo", "NOUN"),
      makeItem("3", "river", "dòng sông", "NOUN"),
      makeItem("4", "run", "chạy", "VERB"),
      makeItem("5", "star", "ngôi sao", "NOUN"),
    ];
    const picked = pickDistractors(target, pool, 2);
    assert.equal(picked.length, 2);
    assert.ok(picked.every((p) => p.meaningVi !== "quả táo"));
    assert.ok(picked.every((p) => p.partOfSpeech === "NOUN"));
  });

  it("buildClozeSentence masks target word and returns null when missing", () => {
    const withExample = makeItem("1", "rocket", "tên lửa", "NOUN", "The rocket launched into space.");
    assert.equal(buildClozeSentence(withExample), "The _____ launched into space.");

    const noExample = makeItem("2", "sky", "bầu trời", "NOUN", null);
    assert.equal(buildClozeSentence(noExample), null);
  });
});
