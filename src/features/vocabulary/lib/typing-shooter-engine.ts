import type {
  PowerUpType,
  ShooterDifficulty,
  ShooterEnemy,
  ShooterHudSnapshot,
  ShooterMode,
  ShooterPhase,
  ShooterSessionSummary,
  ShooterWavePoint,
  ShooterWordItem,
  ShooterWordOutcome,
} from "../types/typing-shooter";
import {
  DEFENSE_LINE_X,
  EMP_CHARGE_MAX,
  LANES,
} from "./typing-shooter-utils.ts";
import {
  buildShooterSummary,
  createMinionEnemy,
  createSpawnedEnemy,
  formatWaveBanner,
  selectNextShooterWord,
} from "./typing-shooter-spawner.ts";
import {
  applyCorrectKeystroke, buildHudSnapshot, computeClearReward, createWaveSnapshot,
  cycleNextTargetId, decayEngineTimers, executeEmpWave, findKeyCandidate,
  nextSpawnIntervalMs, recordEscapedEnemy, resetEngineCounters,
  resolvePowerUpEffect, stepEnemyMovement,
} from "./typing-shooter-hud.ts";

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
} from "./typing-shooter-utils.ts";

export interface EngineCallbacks {
  onKeyHit?: (enemy: ShooterEnemy, charIndex: number, combo: number) => void;
  onKeyMiss?: (enemy: ShooterEnemy | null, key: string) => void;
  onEnemyCleared?: (enemy: ShooterEnemy, points: number, combo: number) => void;
  onEnemyMissed?: (enemy: ShooterEnemy) => void;
  onEmpActivated?: (clearedCount: number) => void;
  onPowerUpActivated?: (type: PowerUpType) => void;
  onWaveChanged?: (wave: number) => void;
}

export interface EngineConfig {
  mode: ShooterMode;
  difficulty: ShooterDifficulty;
  words: ShooterWordItem[];
  arenaWidth: number;
  arenaHeight: number;
  countdownMs?: number;
  callbacks?: EngineCallbacks;
}

export class TypingShooterEngine {
  private mode: ShooterMode;
  private difficulty: ShooterDifficulty;
  private wordPool: ShooterWordItem[];
  private arenaWidth: number;
  private arenaHeight: number;
  private countdownMs: number;
  private callbacks: EngineCallbacks;

  public phase: ShooterPhase = "LOBBY";
  public enemies: ShooterEnemy[] = [];
  public lockedEnemyId: number | null = null;
  public score = 0;
  public combo = 0;
  public maxCombo = 0;
  public shields = 5;
  public wave = 1;
  public empCharge = 0;
  public freezeRemainingMs = 0;
  public countdownRemainingMs = 0;
  public waveBannerRemainingMs = 0;
  public waveBannerText: string | null = null;
  public powerUpBannerRemainingMs = 0;
  public powerUpBannerText: string | null = null;
  public lastMissedWord: ShooterWordItem | null = null;
  public lastMissedBannerMs = 0;
  public imeWarning = false;
  public totalKeystrokes = 0;
  public correctKeystrokes = 0;
  public elapsedMs = 0;

  private nextEnemyId = 1;
  private wordCursor = 0;
  private spawnTimerMs = 400;
  private waveElapsedMs = 0;
  private waveClearedCount = 0;
  private bossSpawnedInWave = false;
  private weakQueue: ShooterWordItem[] = [];
  private usedBossIds = new Set<string>();
  private outcomes: ShooterWordOutcome[] = [];
  private waveHistory: ShooterWavePoint[] = [];

  constructor(config: EngineConfig) {
    this.mode = config.mode;
    this.difficulty = config.difficulty;
    this.wordPool = config.words.filter((w) => w.normalizedWord.length >= 2);
    this.arenaWidth = config.arenaWidth;
    this.arenaHeight = config.arenaHeight;
    this.countdownMs = Math.max(0, config.countdownMs ?? 0);
    this.callbacks = config.callbacks ?? {};
  }

  public start(): void {
    resetEngineCounters(this, this.countdownMs);
    this.waveElapsedMs = 0;
    this.waveClearedCount = 0;
    this.bossSpawnedInWave = false;
    this.weakQueue = [];
    this.usedBossIds.clear();
    this.spawnTimerMs = 200;
    this.outcomes = [];
    this.waveHistory = [];
    this.showWaveBanner(1);
  }

