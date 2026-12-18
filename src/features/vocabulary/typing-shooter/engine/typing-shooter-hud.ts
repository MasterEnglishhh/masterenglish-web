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
} from "../model/typing-shooter";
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
} from "./typing-shooter-utils";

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
      : (state.enemies.find((e) => e.id === state.lockedEnemyId) ?? null);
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
  if (enemy.shakeRemainingMs > 0)
    enemy.shakeRemainingMs = Math.max(0, enemy.shakeRemainingMs - clampedDt);
  if (enemy.flashRemainingMs > 0)
    enemy.flashRemainingMs = Math.max(0, enemy.flashRemainingMs - clampedDt);
  if (enemy.knockbackOffset > 0)
    enemy.knockbackOffset = Math.max(0, enemy.knockbackOffset - 45 * dtSec);

  if (mode === "RECALL_RAIN") {
    const progress = 1 - (enemy.x - DEFENSE_LINE_X) / span;
    if (progress >= 0.75)
      enemy.revealedCount = Math.max(enemy.revealedCount, 2);
    else if (progress >= 0.45)
      enemy.revealedCount = Math.max(enemy.revealedCount, 1);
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
    mode === "RECALL_RAIN"
      ? 1050
      : Math.max(650, 1150 - (wave - 1) * 80) / timeRamp;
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
    return {
      nextShields: Math.min(MAX_SHIELDS, shields + 1),
      bannerText: "+1 Khiên bảo vệ!",
    };
  }
  for (const enemy of enemies)
    enemy.revealedCount = Math.max(enemy.revealedCount, 3);
  return { bannerText: "Gợi ý ký tự!" };
}

export function executeEmpWave(
  enemies: ShooterEnemy[],
  arenaWidth: number,
  lockedEnemyId: number | null,
  elapsedMs: number,
  outcomes: ShooterWordOutcome[]
): {
  remaining: ShooterEnemy[];
  clearedCount: number;
  scoreGain: number;
  clearLocked: boolean;
} {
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
    state.waveBannerRemainingMs = Math.max(
      0,
      state.waveBannerRemainingMs - clampedDt
    );
    if (state.waveBannerRemainingMs === 0) state.waveBannerText = null;
  }
  if (state.powerUpBannerRemainingMs > 0) {
    state.powerUpBannerRemainingMs = Math.max(
      0,
      state.powerUpBannerRemainingMs - clampedDt
    );
    if (state.powerUpBannerRemainingMs === 0) state.powerUpBannerText = null;
  }
  if (state.lastMissedBannerMs > 0) {
    state.lastMissedBannerMs = Math.max(
      0,
      state.lastMissedBannerMs - clampedDt
    );
    if (state.lastMissedBannerMs === 0) state.lastMissedWord = null;
  }
}
