import type {
  PowerUpType,
  ShooterDifficulty,
  ShooterEnemy,
  ShooterHudSnapshot,
  ShooterMode,
  ShooterPhase,
  ShooterWavePoint,
  ShooterWordItem,
  ShooterWordOutcome,
} from "../types/typing-shooter.ts";
import {
  calculateAccuracy,
  calculateWpm,
  DEFENSE_LINE_X,
  DIFFICULTY_SPEED_FACTOR,
  EMP_CHARGE_MAX,
  getComboMultiplier,
  getNextComboMilestone,
  MAX_SHIELDS,
  OVERDRIVE_STREAK,
} from "./typing-shooter-utils.ts";

export function buildHudSnapshot(state: {
  phase: ShooterPhase;
  score: number;
  correctKeystrokes: number;
  totalKeystrokes: number;
  elapsedMs: number;
  combo: number;
  maxCombo: number;
  shields: number;
  wave: number;
  empCharge: number;
  freezeRemainingMs: number;
  waveBannerText: string | null;
  powerUpBannerText: string | null;
  countdownRemainingMs: number;
  lockedEnemyId: number | null;
  enemies: ShooterEnemy[];
  lastMissedWord: ShooterWordItem | null;
  imeWarning: boolean;
}): ShooterHudSnapshot {
  const lockedEnemy =
    state.lockedEnemyId === null
      ? null
      : state.enemies.find((e) => e.id === state.lockedEnemyId) ?? null;
  return {
    phase: state.phase,
    score: state.score,
    wpm: calculateWpm(state.correctKeystrokes, state.elapsedMs),
    accuracy: calculateAccuracy(state.correctKeystrokes, state.totalKeystrokes),
    combo: state.combo,
    maxCombo: state.maxCombo,
    multiplier: getComboMultiplier(state.combo),
    overdrive: state.combo >= OVERDRIVE_STREAK,
    shields: state.shields,
    maxShields: MAX_SHIELDS,
    wave: state.wave,
    empCharge: Math.round((state.empCharge / EMP_CHARGE_MAX) * 100),
    freezeRemainingMs: state.freezeRemainingMs,
    waveBannerText: state.waveBannerText,
    powerUpBannerText: state.powerUpBannerText,
    countdownRemainingMs: state.countdownRemainingMs,
    lockedWord: lockedEnemy ? lockedEnemy.word : null,
    nextComboMilestone: getNextComboMilestone(state.combo),
    lastMissedWord: state.lastMissedWord,
    imeWarning: state.imeWarning,
  };
}

export function stepEnemyMovement(
  enemy: ShooterEnemy,
  speedScale: number,
  dtSec: number,
  clampedDt: number,
  span: number,
  mode: ShooterMode
): boolean {
  enemy.x -= enemy.speed * speedScale * dtSec;
  if (enemy.shakeRemainingMs > 0) enemy.shakeRemainingMs = Math.max(0, enemy.shakeRemainingMs - clampedDt);
  if (enemy.flashRemainingMs > 0) enemy.flashRemainingMs = Math.max(0, enemy.flashRemainingMs - clampedDt);
  if (enemy.knockbackOffset > 0) enemy.knockbackOffset = Math.max(0, enemy.knockbackOffset - 45 * dtSec);

  if (mode === "RECALL_RAIN") {
    const progress = 1 - (enemy.x - DEFENSE_LINE_X) / span;
    if (progress >= 0.75) enemy.revealedCount = Math.max(enemy.revealedCount, 2);
    else if (progress >= 0.45) enemy.revealedCount = Math.max(enemy.revealedCount, 1);
  }
  return enemy.x <= DEFENSE_LINE_X;
}

export function nextSpawnIntervalMs(
  wasEmptyEarly: boolean,
  mode: ShooterMode,
  wave: number,
  timeRamp: number,
  difficulty: ShooterDifficulty
): number {
  if (wasEmptyEarly) return 450;
  const baseInterval =
    mode === "RECALL_RAIN" ? 1050 : Math.max(650, 1150 - (wave - 1) * 80) / timeRamp;
  return baseInterval / DIFFICULTY_SPEED_FACTOR[difficulty];
}

