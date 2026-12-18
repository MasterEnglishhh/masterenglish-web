import type {
  EnemyKind,
  PowerUpType,
  ShooterDifficulty,
  ShooterEnemy,
  ShooterMode,
  ShooterSessionSummary,
  ShooterWavePoint,
  ShooterWordItem,
  ShooterWordOutcome,
} from "../model/typing-shooter";
import {
  calculateAccuracy,
  calculateWpm,
  DEFENSE_LINE_X,
  DIFFICULTY_SPEED_FACTOR,
  LANES,
  MAX_SHIELDS,
} from "./typing-shooter-utils";

export function formatWaveBanner(wave: number, mode: ShooterMode): string {
  if (wave === 1) return "Wave 1 — Khởi động";
  if (wave % 5 === 0) return `Wave ${wave} — Boss xuất hiện!`;
  if (wave === 3) return "Wave 3 — Xuất hiện mục tiêu tàng hình";
  return mode === "RECALL_RAIN"
    ? `Wave ${wave} — Tốc độ ổn định • Luyện nhớ`
    : `Wave ${wave} — Tốc độ tăng`;
}

export function pickSafeLane(
  enemies: ShooterEnemy[],
  lanes: number,
  arenaWidth: number,
  wordLen = 6
): number {
  const laneMaxX = Array.from({ length: lanes }, (_, lane) => {
    const inLane = enemies.filter((e) => e.lane === lane);
    return inLane.length === 0 ? 0 : Math.max(...inLane.map((e) => e.x));
  });
  const clearance = Math.max(170, wordLen * 21 + 40);
  const safeLanes = laneMaxX
    .map((maxX, lane) => ({ lane, maxX }))
    .filter((i) => i.maxX <= arenaWidth - clearance);
  if (safeLanes.length > 0)
    return safeLanes[Math.floor(Math.random() * safeLanes.length)].lane;
  return laneMaxX.reduce(
    (best, x, idx) => (x < laneMaxX[best] ? idx : best),
    0
  );
}

export function selectNextShooterWord(opts: {
  wordPool: ShooterWordItem[];
  enemies: ShooterEnemy[];
  weakQueue: ShooterWordItem[];
  usedBossIds: Set<string>;
  wordCursor: number;
  mode: ShooterMode;
  pickMode: "NORMAL" | "LONG" | "SHORT";
}): { word: ShooterWordItem | null; nextCursor: number } {
  const {
    wordPool,
    enemies,
    weakQueue,
    usedBossIds,
    wordCursor,
    mode,
    pickMode,
  } = opts;
  if (wordPool.length === 0) return { word: null, nextCursor: wordCursor };

  if (mode === "ENDLESS" && weakQueue.length > 0 && Math.random() < 0.45) {
    return { word: weakQueue.shift() ?? null, nextCursor: wordCursor };
  }
  if (pickMode === "LONG") {
    const sortedByLen = [...wordPool].sort(
      (a, b) => b.normalizedWord.length - a.normalizedWord.length
    );
    let bossWord = sortedByLen.find((w) => !usedBossIds.has(w.wordSenseId));
    if (!bossWord) {
      usedBossIds.clear();
      bossWord = sortedByLen[0];
    }
    usedBossIds.add(bossWord.wordSenseId);
    return { word: bossWord, nextCursor: wordCursor };
  }

  const activeInitials = new Set(enemies.map((e) => e.word.normalizedWord[0]));
  if (pickMode === "SHORT") {
    const shortWord = wordPool.find(
      (w) =>
        w.normalizedWord.length <= 5 && !activeInitials.has(w.normalizedWord[0])
    );
    if (shortWord) return { word: shortWord, nextCursor: wordCursor };
  }
  for (let i = 0; i < wordPool.length; i++) {
    const candidate = wordPool[(wordCursor + i) % wordPool.length];
    if (!activeInitials.has(candidate.normalizedWord[0])) {
      return {
        word: candidate,
        nextCursor: (wordCursor + i + 1) % wordPool.length,
      };
    }
  }
  const fallback = wordPool[wordCursor % wordPool.length];
  return { word: fallback, nextCursor: (wordCursor + 1) % wordPool.length };
}