  public pause(): void { if (this.phase === "PLAYING") this.phase = "PAUSED"; }
  public resume(): void { if (this.phase === "PAUSED") this.phase = "PLAYING"; }
  public unlockTarget(): void { this.lockedEnemyId = null; }
  public cycleTarget(): boolean {
    if (this.phase !== "PLAYING" || this.enemies.length === 0) return false;
    this.lockedEnemyId = cycleNextTargetId(this.enemies, this.lockedEnemyId);
    return this.lockedEnemyId !== null;
  }
  public getTimeRamp(): number {
    if (this.mode === "RECALL_RAIN") return 1;
    return 1 + Math.min(this.elapsedMs / 150_000, 1.0);
  }

  private laneY(lane: number): number {
    const usableH = Math.max(this.arenaHeight - 160, 200);
    const laneH = usableH / LANES;
    return 42 + lane * laneH + laneH / 2;
  }

  public resize(width: number, height: number): void {
    this.arenaWidth = width;
    this.arenaHeight = height;
    for (const enemy of this.enemies) {
      enemy.y = this.laneY(enemy.lane);
      enemy.x = Math.min(enemy.x, width - 24);
    }
  }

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
      if (target.typedIndex >= target.word.normalizedWord.length) this.clearEnemy(target);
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
      this.countdownRemainingMs = Math.max(0, this.countdownRemainingMs - clampedDt);
      return;
    }
    const dtSec = clampedDt / 1000;
    this.elapsedMs += clampedDt;
    this.waveElapsedMs += clampedDt;
    decayEngineTimers(clampedDt, this);

    const speedScale = (this.freezeRemainingMs > 0 ? 0.4 : 1) * this.getTimeRamp();
    const span = Math.max(this.arenaWidth - DEFENSE_LINE_X, 1);
    const remaining: ShooterEnemy[] = [];

    for (const enemy of this.enemies) {
      if (stepEnemyMovement(enemy, speedScale, dtSec, clampedDt, span, this.mode)) {
        this.handleEnemyEscaped(enemy);
      } else {
        remaining.push(enemy);
      }
    }
    this.enemies = remaining;
    if (this.phase !== "PLAYING") return;

    if (this.waveElapsedMs >= 40000 || this.waveClearedCount >= 12) this.advanceWave();

    this.spawnTimerMs -= clampedDt;
    const maxConcurrent = this.mode === "RECALL_RAIN" ? 6 : Math.min(5 + Math.floor(this.wave / 2), 8);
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
      enemy, this.combo, this.elapsedMs, this.mode, this.weakQueue, this.outcomes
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
    recordEscapedEnemy(enemy, this.elapsedMs, this.mode, this.weakQueue, this.outcomes);
    this.callbacks.onEnemyMissed?.(enemy);
    if (this.shields <= 0) {
      this.waveHistory.push(
        createWaveSnapshot(this.wave, this.correctKeystrokes, this.elapsedMs, this.totalKeystrokes)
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
      createWaveSnapshot(this.wave, this.correctKeystrokes, this.elapsedMs, this.totalKeystrokes)
    );
    this.wave += 1;
    this.waveElapsedMs = 0;
    this.waveClearedCount = 0;
    this.bossSpawnedInWave = false;
    this.showWaveBanner(this.wave);
    this.callbacks.onWaveChanged?.(this.wave);
  }

  private showWaveBanner(wave: number): void {
    this.waveBannerText = formatWaveBanner(wave, this.mode);
    this.waveBannerRemainingMs = 2200;
  }

  private pickNextWord(mode: "NORMAL" | "LONG" | "SHORT" = "NORMAL"): ShooterWordItem | null {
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
    this.enemies.push(createSpawnedEnemy({
      id: this.nextEnemyId++, word, isBoss, wave: this.wave, mode: this.mode,
      difficulty: this.difficulty, shields: this.shields, enemies: this.enemies,
      arenaWidth: this.arenaWidth, elapsedMs: this.elapsedMs, laneYFor: (lane) => this.laneY(lane),
    }));
  }
}
