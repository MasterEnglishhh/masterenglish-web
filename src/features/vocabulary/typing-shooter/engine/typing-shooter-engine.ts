import type {
  PowerUpType,
  ShooterEnemy,
  ShooterHudSnapshot,
  ShooterSessionSummary,
  ShooterWordItem,
} from "../model/typing-shooter";
import { DEFENSE_LINE_X, EMP_CHARGE_MAX, LANES } from "./typing-shooter-utils";
import {
  buildShooterSummary,
  createMinionEnemy,
  createSpawnedEnemy,
  selectNextShooterWord,
} from "./typing-shooter-spawner";
import {
  applyCorrectKeystroke,
  computeClearReward,
  findKeyCandidate,
  recordEscapedEnemy,
} from "./engine-rules";
import {
  buildHudSnapshot,
  createWaveSnapshot,
  decayEngineTimers,
  executeEmpWave,
  nextSpawnIntervalMs,
  resolvePowerUpEffect,
  stepEnemyMovement,
} from "./typing-shooter-hud";
import { ShooterState } from "./shooter-state";

export type { EngineConfig, EngineCallbacks } from "./shooter-state";
export {
  calculateAccuracy,
  calculateWpm,
  DEFENSE_LINE_X,
  EMP_CHARGE_MAX,
  getComboMultiplier,
  getNextComboMilestone,
  LANES,
  MAX_SHIELDS,
  OVERDRIVE_STREAK,
  sanitizeTargetWord,
} from "./typing-shooter-utils";

export class TypingShooterEngine extends ShooterState {
  public activateEmp(): number {
    if (this.phase !== "PLAYING" || this.empCharge < EMP_CHARGE_MAX) return 0;
    this.empCharge = 0;
    const result = executeEmpWave(
      this.enemies,
      this.arenaWidth,
      this.lockedEnemyId,
      this.elapsedMs,
      this.outcomes
    );
    this.enemies = result.remaining;
    if (result.clearLocked) this.lockedEnemyId = null;
    this.score += result.scoreGain;
    this.callbacks.onEmpActivated?.(result.clearedCount);
    return result.clearedCount;
  }

