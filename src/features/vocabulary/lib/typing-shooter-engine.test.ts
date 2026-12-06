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

describe("typing-shooter-engine (horizontal)", () => {
  it("sanitizeTargetWord strips annotations and extra spaces", () => {
    assert.equal(sanitizeTargetWord("run (v.)"), "run");
    assert.equal(sanitizeTargetWord("  In-Depth (adj.) "), "in-depth");
  });

  it("calculates WPM, accuracy and combo multipliers", () => {
    assert.equal(calculateWpm(25, 60000), 5);
    assert.equal(calculateAccuracy(18, 20), 90);
    assert.equal(getComboMultiplier(80), 4);
  });

  it("locks onto the nearest horizontal enemy (smallest x) and unlocks on Escape", () => {
    const engine = new TypingShooterEngine({
      mode: "SPEED_STRIKE",
      difficulty: "STANDARD",
      words: [makeWord("apple"), makeWord("anchor")],
      arenaWidth: 860,
      arenaHeight: 560,
    });
    engine.start();
    stepFrames(engine, 450);
    stepFrames(engine, 2500);

    assert.ok(engine.enemies.length >= 1);
    const nearest = [...engine.enemies].sort((a, b) => a.x - b.x)[0];
    assert.equal(engine.handleKey(nearest.word.normalizedWord[0]), true);
    assert.equal(engine.lockedEnemyId, nearest.id);

    engine.handleKey("Escape");
    assert.equal(engine.lockedEnemyId, null);
  });

  it("ramps speed over time and activates horizontal EMP when x <= 58% width", () => {
    const engine = new TypingShooterEngine({
      mode: "SPEED_STRIKE",
      difficulty: "STANDARD",
      words: [makeWord("alpha"), makeWord("bravo")],
      arenaWidth: 860,
      arenaHeight: 560,
    });
    engine.start();
    const initialRamp = engine.getTimeRamp();
    stepFrames(engine, 450);
    assert.ok(engine.enemies.length >= 1);

    stepFrames(engine, 2_000);
    assert.ok(engine.getTimeRamp() > initialRamp);
    assert.ok(engine.enemies.length >= 1);

    engine.enemies[0].x = 300; // <= 860 * 0.58
    engine.empCharge = EMP_CHARGE_MAX;
    const cleared = engine.activateEmp();
    assert.ok(cleared >= 1);
    assert.equal(engine.empCharge, 0);
  });

  it("spawns a short minion when Wave 5 Boss reaches 50% typed", () => {
    const engine = new TypingShooterEngine({
      mode: "SPEED_STRIKE",
      difficulty: "STANDARD",
      words: [makeWord("adventure"), makeWord("sky"), makeWord("sun")],
      arenaWidth: 860,
      arenaHeight: 560,
    });
    engine.start();
    engine.wave = 5;
    stepFrames(engine, 450);
    const boss = engine.enemies.find((e) => e.kind === "CARRIER");
    assert.ok(boss);

    const beforeCount = engine.enemies.length;
    const half = Math.ceil(boss.word.normalizedWord.length / 2);
    for (let i = 0; i < half; i++) {
      engine.handleKey(boss.word.normalizedWord[i]);
    }
    assert.equal(boss.spawnedMinion, true);
    assert.ok(engine.enemies.length > beforeCount);
  });

  it("keeps RECALL_RAIN speed steady across waves and time", () => {
    const engine = new TypingShooterEngine({
      mode: "RECALL_RAIN",
      difficulty: "STANDARD",
      words: [makeWord("banana"), makeWord("orange")],
      arenaWidth: 860,
      arenaHeight: 560,
    });
    engine.start();
    stepFrames(engine, 450);
    const wave1Speed = engine.enemies[0]?.speed;
    assert.ok(wave1Speed && wave1Speed > 0);
    assert.equal(engine.getTimeRamp(), 1);

    engine.wave = 6;
    engine.enemies = [];
    stepFrames(engine, 60_000);
    assert.equal(engine.getTimeRamp(), 1);
    const wave6Speed = engine.enemies[0]?.speed;
    assert.ok(wave6Speed && Math.abs(wave6Speed - wave1Speed) < 0.01);
  });

  it("holds enemy spawning until countdown completes and ignores Space when EMP is not full", () => {
    const engine = new TypingShooterEngine({
      mode: "SPEED_STRIKE",
      difficulty: "STANDARD",
      words: [makeWord("alpha"), makeWord("bravo")],
      arenaWidth: 860,
      arenaHeight: 560,
      countdownMs: 1000,
    });
    engine.start();
    stepFrames(engine, 800);
    assert.equal(engine.enemies.length, 0);
    assert.equal(engine.handleKey("a"), false);

    stepFrames(engine, 700);
    assert.ok(engine.enemies.length >= 1);

    engine.combo = 5;
    engine.empCharge = 2;
    assert.equal(engine.handleKey(" "), false);
    assert.equal(engine.combo, 5);
    assert.equal(engine.totalKeystrokes, 0);
  });

  it("cycles targets and deduplicates missedWords in summary", () => {
    const repeated = makeWord("anchor");
    const other = makeWord("beacon");
    const engine = new TypingShooterEngine({
      mode: "SPEED_STRIKE",
      difficulty: "STANDARD",
      words: [repeated, other],
      arenaWidth: 860,
      arenaHeight: 560,
    });
    engine.start();
    stepFrames(engine, 450);
    stepFrames(engine, 3500);
    assert.ok(engine.enemies.length >= 2);
    assert.equal(engine.cycleTarget(), true);
    const firstId = engine.lockedEnemyId;
    assert.equal(engine.cycleTarget(), true);
    assert.notEqual(engine.lockedEnemyId, firstId);

    // Force same word to escape twice
    engine.enemies[0].word = repeated;
    engine.enemies[0].x = 40;
    engine.enemies[1].word = repeated;
    engine.enemies[1].x = 40;
    stepFrames(engine, 50);

    const summary = engine.getSummary();
    assert.equal(summary.missedWords.length, 1);
    assert.equal(summary.missedWords[0].wordSenseId, repeated.wordSenseId);
  });

  it("allows up to 5 missed words before ending in SUMMARY", () => {
    const engine = new TypingShooterEngine({
      mode: "SPEED_STRIKE",
      difficulty: "STANDARD",
      words: [makeWord("alpha"), makeWord("bravo"), makeWord("charlie")],
      arenaWidth: 860,
      arenaHeight: 560,
    });
    engine.start();
    assert.equal(engine.shields, 5);
    for (let i = 1; i <= 4; i++) {
      stepFrames(engine, 1800);
      assert.ok(engine.enemies.length >= 1);
      engine.enemies[0].x = 40;
      stepFrames(engine, 50);
      assert.equal(engine.shields, 5 - i);
      assert.equal(engine.phase, "PLAYING");
    }
    stepFrames(engine, 1800);
    engine.enemies[0].x = 40;
    stepFrames(engine, 50);
    assert.equal(engine.shields, 0);
    assert.equal(engine.phase, "SUMMARY");
  });
});
