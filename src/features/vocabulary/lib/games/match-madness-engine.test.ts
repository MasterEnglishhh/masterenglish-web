import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { MatchMadnessEngine, MATCH_SLOTS } from "./match-madness-engine.ts";
import type { GameWordItem } from "../../types/vocab-games.ts";

function makeWords(count: number): GameWordItem[] {
  return Array.from({ length: count }, (_, i) => ({
    wordSenseId: `id-${i}`,
    headword: `word${i}`,
    normalizedWord: `word${i}`,
    meaningVi: `nghĩa ${i}`,
    ipa: null,
    partOfSpeech: "NOUN",
    audioUrl: null,
    exampleEn: null,
  }));
}

describe("match-madness-engine", () => {
  it("initializes 5 unique pairs without duplicate meanings", () => {
    const engine = new MatchMadnessEngine(makeWords(12));
    assert.equal(engine.leftSlots.length, MATCH_SLOTS);
    assert.equal(engine.rightSlots.length, MATCH_SLOTS);
    const meanings = new Set(engine.rightSlots.map((s) => s.label));
    assert.equal(meanings.size, MATCH_SLOTS);
  });

  it("awards points, refills without duplicate meanings, and triggers fever at 10 streak", () => {
    const engine = new MatchMadnessEngine(makeWords(20));
    engine.remainingMs = 50_000;

    for (let step = 0; step < 10; step++) {
      const leftIdx = 0;
      const targetId = engine.leftSlots[leftIdx].wordSenseId;
      const rightIdx = engine.rightSlots.findIndex((r) => r.wordSenseId === targetId);
      const res = engine.attemptMatch(leftIdx, rightIdx);
      assert.equal(res.matched, true);
      if (step === 9) {
        assert.equal(res.feverTriggered, true);
        assert.equal(engine.remainingMs, 55_000);
      }
      engine.refillMatched(leftIdx, rightIdx);
      const uniqueIds = new Set(engine.leftSlots.map((s) => s.wordSenseId));
      assert.equal(uniqueIds.size, MATCH_SLOTS);
    }
  });
});