  public handleKey(rawKey: string): boolean {
    if (this.phase !== "PLAYING" || this.countdownRemainingMs > 0) return false;
    if (rawKey === "Escape" || rawKey === "Backspace") {
      this.unlockTarget();
      return true;
    }
    if (rawKey === "Enter") return this.activateEmp() > 0;

    const key = rawKey.toLowerCase();
    if (key.length !== 1 || !/[a-z '-]/.test(key)) return false;
    if (key === " " && this.lockedEnemyId === null) {
      if (this.empCharge >= EMP_CHARGE_MAX) return this.activateEmp() > 0;
      return false;
    }

    this.totalKeystrokes += 1;
    const found = findKeyCandidate(this.enemies, this.lockedEnemyId, key);
    if (!found.target) {
      this.combo = 0;
      this.callbacks.onKeyMiss?.(null, key);
      return false;
    }
    const target = found.target;
    if (found.newlyLocked) this.lockedEnemyId = target.id;

    if (key === target.word.normalizedWord[target.typedIndex]) {
      applyCorrectKeystroke(target, this.arenaWidth, this.elapsedMs, (boss) =>
        this.spawnMinionFromBoss(boss)
      );
      this.correctKeystrokes += 1;
      this.combo += 1;
      if (this.combo > this.maxCombo) this.maxCombo = this.combo;
      if (this.empCharge < EMP_CHARGE_MAX) this.empCharge += 1;

      this.callbacks.onKeyHit?.(target, target.typedIndex - 1, this.combo);
      if (target.typedIndex >= target.word.normalizedWord.length)
        this.clearEnemy(target);
      return true;
    }

    target.mistakes += 1;
    target.shakeRemainingMs = 120;
    this.combo = 0;
    this.callbacks.onKeyMiss?.(target, key);
    return false;
  }

  public update(dtMs: number): void {
    if (this.phase !== "PLAYING") return;
    const clampedDt = Math.min(Math.max(dtMs, 0), 50);
    if (this.countdownRemainingMs > 0) {
      this.countdownRemainingMs = Math.max(
        0,
        this.countdownRemainingMs - clampedDt
      );
      return;
    }
    const dtSec = clampedDt / 1000;
    this.elapsedMs += clampedDt;
    this.waveElapsedMs += clampedDt;
    decayEngineTimers(clampedDt, this);

    const speedScale =
      (this.freezeRemainingMs > 0 ? 0.4 : 1) * this.getTimeRamp();
    const span = Math.max(this.arenaWidth - DEFENSE_LINE_X, 1);
    const remaining: ShooterEnemy[] = [];

    for (const enemy of this.enemies) {
      if (
        stepEnemyMovement(enemy, speedScale, dtSec, clampedDt, span, this.mode)
      ) {
        this.handleEnemyEscaped(enemy);
      } else {
        remaining.push(enemy);
      }
    }
    this.enemies = remaining;
    if (this.phase !== "PLAYING") return;

    if (this.waveElapsedMs >= 40000 || this.waveClearedCount >= 12)
      this.advanceWave();

    this.spawnTimerMs -= clampedDt;
    const maxConcurrent =
      this.mode === "RECALL_RAIN"
        ? 6
        : Math.min(5 + Math.floor(this.wave / 2), 8);
    if (this.spawnTimerMs <= 0 && this.enemies.length < maxConcurrent) {
      const wasEmptyEarly = this.enemies.length === 0 && this.elapsedMs < 600;
      this.spawnEnemy();
      this.spawnTimerMs = nextSpawnIntervalMs(
        wasEmptyEarly,
        this.mode,
        this.wave,
        this.getTimeRamp(),
        this.difficulty
      );
    }
  }

  public getHudSnapshot(): ShooterHudSnapshot {
    return buildHudSnapshot(this);
  }

  public getSummary(): ShooterSessionSummary {
    return buildShooterSummary({
      outcomes: this.outcomes,
      score: this.score,
      correctKeystrokes: this.correctKeystrokes,
      totalKeystrokes: this.totalKeystrokes,
      elapsedMs: this.elapsedMs,
      maxCombo: this.maxCombo,
      wave: this.wave,
      waveHistory: this.waveHistory,
    });
  }

  private clearEnemy(enemy: ShooterEnemy): void {
    this.enemies = this.enemies.filter((e) => e.id !== enemy.id);
    if (this.lockedEnemyId === enemy.id) this.lockedEnemyId = null;
    const points = computeClearReward(
      enemy,
      this.combo,
      this.elapsedMs,
      this.mode,
      this.weakQueue,
      this.outcomes
    );
    this.score += points;
    this.waveClearedCount += 1;
    if (enemy.powerUp) this.applyPowerUp(enemy.powerUp);
    this.callbacks.onEnemyCleared?.(enemy, points, this.combo);
  }

  private handleEnemyEscaped(enemy: ShooterEnemy): void {
    if (this.lockedEnemyId === enemy.id) this.lockedEnemyId = null;
    this.shields = Math.max(0, this.shields - 1);
    this.combo = 0;
    this.lastMissedWord = enemy.word;
    this.lastMissedBannerMs = 2000;
    recordEscapedEnemy(
      enemy,
      this.elapsedMs,
      this.mode,
      this.weakQueue,
      this.outcomes
    );
    this.callbacks.onEnemyMissed?.(enemy);
    if (this.shields <= 0) {
      this.waveHistory.push(
        createWaveSnapshot(
          this.wave,
          this.correctKeystrokes,
          this.elapsedMs,
          this.totalKeystrokes
        )
      );
      this.phase = "SUMMARY";
    }
  }

  private applyPowerUp(type: PowerUpType): void {
    const effect = resolvePowerUpEffect(type, this.enemies, this.shields);
    if (effect.freezeMs !== undefined) this.freezeRemainingMs = effect.freezeMs;
    if (effect.nextShields !== undefined) this.shields = effect.nextShields;
    this.powerUpBannerText = effect.bannerText;
    this.powerUpBannerRemainingMs = 2000;
    this.callbacks.onPowerUpActivated?.(type);
  }

  private advanceWave(): void {
    this.waveHistory.push(
      createWaveSnapshot(
        this.wave,
        this.correctKeystrokes,
        this.elapsedMs,
        this.totalKeystrokes
      )
    );
    this.wave += 1;
    this.waveElapsedMs = 0;
    this.waveClearedCount = 0;
    this.bossSpawnedInWave = false;
    this.showWaveBanner(this.wave);
    this.callbacks.onWaveChanged?.(this.wave);
  }

  private pickNextWord(
    mode: "NORMAL" | "LONG" | "SHORT" = "NORMAL"
  ): ShooterWordItem | null {
    const picked = selectNextShooterWord({
      wordPool: this.wordPool,
      enemies: this.enemies,
      weakQueue: this.weakQueue,
      usedBossIds: this.usedBossIds,
      wordCursor: this.wordCursor,
      mode: this.mode,
      pickMode: mode,
    });
    this.wordCursor = picked.nextCursor;
    return picked.word;
  }

  private spawnMinionFromBoss(boss: ShooterEnemy): void {
    const word = this.pickNextWord("SHORT");
    if (!word) return;
    const lane = (boss.lane + 1) % LANES;
    this.enemies.push(
      createMinionEnemy({
        id: this.nextEnemyId++,
        word,
        boss,
        arenaWidth: this.arenaWidth,
        laneY: this.laneY(lane),
        elapsedMs: this.elapsedMs,
        mode: this.mode,
      })
    );
  }

  private spawnEnemy(): void {
    const isBoss = this.wave % 5 === 0 && !this.bossSpawnedInWave;
    const word = this.pickNextWord(isBoss ? "LONG" : "NORMAL");
    if (!word) return;
    if (isBoss) this.bossSpawnedInWave = true;
    this.enemies.push(
      createSpawnedEnemy({
        id: this.nextEnemyId++,
        word,
        isBoss,
        wave: this.wave,
        mode: this.mode,
        difficulty: this.difficulty,
        shields: this.shields,
        enemies: this.enemies,
        arenaWidth: this.arenaWidth,
        elapsedMs: this.elapsedMs,
        laneYFor: (lane) => this.laneY(lane),
      })
    );
  }
}