export function buildShooterSummary(opts: {
  outcomes: ShooterWordOutcome[];
  score: number;
  correctKeystrokes: number;
  totalKeystrokes: number;
  elapsedMs: number;
  maxCombo: number;
  wave: number;
  waveHistory: ShooterWavePoint[];
}): ShooterSessionSummary {
  const missedSeen = new Set<string>();
  const missedWords: ShooterWordItem[] = [];
  let clearedCount = 0;
  for (const o of opts.outcomes) {
    if (o.outcome === "CLEARED") {
      clearedCount += 1;
    } else if (!missedSeen.has(o.word.wordSenseId)) {
      missedSeen.add(o.word.wordSenseId);
      missedWords.push(o.word);
    }
  }
  return {
    score: opts.score,
    wpm: calculateWpm(opts.correctKeystrokes, opts.elapsedMs),
    accuracy: calculateAccuracy(opts.correctKeystrokes, opts.totalKeystrokes),
    maxCombo: opts.maxCombo,
    waveReached: opts.wave,
    durationMs: Math.round(opts.elapsedMs),
    totalKeystrokes: opts.totalKeystrokes,
    correctKeystrokes: opts.correctKeystrokes,
    clearedCount,
    waveHistory: [...opts.waveHistory],
    outcomes: [...opts.outcomes],
    missedWords,
  };
}

export function createMinionEnemy(opts: {
  id: number;
  word: ShooterWordItem;
  boss: ShooterEnemy;
  arenaWidth: number;
  laneY: number;
  elapsedMs: number;
  mode: ShooterMode;
}): ShooterEnemy {
  const speed = Math.max(opts.arenaWidth - DEFENSE_LINE_X, 300) / 17.0;
  return {
    id: opts.id,
    word: opts.word,
    kind: "SCOUT",
    lane: (opts.boss.lane + 1) % LANES,
    x: Math.min(opts.arenaWidth - 28, opts.boss.x + 24),
    y: opts.laneY,
    speed,
    typedIndex: 0,
    mistakes: 0,
    spawnedAtMs: opts.elapsedMs,
    firstTypedAtMs: null,
    revealedCount:
      opts.mode === "RECALL_RAIN" ? 0 : opts.word.normalizedWord.length,
    shakeRemainingMs: 0,
    flashRemainingMs: 0,
    knockbackOffset: 0,
  };
}

export function createSpawnedEnemy(opts: {
  id: number;
  word: ShooterWordItem;
  isBoss: boolean;
  wave: number;
  mode: ShooterMode;
  difficulty: ShooterDifficulty;
  shields: number;
  enemies: ShooterEnemy[];
  arenaWidth: number;
  elapsedMs: number;
  laneYFor: (lane: number) => number;
}): ShooterEnemy {
  const lane = pickSafeLane(
    opts.enemies,
    LANES,
    opts.arenaWidth,
    opts.word.normalizedWord.length
  );
  const len = opts.word.normalizedWord.length;
  let kind: EnemyKind = len <= 5 ? "SCOUT" : "CRUISER";
  let powerUp: PowerUpType | undefined;

  if (opts.isBoss) {
    kind = "CARRIER";
  } else if (opts.wave >= 3 && Math.random() < 0.18) {
    kind = "CIPHER";
  } else if (Math.random() < 0.12) {
    kind = "SUPPLY_DRONE";
    const roll = Math.random();
    const canUseLens =
      opts.mode === "RECALL_RAIN" ||
      opts.enemies.some((e) => e.kind === "CIPHER");
    if (canUseLens) {
      powerUp = roll < 0.4 ? "FREEZE" : roll < 0.72 ? "SHIELD" : "FOCUS_LENS";
    } else {
      powerUp =
        opts.shields < MAX_SHIELDS && roll >= 0.55 ? "SHIELD" : "FREEZE";
    }
  }

  const isSteadyRecall = opts.mode === "RECALL_RAIN";
  const targetCps =
    (isSteadyRecall ? 0.95 : 1.0 + (opts.wave - 1) * 0.12) *
    DIFFICULTY_SPEED_FACTOR[opts.difficulty];
  const minTravelSec = isSteadyRecall
    ? Math.max(
        opts.isBoss ? 25.0 : 18.0,
        (len / targetCps) * (opts.isBoss ? 2.7 : 2.35)
      )
    : Math.max(
        opts.isBoss ? 23.0 : 16.5,
        (len / targetCps) * (opts.isBoss ? 2.6 : 2.25)
      );
  const speed = Math.max(opts.arenaWidth - DEFENSE_LINE_X, 300) / minTravelSec;

  return {
    id: opts.id,
    word: opts.word,
    kind,
    powerUp,
    lane,
    x: opts.arenaWidth - 28,
    y: opts.laneYFor(lane),
    speed,
    typedIndex: 0,
    mistakes: 0,
    spawnedAtMs: opts.elapsedMs,
    firstTypedAtMs: null,
    revealedCount:
      kind === "CIPHER" ? 2 : opts.mode === "RECALL_RAIN" ? 0 : len,
    shakeRemainingMs: 0,
    flashRemainingMs: 0,
    knockbackOffset: 0,
  };
}
