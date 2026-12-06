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
  DEFENSE_LINE_X,
  DIFFICULTY_SPEED_FACTOR,
  EMP_CHARGE_MAX,
  getComboMultiplier,
  getNextComboMilestone,
  LANES,
  MAX_SHIELDS,
  OVERDRIVE_STREAK,
} from "./typing-shooter-utils.ts";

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
  public shields = MAX_SHIELDS;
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
    this.countdownRemainingMs = this.countdownMs;
    this.powerUpBannerRemainingMs = 0;
    this.powerUpBannerText = null;
    this.totalKeystrokes = 0;
    this.correctKeystrokes = 0;
    this.elapsedMs = 0;
    this.waveElapsedMs = 0;
    this.waveClearedCount = 0;
    this.bossSpawnedInWave = false;
    this.weakQueue = [];
    this.usedBossIds.clear();
    this.spawnTimerMs = 200;
    this.outcomes = [];
    this.waveHistory = [];
    this.lastMissedWord = null;
    this.lastMissedBannerMs = 0;
    this.showWaveBanner(1);
  }

  public pause(): void { if (this.phase === "PLAYING") this.phase = "PAUSED"; }
  public resume(): void { if (this.phase === "PAUSED") this.phase = "PLAYING"; }
  public unlockTarget(): void { this.lockedEnemyId = null; }
  public cycleTarget(): boolean {
    if (this.phase !== "PLAYING" || this.enemies.length === 0) return false;
    const sorted = [...this.enemies].sort((a, b) => a.x - b.x);
    if (this.lockedEnemyId === null) {
      this.lockedEnemyId = sorted[0].id;
      return true;
    }
    const idx = sorted.findIndex((e) => e.id === this.lockedEnemyId);
    const next = sorted[(idx + 1) % sorted.length];
    this.lockedEnemyId = next.id;
    return true;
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
    const dangerX = this.arenaWidth * 0.58;
    const targets = this.enemies.filter((e) => e.x <= dangerX);
    this.enemies = this.enemies.filter((e) => e.x > dangerX);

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
    let target = this.enemies.find((e) => e.id === this.lockedEnemyId) ?? null;

    if (!target) {
      const candidates = this.enemies
        .filter((e) => e.word.normalizedWord[e.typedIndex] === key)
        .sort((a, b) => a.x - b.x);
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
      target.knockbackOffset = Math.min(target.knockbackOffset + 7, 18);
      target.x = Math.min(this.arenaWidth - 24, target.x + 7);
      if (target.kind === "CIPHER" && target.typedIndex >= 2) {
        target.revealedCount = target.word.normalizedWord.length;
      }

      if (
        target.kind === "CARRIER" &&
        !target.spawnedMinion &&
        target.typedIndex >= Math.ceil(target.word.normalizedWord.length / 2)
      ) {
        target.spawnedMinion = true;
        this.spawnMinionFromBoss(target);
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
    if (this.countdownRemainingMs > 0) {
      this.countdownRemainingMs = Math.max(0, this.countdownRemainingMs - clampedDt);
      return;
    }
    const dtSec = clampedDt / 1000;
    this.elapsedMs += clampedDt;
    this.waveElapsedMs += clampedDt;

    if (this.freezeRemainingMs > 0) this.freezeRemainingMs = Math.max(0, this.freezeRemainingMs - clampedDt);
    if (this.waveBannerRemainingMs > 0) {
      this.waveBannerRemainingMs = Math.max(0, this.waveBannerRemainingMs - clampedDt);
      if (this.waveBannerRemainingMs === 0) this.waveBannerText = null;
    }
    if (this.powerUpBannerRemainingMs > 0) {
      this.powerUpBannerRemainingMs = Math.max(0, this.powerUpBannerRemainingMs - clampedDt);
      if (this.powerUpBannerRemainingMs === 0) this.powerUpBannerText = null;
    }
    if (this.lastMissedBannerMs > 0) {
      this.lastMissedBannerMs = Math.max(0, this.lastMissedBannerMs - clampedDt);
      if (this.lastMissedBannerMs === 0) this.lastMissedWord = null;
    }

    const speedScale = (this.freezeRemainingMs > 0 ? 0.4 : 1) * this.getTimeRamp();
    const span = Math.max(this.arenaWidth - DEFENSE_LINE_X, 1);
    const remaining: ShooterEnemy[] = [];

    for (const enemy of this.enemies) {
      enemy.x -= enemy.speed * speedScale * dtSec;
      if (enemy.shakeRemainingMs > 0) enemy.shakeRemainingMs = Math.max(0, enemy.shakeRemainingMs - clampedDt);
      if (enemy.flashRemainingMs > 0) enemy.flashRemainingMs = Math.max(0, enemy.flashRemainingMs - clampedDt);
      if (enemy.knockbackOffset > 0) enemy.knockbackOffset = Math.max(0, enemy.knockbackOffset - 45 * dtSec);

      if (this.mode === "RECALL_RAIN") {
        const progress = 1 - (enemy.x - DEFENSE_LINE_X) / span;
        if (progress >= 0.75) enemy.revealedCount = Math.max(enemy.revealedCount, 2);
        else if (progress >= 0.45) enemy.revealedCount = Math.max(enemy.revealedCount, 1);
      }

      if (enemy.x <= DEFENSE_LINE_X) this.handleEnemyEscaped(enemy);
      else remaining.push(enemy);
    }
    this.enemies = remaining;
    if (this.phase !== "PLAYING") return;

    if (this.waveElapsedMs >= 40000 || this.waveClearedCount >= 12) this.advanceWave();

    this.spawnTimerMs -= clampedDt;
    const isSteadyRecall = this.mode === "RECALL_RAIN";
    const maxConcurrent = isSteadyRecall ? 6 : Math.min(5 + Math.floor(this.wave / 2), 8);
    if (this.spawnTimerMs <= 0 && this.enemies.length < maxConcurrent) {
      const wasEmptyEarly = this.enemies.length === 0 && this.elapsedMs < 600;
      this.spawnEnemy();
      if (wasEmptyEarly) {
        this.spawnTimerMs = 450;
      } else {
        const baseInterval = isSteadyRecall
          ? 1050
          : Math.max(650, 1150 - (this.wave - 1) * 80) / this.getTimeRamp();
        this.spawnTimerMs = baseInterval / DIFFICULTY_SPEED_FACTOR[this.difficulty];
      }
    }
  }

  public getHudSnapshot(): ShooterHudSnapshot {
    const lockedEnemy =
      this.lockedEnemyId === null
        ? null
        : this.enemies.find((e) => e.id === this.lockedEnemyId) ?? null;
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
      powerUpBannerText: this.powerUpBannerText,
      countdownRemainingMs: this.countdownRemainingMs,
      lockedWord: lockedEnemy ? lockedEnemy.word : null,
      nextComboMilestone: getNextComboMilestone(this.combo),
      lastMissedWord: this.lastMissedWord,
      imeWarning: this.imeWarning,
    };
  }

  public getSummary(): ShooterSessionSummary {
    const missedSeen = new Set<string>();
    const missedWords: ShooterWordItem[] = [];
    let clearedCount = 0;
    for (const o of this.outcomes) {
      if (o.outcome === "CLEARED") {
        clearedCount += 1;
      } else if (!missedSeen.has(o.word.wordSenseId)) {
        missedSeen.add(o.word.wordSenseId);
        missedWords.push(o.word);
      }
    }
    return {
      score: this.score,
      wpm: calculateWpm(this.correctKeystrokes, this.elapsedMs),
      accuracy: calculateAccuracy(this.correctKeystrokes, this.totalKeystrokes),
      maxCombo: this.maxCombo,
      waveReached: this.wave,
      durationMs: Math.round(this.elapsedMs),
      totalKeystrokes: this.totalKeystrokes,
      correctKeystrokes: this.correctKeystrokes,
      clearedCount,
      waveHistory: [...this.waveHistory],
      outcomes: [...this.outcomes],
      missedWords,
    };
  }

  private clearEnemy(enemy: ShooterEnemy): void {
    this.enemies = this.enemies.filter((e) => e.id !== enemy.id);
    if (this.lockedEnemyId === enemy.id) this.lockedEnemyId = null;

    const multiplier = getComboMultiplier(this.combo) * (enemy.kind === "CARRIER" ? 1.5 : 1);
    const points = Math.round(enemy.word.normalizedWord.length * 10 * multiplier);
    this.score += points;
    this.waveClearedCount += 1;
    if (this.mode === "ENDLESS" && enemy.mistakes > 0) this.weakQueue.push(enemy.word);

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
    if (type === "FREEZE") {
      this.freezeRemainingMs = 5000;
      this.powerUpBannerText = "Đóng băng 5 giây!";
    } else if (type === "SHIELD") {
      this.shields = Math.min(MAX_SHIELDS, this.shields + 1);
      this.powerUpBannerText = "+1 Khiên bảo vệ!";
    } else if (type === "FOCUS_LENS") {
      for (const enemy of this.enemies) enemy.revealedCount = Math.max(enemy.revealedCount, 3);
      this.powerUpBannerText = "Gợi ý ký tự!";
    }
    this.powerUpBannerRemainingMs = 2000;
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
          ? `Wave ${wave} — Boss xuất hiện!`
          : wave === 3
            ? "Wave 3 — Xuất hiện mục tiêu tàng hình"
            : this.mode === "RECALL_RAIN"
              ? `Wave ${wave} — Tốc độ ổn định • Luyện nhớ`
              : `Wave ${wave} — Tốc độ tăng`;
    this.waveBannerRemainingMs = 2200;
  }

  private pickLane(wordLen = 6): number {
    const laneMaxX = Array.from({ length: LANES }, (_, lane) => {
      const inLane = this.enemies.filter((e) => e.lane === lane);
      return inLane.length === 0 ? 0 : Math.max(...inLane.map((e) => e.x));
    });
    const clearance = Math.max(170, wordLen * 21 + 40);
    const safeLanes = laneMaxX
      .map((maxX, lane) => ({ lane, maxX }))
      .filter((i) => i.maxX <= this.arenaWidth - clearance);
    if (safeLanes.length > 0) return safeLanes[Math.floor(Math.random() * safeLanes.length)].lane;
    return laneMaxX.reduce((best, x, idx) => (x < laneMaxX[best] ? idx : best), 0);
  }

  private pickNextWord(mode: "NORMAL" | "LONG" | "SHORT" = "NORMAL"): ShooterWordItem | null {
    if (this.wordPool.length === 0) return null;
    if (this.mode === "ENDLESS" && this.weakQueue.length > 0 && Math.random() < 0.45) {
      return this.weakQueue.shift() ?? null;
    }
    if (mode === "LONG") {
      const sortedByLen = [...this.wordPool].sort(
        (a, b) => b.normalizedWord.length - a.normalizedWord.length,
      );
      let bossWord = sortedByLen.find((w) => !this.usedBossIds.has(w.wordSenseId));
      if (!bossWord) {
        this.usedBossIds.clear();
        bossWord = sortedByLen[0];
      }
      this.usedBossIds.add(bossWord.wordSenseId);
      return bossWord;
    }
    const activeInitials = new Set(this.enemies.map((e) => e.word.normalizedWord[0]));
    if (mode === "SHORT") {
      const shortWord = this.wordPool.find(
        (w) => w.normalizedWord.length <= 5 && !activeInitials.has(w.normalizedWord[0]),
      );
      if (shortWord) return shortWord;
    }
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

  private spawnMinionFromBoss(boss: ShooterEnemy): void {
    const word = this.pickNextWord("SHORT");
    if (!word) return;
    const lane = (boss.lane + 1) % LANES;
    const speed = Math.max(this.arenaWidth - DEFENSE_LINE_X, 300) / 17.0;
    this.enemies.push({
      id: this.nextEnemyId++,
      word,
      kind: "SCOUT",
      lane,
      x: Math.min(this.arenaWidth - 28, boss.x + 24),
      y: this.laneY(lane),
      speed,
      typedIndex: 0,
      mistakes: 0,
      spawnedAtMs: this.elapsedMs,
      firstTypedAtMs: null,
      revealedCount: this.mode === "RECALL_RAIN" ? 0 : word.normalizedWord.length,
      shakeRemainingMs: 0,
      flashRemainingMs: 0,
      knockbackOffset: 0,
    });
  }

  private spawnEnemy(): void {
    const isBoss = this.wave % 5 === 0 && !this.bossSpawnedInWave;
    const word = this.pickNextWord(isBoss ? "LONG" : "NORMAL");
    if (!word) return;

    const lane = this.pickLane(word.normalizedWord.length);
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
      const canUseLens =
        this.mode === "RECALL_RAIN" || this.enemies.some((e) => e.kind === "CIPHER");
      if (canUseLens) {
        powerUp = roll < 0.4 ? "FREEZE" : roll < 0.72 ? "SHIELD" : "FOCUS_LENS";
      } else {
        powerUp = this.shields < MAX_SHIELDS && roll >= 0.55 ? "SHIELD" : "FREEZE";
      }
    }

    const isSteadyRecall = this.mode === "RECALL_RAIN";
    const targetCps =
      (isSteadyRecall ? 0.95 : 1.0 + (this.wave - 1) * 0.12) *
      DIFFICULTY_SPEED_FACTOR[this.difficulty];
    const minTravelSec = isSteadyRecall
      ? Math.max(isBoss ? 25.0 : 18.0, (len / targetCps) * (isBoss ? 2.7 : 2.35))
      : Math.max(isBoss ? 23.0 : 16.5, (len / targetCps) * (isBoss ? 2.6 : 2.25));
    const speed = Math.max(this.arenaWidth - DEFENSE_LINE_X, 300) / minTravelSec;

    this.enemies.push({
      id: this.nextEnemyId++,
      word,
      kind,
      powerUp,
      lane,
      x: this.arenaWidth - 28,
      y: this.laneY(lane),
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
