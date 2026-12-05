import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  calculateAccuracy,
  calculateWpm,
  EMP_CHARGE_MAX,
  getComboMultiplier,
  sanitizeTargetWord,
  TypingShooterEngine,
} from "./typing-shooter-engine.ts";
import type { ShooterWordItem } from "../types/typing-shooter.ts";

function makeWord(raw: string, meaningVi = "nghĩa"): ShooterWordItem {
  return {
    wordSenseId: `ws-${raw}`,
    headword: raw,
    normalizedWord: sanitizeTargetWord(raw),
    meaningVi,
    ipa: "/test/",
    partOfSpeech: "n.",
    audioUrl: null,
  };
}

function stepFrames(engine: TypingShooterEngine, totalMs: number): void {
  let remaining = totalMs;
  while (remaining > 0) {
    const step = Math.min(remaining, 50);
    engine.update(step);
    remaining -= step;
  }
}

describe("typing-shooter-engine", () => {
  it("sanitizeTargetWord strips annotations and extra spaces", () => {
    assert.equal(sanitizeTargetWord("run (v.)"), "run");
    assert.equal(sanitizeTargetWord("  In-Depth (adj.) "), "in-depth");
    assert.equal(sanitizeTargetWord("take care (phr.)"), "take care");
  });

  it("calculates WPM, accuracy and combo multipliers", () => {
    assert.equal(calculateWpm(25, 60000), 5);
    assert.equal(calculateAccuracy(18, 20), 90);
    assert.equal(getComboMultiplier(0), 1);
    assert.equal(getComboMultiplier(10), 1.5);
    assert.equal(getComboMultiplier(25), 2);
    assert.equal(getComboMultiplier(50), 3);
    assert.equal(getComboMultiplier(80), 4);
  });

  it("locks onto the nearest enemy matching initial letter and unlocks on Escape", () => {
    const engine = new TypingShooterEngine({
      mode: "SPEED_STRIKE",
      difficulty: "STANDARD",
      words: [makeWord("apple"), makeWord("anchor")],
      arenaWidth: 800,
      arenaHeight: 600,
    });
    engine.start();
    stepFrames(engine, 450); // spawn first enemy
    stepFrames(engine, 2500); // spawn second enemy

    assert.ok(engine.enemies.length >= 1);
    const first = engine.enemies[0];
    const hit = engine.handleKey(first.word.normalizedWord[0]);
    assert.equal(hit, true);
    assert.equal(engine.lockedEnemyId, first.id);

    engine.handleKey("Escape");
    assert.equal(engine.lockedEnemyId, null);
  });

  it("resets combo on wrong key and clears enemy when last char is typed", () => {
    const engine = new TypingShooterEngine({
      mode: "SPEED_STRIKE",
      difficulty: "STANDARD",
      words: [makeWord("cat")],
      arenaWidth: 800,
      arenaHeight: 600,
    });
    engine.start();
    stepFrames(engine, 450);
    assert.equal(engine.enemies.length, 1);

    assert.equal(engine.handleKey("c"), true);
    assert.equal(engine.combo, 1);

    assert.equal(engine.handleKey("z"), false);
    assert.equal(engine.combo, 0);

    assert.equal(engine.handleKey("a"), true);
    assert.equal(engine.handleKey("t"), true);
    assert.equal(engine.enemies.length, 0);
    assert.equal(engine.score, 30);
  });

  it("activates EMP when fully charged and clears enemies in danger zone", () => {
    const engine = new TypingShooterEngine({
      mode: "SPEED_STRIKE",
      difficulty: "STANDARD",
      words: [makeWord("alpha"), makeWord("bravo")],
      arenaWidth: 800,
      arenaHeight: 600,
    });
    engine.start();
    stepFrames(engine, 450);
    engine.enemies[0].y = 400; // in danger zone (>= 45% of 600)
    engine.empCharge = EMP_CHARGE_MAX;

    const cleared = engine.activateEmp();
    assert.equal(cleared, 1);
    assert.equal(engine.empCharge, 0);
    assert.equal(engine.enemies.length, 0);
  });
});
