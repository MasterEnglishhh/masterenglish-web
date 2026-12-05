import type {
  EnemyKind,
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
  calculateAccuracy,
  calculateWpm,
  DIFFICULTY_SPEED_FACTOR,
  EMP_CHARGE_MAX,
  getComboMultiplier,
  LANES,
  MAX_SHIELDS,
  OVERDRIVE_STREAK,
} from "./typing-shooter-utils.ts";

export {
  calculateAccuracy,
  calculateWpm,
  EMP_CHARGE_MAX,
  getComboMultiplier,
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
  callbacks?: EngineCallbacks;
}

export class TypingShooterEngine {
  private mode: ShooterMode;
  private difficulty: ShooterDifficulty;
  private wordPool: ShooterWordItem[];
  private arenaWidth: number;
  private arenaHeight: number;
  private callbacks: EngineCallbacks;

  public phase: ShooterPhase = "LOBBY";
  public enemies: ShooterEnemy[] = [];
  public lockedEnemyId: number | null = null;
  public score = 0;
  public combo = 0;
  public maxCombo = 0;
  public shields = MAX_SHIELDS;
  public wave = 1;
  public empCharge = 0;
  public freezeRemainingMs = 0;
  public waveBannerRemainingMs = 0;
  public waveBannerText: string | null = null;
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
  private outcomes: ShooterWordOutcome[] = [];
  private waveHistory: ShooterWavePoint[] = [];

  constructor(config: EngineConfig) {
    this.mode = config.mode;
    this.difficulty = config.difficulty;
    this.wordPool = config.words.filter((w) => w.normalizedWord.length >= 2);
    this.arenaWidth = config.arenaWidth;
    this.arenaHeight = config.arenaHeight;
    this.callbacks = config.callbacks ?? {};
  }

  public start(): void {
    this.phase = "PLAYING";
    this.enemies = [];
    this.lockedEnemyId = null;
    this.score = 0;
    this.combo = 0;
    this.maxCombo = 0;
    this.shields = MAX_SHIELDS;
    this.wave = 1;
    this.empCharge = 0;
    this.freezeRemainingMs = 0;
    this.totalKeystrokes = 0;
    this.correctKeystrokes = 0;
    this.elapsedMs = 0;
    this.waveElapsedMs = 0;
    this.waveClearedCount = 0;
    this.bossSpawnedInWave = false;
    this.weakQueue = [];
    this.spawnTimerMs = 350;
    this.outcomes = [];
    this.waveHistory = [];
    this.lastMissedWord = null;
    this.lastMissedBannerMs = 0;
    this.showWaveBanner(1);
  }

  public pause(): void {
    if (this.phase === "PLAYING") this.phase = "PAUSED";
  }

  public resume(): void {
    if (this.phase === "PAUSED") this.phase = "PLAYING";
  }

  public resize(width: number, height: number): void {
    this.arenaWidth = width;
    this.arenaHeight = height;
    const laneWidth = width / LANES;
    for (const enemy of this.enemies) {
      enemy.x = laneWidth * enemy.lane + laneWidth / 2;
    }
  }

  public unlockTarget(): void {
    this.lockedEnemyId = null;
  }

  public activateEmp(): number {
    if (this.phase !== "PLAYING" || this.empCharge < EMP_CHARGE_MAX) return 0;
    this.empCharge = 0;
    const dangerY = this.arenaHeight * 0.45;
    const targets = this.enemies.filter((e) => e.y >= dangerY);
    this.enemies = this.enemies.filter((e) => e.y < dangerY);

    for (const target of targets) {
      if (target.id === this.lockedEnemyId) this.lockedEnemyId = null;
      this.score += target.word.normalizedWord.length * 10;
      this.outcomes.push({
        word: target.word,
        outcome: "CLEARED",
        typedMs: Math.round(this.elapsedMs - target.spawnedAtMs),
        mistakes: target.mistakes,
      });
    }
    this.callbacks.onEmpActivated?.(targets.length);
    return targets.length;
  }

