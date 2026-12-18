import type {
  ShooterEnemy,
  ShooterMode,
  ShooterPhase,
  ShooterWordItem,
  ShooterWordOutcome,
} from "../model/typing-shooter";
import { getComboMultiplier, MAX_SHIELDS } from "./typing-shooter-utils";
export function applyCorrectKeystroke(
  target: ShooterEnemy,
  arenaWidth: number,
  elapsedMs: number,
  onBossHalfway: (boss: ShooterEnemy) => void
): void {
  if (target.firstTypedAtMs === null) target.firstTypedAtMs = elapsedMs;
  target.typedIndex += 1;
  target.flashRemainingMs = 60;
  target.knockbackOffset = Math.min(target.knockbackOffset + 7, 18);
  target.x = Math.min(arenaWidth - 24, target.x + 7);
  if (target.kind === "CIPHER" && target.typedIndex >= 2) {
    target.revealedCount = target.word.normalizedWord.length;
  }
  if (
    target.kind === "CARRIER" &&
    !target.spawnedMinion &&
    target.typedIndex >= Math.ceil(target.word.normalizedWord.length / 2)
  ) {
    target.spawnedMinion = true;
    onBossHalfway(target);
  }
}

export function findKeyCandidate(
  enemies: ShooterEnemy[],
  lockedEnemyId: number | null,
  key: string
): { target: ShooterEnemy | null; newlyLocked: boolean } {
  const locked = enemies.find((e) => e.id === lockedEnemyId) ?? null;
  if (locked) return { target: locked, newlyLocked: false };
  const candidates = enemies
    .filter((e) => e.word.normalizedWord[e.typedIndex] === key)
    .sort((a, b) => a.x - b.x);
  return candidates.length > 0
    ? { target: candidates[0], newlyLocked: true }
    : { target: null, newlyLocked: false };
}

export function cycleNextTargetId(
  enemies: ShooterEnemy[],
  lockedEnemyId: number | null
): number | null {
  if (enemies.length === 0) return null;
  const sorted = [...enemies].sort((a, b) => a.x - b.x);
  if (lockedEnemyId === null) return sorted[0].id;
  const idx = sorted.findIndex((e) => e.id === lockedEnemyId);
  return sorted[(idx + 1) % sorted.length].id;
}

export function resetEngineCounters(
  state: {
    phase: ShooterPhase;
    enemies: ShooterEnemy[];
    lockedEnemyId: number | null;
    score: number;
    combo: number;
    maxCombo: number;
    shields: number;
    wave: number;
    empCharge: number;
    freezeRemainingMs: number;
    countdownRemainingMs: number;
    powerUpBannerRemainingMs: number;
    powerUpBannerText: string | null;
    totalKeystrokes: number;
    correctKeystrokes: number;
    elapsedMs: number;
    lastMissedWord: ShooterWordItem | null;
    lastMissedBannerMs: number;
  },
  countdownMs: number
): void {
  state.phase = "PLAYING";
  state.enemies = [];
  state.lockedEnemyId = null;
  state.score = 0;
  state.combo = 0;
  state.maxCombo = 0;
  state.shields = MAX_SHIELDS;
  state.wave = 1;
  state.empCharge = 0;
  state.freezeRemainingMs = 0;
  state.countdownRemainingMs = countdownMs;
  state.powerUpBannerRemainingMs = 0;
  state.powerUpBannerText = null;
  state.totalKeystrokes = 0;
  state.correctKeystrokes = 0;
  state.elapsedMs = 0;
  state.lastMissedWord = null;
  state.lastMissedBannerMs = 0;
}

export function computeClearReward(
  enemy: ShooterEnemy,
  combo: number,
  elapsedMs: number,
  mode: ShooterMode,
  weakQueue: ShooterWordItem[],
  outcomes: ShooterWordOutcome[]
): number {
  const multiplier =
    getComboMultiplier(combo) * (enemy.kind === "CARRIER" ? 1.5 : 1);
  const points = Math.round(enemy.word.normalizedWord.length * 10 * multiplier);
  if (mode === "ENDLESS" && enemy.mistakes > 0) weakQueue.push(enemy.word);
  outcomes.push({
    word: enemy.word,
    outcome: "CLEARED",
    typedMs: Math.round(
      elapsedMs - (enemy.firstTypedAtMs ?? enemy.spawnedAtMs)
    ),
    mistakes: enemy.mistakes,
  });
  return points;
}

export function recordEscapedEnemy(
  enemy: ShooterEnemy,
  elapsedMs: number,
  mode: ShooterMode,
  weakQueue: ShooterWordItem[],
  outcomes: ShooterWordOutcome[]
): void {
  if (mode === "ENDLESS") weakQueue.push(enemy.word);
  outcomes.push({
    word: enemy.word,
    outcome: "MISSED",
    typedMs: Math.round(elapsedMs - enemy.spawnedAtMs),
    mistakes: enemy.mistakes,
  });
}
