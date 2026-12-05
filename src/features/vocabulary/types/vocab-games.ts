import type { ShooterWordItem } from "./typing-shooter";

export type VocabGameType = "WORD_STRIKE" | "MATCH_MADNESS" | "VOCAB_BOSS_RUSH";

export type BossUpgradeId =
  | "AEGIS"
  | "CRIT_LENS"
  | "HOURGLASS"
  | "VAMPIRIC"
  | "FIFTY_FIFTY"
  | "VENGEANCE";

export interface GameWordItem extends ShooterWordItem {
  exampleEn: string | null;
}

export interface GameItemOutcome {
  wordSenseId: string;
  outcome: "CLEARED" | "MISSED";
  responseMs: number;
  mistakes: number;
}

export interface GameSessionResult {
  gameType: VocabGameType;
  score: number;
  accuracyPct: number;
  maxCombo: number;
  stageReached: number;
  durationMs: number;
  metrics: Record<string, number | string | boolean>;
  items: GameItemOutcome[];
  missedWords: GameWordItem[];
}