  public handleKey(rawKey: string): boolean {
    if (this.phase !== "PLAYING") return false;
    if (rawKey === "Escape" || rawKey === "Backspace") {
      this.unlockTarget();
      return true;
    }
    if (rawKey === "Enter") return this.activateEmp() > 0;

    const key = rawKey.toLowerCase();
    if (key.length !== 1 || !/[a-z '-]/.test(key)) return false;
    if (key === " " && this.lockedEnemyId === null && this.empCharge >= EMP_CHARGE_MAX) {
      return this.activateEmp() > 0;
    }

    this.totalKeystrokes += 1;
    let target = this.enemies.find((e) => e.id === this.lockedEnemyId) ?? null;

    if (!target) {
      const candidates = this.enemies
        .filter((e) => e.word.normalizedWord[e.typedIndex] === key)
        .sort((a, b) => b.y - a.y);
      if (candidates.length === 0) {
        this.combo = 0;
        this.callbacks.onKeyMiss?.(null, key);
        return false;
      }
      target = candidates[0];
      this.lockedEnemyId = target.id;
    }

    if (key === target.word.normalizedWord[target.typedIndex]) {
      if (target.firstTypedAtMs === null) target.firstTypedAtMs = this.elapsedMs;
      target.typedIndex += 1;
      target.flashRemainingMs = 60;
      target.knockbackOffset = Math.min(target.knockbackOffset + 6, 18);
      target.y = Math.max(24, target.y - 5);
      if (target.kind === "CIPHER" && target.typedIndex >= 2) {
        target.revealedCount = target.word.normalizedWord.length;
      }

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
    const dtSec = clampedDt / 1000;
    this.elapsedMs += clampedDt;
    this.waveElapsedMs += clampedDt;

    if (this.freezeRemainingMs > 0) this.freezeRemainingMs = Math.max(0, this.freezeRemainingMs - clampedDt);
    if (this.waveBannerRemainingMs > 0) {
      this.waveBannerRemainingMs = Math.max(0, this.waveBannerRemainingMs - clampedDt);
      if (this.waveBannerRemainingMs === 0) this.waveBannerText = null;
    }
    if (this.lastMissedBannerMs > 0) {
      this.lastMissedBannerMs = Math.max(0, this.lastMissedBannerMs - clampedDt);
      if (this.lastMissedBannerMs === 0) this.lastMissedWord = null;
    }

    const speedScale = this.freezeRemainingMs > 0 ? 0.4 : 1;
    const bottomLimit = this.arenaHeight - 56;
    const remaining: ShooterEnemy[] = [];

    for (const enemy of this.enemies) {
      enemy.y += enemy.speed * speedScale * dtSec;
      if (enemy.shakeRemainingMs > 0) enemy.shakeRemainingMs = Math.max(0, enemy.shakeRemainingMs - clampedDt);
      if (enemy.flashRemainingMs > 0) enemy.flashRemainingMs = Math.max(0, enemy.flashRemainingMs - clampedDt);
      if (enemy.knockbackOffset > 0) enemy.knockbackOffset = Math.max(0, enemy.knockbackOffset - 45 * dtSec);

      if (this.mode === "RECALL_RAIN") {
        const progress = enemy.y / Math.max(bottomLimit, 1);
        if (progress >= 0.75) enemy.revealedCount = Math.max(enemy.revealedCount, 2);
        else if (progress >= 0.45) enemy.revealedCount = Math.max(enemy.revealedCount, 1);
      }

      if (enemy.y >= bottomLimit) this.handleEnemyEscaped(enemy);
      else remaining.push(enemy);
    }
    this.enemies = remaining;
    if (this.phase !== "PLAYING") return;

    if (this.waveElapsedMs >= 40000 || this.waveClearedCount >= 12) this.advanceWave();

    this.spawnTimerMs -= clampedDt;
    const maxConcurrent = Math.min(3 + Math.floor(this.wave / 2), 6);
    if (this.spawnTimerMs <= 0 && this.enemies.length < maxConcurrent) {
      this.spawnEnemy();
      const baseInterval = Math.max(950, 2200 - this.wave * 130);
      this.spawnTimerMs = baseInterval / DIFFICULTY_SPEED_FACTOR[this.difficulty];
    }
  }

  public getHudSnapshot(): ShooterHudSnapshot {
    return {
      phase: this.phase,
      score: this.score,
      wpm: calculateWpm(this.correctKeystrokes, this.elapsedMs),
      accuracy: calculateAccuracy(this.correctKeystrokes, this.totalKeystrokes),
      combo: this.combo,
      maxCombo: this.maxCombo,
      multiplier: getComboMultiplier(this.combo),
      overdrive: this.combo >= OVERDRIVE_STREAK,
      shields: this.shields,
      maxShields: MAX_SHIELDS,
      wave: this.wave,
      empCharge: Math.round((this.empCharge / EMP_CHARGE_MAX) * 100),
      freezeRemainingMs: this.freezeRemainingMs,
      waveBannerText: this.waveBannerText,
      lastMissedWord: this.lastMissedWord,
      imeWarning: this.imeWarning,
    };
  }

  public getSummary(): ShooterSessionSummary {
    return {
      score: this.score,
      wpm: calculateWpm(this.correctKeystrokes, this.elapsedMs),
      accuracy: calculateAccuracy(this.correctKeystrokes, this.totalKeystrokes),
      maxCombo: this.maxCombo,
      waveReached: this.wave,
      durationMs: Math.round(this.elapsedMs),
      totalKeystrokes: this.totalKeystrokes,
      correctKeystrokes: this.correctKeystrokes,
      waveHistory: [...this.waveHistory],
      outcomes: [...this.outcomes],
      missedWords: this.outcomes.filter((o) => o.outcome === "MISSED").map((o) => o.word),
    };
  }

  private clearEnemy(enemy: ShooterEnemy): void {
    this.enemies = this.enemies.filter((e) => e.id !== enemy.id);
    if (this.lockedEnemyId === enemy.id) this.lockedEnemyId = null;

    const multiplier = getComboMultiplier(this.combo) * (enemy.kind === "CARRIER" ? 1.5 : 1);
    const points = Math.round(enemy.word.normalizedWord.length * 10 * multiplier);
    this.score += points;
    this.waveClearedCount += 1;

    if (this.mode === "ENDLESS" && enemy.mistakes > 0) {
      this.weakQueue.push(enemy.word);
    }

    this.outcomes.push({
      word: enemy.word,
      outcome: "CLEARED",
      typedMs: Math.round(this.elapsedMs - (enemy.firstTypedAtMs ?? enemy.spawnedAtMs)),
      mistakes: enemy.mistakes,
    });
    if (enemy.powerUp) this.applyPowerUp(enemy.powerUp);
    this.callbacks.onEnemyCleared?.(enemy, points, this.combo);
  }

  private handleEnemyEscaped(enemy: ShooterEnemy): void {
    if (this.lockedEnemyId === enemy.id) this.lockedEnemyId = null;
    this.shields = Math.max(0, this.shields - 1);
    this.combo = 0;
    this.lastMissedWord = enemy.word;
    this.lastMissedBannerMs = 2000;
    if (this.mode === "ENDLESS") this.weakQueue.push(enemy.word);

    this.outcomes.push({
      word: enemy.word,
      outcome: "MISSED",
      typedMs: Math.round(this.elapsedMs - enemy.spawnedAtMs),
      mistakes: enemy.mistakes,
    });
    this.callbacks.onEnemyMissed?.(enemy);

    if (this.shields <= 0) {
      this.waveHistory.push({
        wave: this.wave,
        wpm: calculateWpm(this.correctKeystrokes, this.elapsedMs),
        accuracy: calculateAccuracy(this.correctKeystrokes, this.totalKeystrokes),
      });
      this.phase = "SUMMARY";
    }
  }

  private applyPowerUp(type: PowerUpType): void {
    if (type === "FREEZE") this.freezeRemainingMs = 5000;
    else if (type === "SHIELD") this.shields = Math.min(MAX_SHIELDS, this.shields + 1);
    else if (type === "FOCUS_LENS") {
      for (const enemy of this.enemies) enemy.revealedCount = Math.max(enemy.revealedCount, 2);
    }
    this.callbacks.onPowerUpActivated?.(type);
  }

  private advanceWave(): void {
    this.waveHistory.push({
      wave: this.wave,
      wpm: calculateWpm(this.correctKeystrokes, this.elapsedMs),
      accuracy: calculateAccuracy(this.correctKeystrokes, this.totalKeystrokes),
    });
    this.wave += 1;
    this.waveElapsedMs = 0;
    this.waveClearedCount = 0;
    this.bossSpawnedInWave = false;
    this.showWaveBanner(this.wave);
    this.callbacks.onWaveChanged?.(this.wave);
  }

  private showWaveBanner(wave: number): void {
    this.waveBannerText =
      wave === 1
        ? "Wave 1 — Khởi động"
        : wave % 5 === 0
          ? `Wave ${wave} — Boss Carrier xuất hiện!`
          : wave === 3
            ? "Wave 3 — Xuất hiện tàu nhiễu sóng"
            : `Wave ${wave} — Tốc độ tăng`;
    this.waveBannerRemainingMs = 2200;
  }

  private pickLane(): number {
    const laneClearance = Array.from({ length: LANES }, (_, lane) => {
      const inLane = this.enemies.filter((e) => e.lane === lane);
      return inLane.length === 0 ? Infinity : Math.min(...inLane.map((e) => e.y));
    });
    const safeLanes = laneClearance.map((topY, lane) => ({ lane, topY })).filter((i) => i.topY >= 78);
    if (safeLanes.length > 0) return safeLanes[Math.floor(Math.random() * safeLanes.length)].lane;
    return laneClearance.reduce((best, y, idx) => (y > laneClearance[best] ? idx : best), 0);
  }

  private pickNextWord(preferLong = false): ShooterWordItem | null {
    if (this.wordPool.length === 0) return null;
    if (this.mode === "ENDLESS" && this.weakQueue.length > 0 && Math.random() < 0.45) {
      return this.weakQueue.shift() ?? null;
    }
    if (preferLong) {
      return [...this.wordPool].sort((a, b) => b.normalizedWord.length - a.normalizedWord.length)[0];
    }
    const activeInitials = new Set(this.enemies.map((e) => e.word.normalizedWord[0]));
    for (let i = 0; i < this.wordPool.length; i++) {
      const candidate = this.wordPool[(this.wordCursor + i) % this.wordPool.length];
      if (!activeInitials.has(candidate.normalizedWord[0])) {
        this.wordCursor = (this.wordCursor + i + 1) % this.wordPool.length;
        return candidate;
      }
    }
    const fallback = this.wordPool[this.wordCursor % this.wordPool.length];
    this.wordCursor = (this.wordCursor + 1) % this.wordPool.length;
    return fallback;
  }

  private spawnEnemy(): void {
    const isBoss = this.wave % 5 === 0 && !this.bossSpawnedInWave;
    const word = this.pickNextWord(isBoss);
    if (!word) return;

    const lane = this.pickLane();
    const laneWidth = this.arenaWidth / LANES;
    const x = laneWidth * lane + laneWidth / 2;
    const len = word.normalizedWord.length;
    let kind: EnemyKind = len <= 5 ? "SCOUT" : "CRUISER";
    let powerUp: PowerUpType | undefined;

    if (isBoss) {
      kind = "CARRIER";
      this.bossSpawnedInWave = true;
    } else if (this.wave >= 3 && Math.random() < 0.18) {
      kind = "CIPHER";
    } else if (Math.random() < 0.12) {
      kind = "SUPPLY_DRONE";
      const roll = Math.random();
      powerUp = roll < 0.45 ? "FREEZE" : roll < 0.8 ? "SHIELD" : "FOCUS_LENS";
    }

    const targetCps = (2.8 + this.wave * 0.25) * DIFFICULTY_SPEED_FACTOR[this.difficulty];
    const minTravelSec = Math.max(isBoss ? 7.5 : 4.5, (len / targetCps) * (isBoss ? 2.1 : 1.65));
    const speed = (this.arenaHeight - 80) / minTravelSec;

    this.enemies.push({
      id: this.nextEnemyId++,
      word,
      kind,
      powerUp,
      lane,
      x,
      y: 28,
      speed,
      typedIndex: 0,
      mistakes: 0,
      spawnedAtMs: this.elapsedMs,
      firstTypedAtMs: null,
      revealedCount: kind === "CIPHER" ? 2 : this.mode === "RECALL_RAIN" ? 0 : len,
      shakeRemainingMs: 0,
      flashRemainingMs: 0,
      knockbackOffset: 0,
    });
  }
}
