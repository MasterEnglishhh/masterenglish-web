export type ShooterMode = "SPEED_STRIKE" | "RECALL_RAIN" | "ENDLESS";

export type ShooterDifficulty = "RELAXED" | "STANDARD" | "HARD";

export type EnemyKind = "SCOUT" | "CRUISER" | "CIPHER" | "CARRIER" | "SUPPLY_DRONE";

export type PowerUpType = "FREEZE" | "SHIELD" | "FOCUS_LENS";

export type ShooterPhase = "LOBBY" | "PLAYING" | "PAUSED" | "SUMMARY";

export type ShooterThemeId = "STAR_GUARDIAN" | "COSMIC_ARCADE" | "SKY_BALLOON";

export type ShooterThemeChoice = "AUTO" | ShooterThemeId;

export interface ShooterWordItem {
  wordSenseId: string;
  headword: string;
  normalizedWord: string;
  meaningVi: string;
  ipa: string | null;
  partOfSpeech: string;
  audioUrl: string | null;
}

export interface ShooterEnemy {
  id: number;
  word: ShooterWordItem;
  kind: EnemyKind;
  powerUp?: PowerUpType;
  lane: number;
  x: number;
  y: number;
  speed: number;
  typedIndex: number;
  mistakes: number;
  spawnedAtMs: number;
  firstTypedAtMs: number | null;
  revealedCount: number;
  shakeRemainingMs: number;
  flashRemainingMs: number;
  knockbackOffset: number;
}

export interface ShooterWordOutcome {
  word: ShooterWordItem;
  outcome: "CLEARED" | "MISSED";
  typedMs: number;
  mistakes: number;
}

export interface ShooterWavePoint {
  wave: number;
  wpm: number;
  accuracy: number;
}

export interface ShooterHudSnapshot {
  phase: ShooterPhase;
  score: number;
  wpm: number;
  accuracy: number;
  combo: number;
  maxCombo: number;
  multiplier: number;
  overdrive: boolean;
  shields: number;
  maxShields: number;
  wave: number;
  empCharge: number; // 0..100
  freezeRemainingMs: number;
  waveBannerText: string | null;
  lastMissedWord: ShooterWordItem | null;
  imeWarning: boolean;
}

export interface ShooterSessionSummary {
  score: number;
  wpm: number;
  accuracy: number;
  maxCombo: number;
  waveReached: number;
  durationMs: number;
  totalKeystrokes: number;
  correctKeystrokes: number;
  waveHistory: ShooterWavePoint[];
  outcomes: ShooterWordOutcome[];
  missedWords: ShooterWordItem[];
}
