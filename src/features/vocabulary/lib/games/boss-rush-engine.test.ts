import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { BossRushEngine } from "./boss-rush-engine.ts";
import type { GameWordItem } from "../../types/vocab-games.ts";

function makeWords(count: number): GameWordItem[] {
  return Array.from({ length: count }, (_, i) => ({
    wordSenseId: `ws-${i}`,
    headword: `word${i}`,
    normalizedWord: `word${i}`,
    meaningVi: `nghĩa ${i}`,
    ipa: null,
    partOfSpeech: "NOUN",
    audioUrl: null,
    exampleEn: null, // Verify fallback when exampleEn is missing
  }));
}

describe("boss-rush-engine", () => {
  it("falls back cleanly when exampleEn/audioUrl are missing and triggers crit on fast answer", () => {
    const engine = new BossRushEngine(makeWords(8));
    assert.ok(engine.currentQuestion);
    const q = engine.currentQuestion;
    const res = engine.submitAnswer(q.correctAnswer, 1200);
    assert.equal(res.correct, true);
    assert.equal(res.isCrit, true);
    assert.ok(res.damageDealt > 25);
  });

  it("defeats floor 1 boss, offers 3 upgrades, and advances to floor 2", () => {
    const engine = new BossRushEngine(makeWords(10));
    while (engine.status === "FIGHTING") {
      const q = engine.currentQuestion!;
      engine.submitAnswer(q.correctAnswer, 1500);
    }
    assert.equal(engine.status, "PICK_UPGRADE");
    const choices = engine.getUpgradeChoices();
    assert.equal(choices.length, 3);

    engine.pickUpgrade(choices[0].id);
    assert.equal(engine.floor, 2);
    assert.equal(engine.status, "FIGHTING");
  });
});
