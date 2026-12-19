import type {
  PowerUpType,
  ShooterDifficulty,
  ShooterEnemy,
  ShooterMode,
  ShooterPhase,
  ShooterWavePoint,
  ShooterWordItem,
  ShooterWordOutcome,
} from "../model/typing-shooter";
import { LANES } from "./typing-shooter-utils";
import { formatWaveBanner } from "./typing-shooter-spawner";
import { cycleNextTargetId, resetEngineCounters } from "./engine-rules";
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

export class ShooterState {
  protected mode: ShooterMode;
  protected difficulty: ShooterDifficulty;
  protected wordPool: ShooterWordItem[];
  protected arenaWidth: number;
  protected arenaHeight: number;
  protected countdownMs: number;
  protected callbacks: EngineCallbacks;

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

  protected nextEnemyId = 1;
  protected wordCursor = 0;
  protected spawnTimerMs = 400;
  protected waveElapsedMs = 0;
  protected waveClearedCount = 0;
  protected bossSpawnedInWave = false;
  protected weakQueue: ShooterWordItem[] = [];
  protected usedBossIds = new Set<string>();
  protected outcomes: ShooterWordOutcome[] = [];
  protected waveHistory: ShooterWavePoint[] = [];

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

  public pause(): void {
    if (this.phase === "PLAYING") this.phase = "PAUSED";
  }
  public resume(): void {
    if (this.phase === "PAUSED") this.phase = "PLAYING";
  }
  public unlockTarget(): void {
    this.lockedEnemyId = null;
  }
  public cycleTarget(): boolean {
    if (this.phase !== "PLAYING" || this.enemies.length === 0) return false;
    this.lockedEnemyId = cycleNextTargetId(this.enemies, this.lockedEnemyId);
    return this.lockedEnemyId !== null;
  }
  public getTimeRamp(): number {
    if (this.mode === "RECALL_RAIN") return 1;
    return 1 + Math.min(this.elapsedMs / 150_000, 1.0);
  }

  protected laneY(lane: number): number {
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

  protected showWaveBanner(wave: number): void {
    this.waveBannerText = formatWaveBanner(wave, this.mode);
    this.waveBannerRemainingMs = 2200;
  }
}