export function createWaveSnapshot(
  wave: number,
  correctKeystrokes: number,
  elapsedMs: number,
  totalKeystrokes: number
): ShooterWavePoint {
  return {
    wave,
    wpm: calculateWpm(correctKeystrokes, elapsedMs),
    accuracy: calculateAccuracy(correctKeystrokes, totalKeystrokes),
  };
}

export function resolvePowerUpEffect(
  type: PowerUpType,
  enemies: ShooterEnemy[],
  shields: number
): { freezeMs?: number; nextShields?: number; bannerText: string } {
  if (type === "FREEZE") {
    return { freezeMs: 5000, bannerText: "Đóng băng 5 giây!" };
  }
  if (type === "SHIELD") {
    return { nextShields: Math.min(MAX_SHIELDS, shields + 1), bannerText: "+1 Khiên bảo vệ!" };
  }
  for (const enemy of enemies) enemy.revealedCount = Math.max(enemy.revealedCount, 3);
  return { bannerText: "Gợi ý ký tự!" };
}

export function executeEmpWave(
  enemies: ShooterEnemy[],
  arenaWidth: number,
  lockedEnemyId: number | null,
  elapsedMs: number,
  outcomes: ShooterWordOutcome[]
): { remaining: ShooterEnemy[]; clearedCount: number; scoreGain: number; clearLocked: boolean } {
  const dangerX = arenaWidth * 0.58;
  const targets = enemies.filter((e) => e.x <= dangerX);
  const remaining = enemies.filter((e) => e.x > dangerX);
  let scoreGain = 0;
  let clearLocked = false;
  for (const target of targets) {
    if (target.id === lockedEnemyId) clearLocked = true;
    scoreGain += target.word.normalizedWord.length * 10;
    outcomes.push({
      word: target.word,
      outcome: "CLEARED",
      typedMs: Math.round(elapsedMs - target.spawnedAtMs),
      mistakes: target.mistakes,
    });
  }
  return { remaining, clearedCount: targets.length, scoreGain, clearLocked };
}

export function decayEngineTimers(
  clampedDt: number,
  state: {
    freezeRemainingMs: number;
    waveBannerRemainingMs: number;
    waveBannerText: string | null;
    powerUpBannerRemainingMs: number;
    powerUpBannerText: string | null;
    lastMissedBannerMs: number;
    lastMissedWord: ShooterWordItem | null;
  }
): void {
  if (state.freezeRemainingMs > 0) {
    state.freezeRemainingMs = Math.max(0, state.freezeRemainingMs - clampedDt);
  }
  if (state.waveBannerRemainingMs > 0) {
    state.waveBannerRemainingMs = Math.max(0, state.waveBannerRemainingMs - clampedDt);
    if (state.waveBannerRemainingMs === 0) state.waveBannerText = null;
  }
  if (state.powerUpBannerRemainingMs > 0) {
    state.powerUpBannerRemainingMs = Math.max(0, state.powerUpBannerRemainingMs - clampedDt);
    if (state.powerUpBannerRemainingMs === 0) state.powerUpBannerText = null;
  }
  if (state.lastMissedBannerMs > 0) {
    state.lastMissedBannerMs = Math.max(0, state.lastMissedBannerMs - clampedDt);
    if (state.lastMissedBannerMs === 0) state.lastMissedWord = null;
  }
}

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
  const multiplier = getComboMultiplier(combo) * (enemy.kind === "CARRIER" ? 1.5 : 1);
  const points = Math.round(enemy.word.normalizedWord.length * 10 * multiplier);
  if (mode === "ENDLESS" && enemy.mistakes > 0) weakQueue.push(enemy.word);
  outcomes.push({
    word: enemy.word,
    outcome: "CLEARED",
    typedMs: Math.round(elapsedMs - (enemy.firstTypedAtMs ?? enemy.spawnedAtMs)),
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
