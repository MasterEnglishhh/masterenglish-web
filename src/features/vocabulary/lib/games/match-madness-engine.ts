import { shuffleArray } from "./shared-word-pool.ts";
import type { GameItemOutcome, GameSessionResult, GameWordItem } from "../../types/vocab-games.ts";

export const MATCH_DURATION_MS = 90_000;
export const MATCH_SLOTS = 5;

export interface MatchSlot {
  slotIndex: number;
  wordSenseId: string;
  label: string;
  audioUrl: string | null;
  status: "IDLE" | "MATCHED" | "WRONG";
}

export interface MatchAttemptResult {
  matched: boolean;
  feverTriggered: boolean;
  pointsAwarded: number;
}

export class MatchMadnessEngine {
  private pool: GameWordItem[];
  private cursor = 0;
  private weakQueue: GameWordItem[] = [];
  private activeWordMap = new Map<string, GameWordItem>();

  public leftSlots: MatchSlot[] = [];
  public rightSlots: MatchSlot[] = [];
  public remainingMs = MATCH_DURATION_MS;
  public elapsedMs = 0;
  public score = 0;
  public combo = 0;
  public maxCombo = 0;
  public pairsMatched = 0;
  public totalAttempts = 0;
  public finished = false;
  public outcomes: GameItemOutcome[] = [];
  public missedMap = new Map<string, GameWordItem>();

  constructor(words: GameWordItem[]) {
    this.pool = shuffleArray(words);
    this.initBoard();
  }

  private initBoard(): void {
    const initial: GameWordItem[] = [];
    for (let i = 0; i < MATCH_SLOTS; i++) {
      const next = this.pickNextWord(initial);
      if (next) initial.push(next);
    }

    const leftOrder = shuffleArray(initial);
    const rightOrder = shuffleArray(initial);

    this.leftSlots = leftOrder.map((w, idx) => ({
      slotIndex: idx,
      wordSenseId: w.wordSenseId,
      label: w.headword,
      audioUrl: w.audioUrl,
      status: "IDLE",
    }));

    this.rightSlots = rightOrder.map((w, idx) => ({
      slotIndex: idx,
      wordSenseId: w.wordSenseId,
      label: w.meaningVi,
      audioUrl: null,
      status: "IDLE",
    }));

    this.activeWordMap.clear();
    for (const w of initial) this.activeWordMap.set(w.wordSenseId, w);
  }

  public getMultiplier(): number {
    if (this.combo >= 20) return 3;
    if (this.combo >= 10) return 2;
    return 1;
  }

  public tick(dtMs: number): void {
    if (this.finished) return;
    const clamped = Math.min(Math.max(dtMs, 0), 100);
    this.elapsedMs += clamped;
    this.remainingMs = Math.max(0, this.remainingMs - clamped);
    if (this.remainingMs === 0) {
      this.finished = true;
    }
  }

  public attemptMatch(leftIndex: number, rightIndex: number): MatchAttemptResult {
    if (this.finished) return { matched: false, feverTriggered: false, pointsAwarded: 0 };
    const left = this.leftSlots[leftIndex];
    const right = this.rightSlots[rightIndex];
    if (!left || !right || left.status === "MATCHED" || right.status === "MATCHED") {
      return { matched: false, feverTriggered: false, pointsAwarded: 0 };
    }

    this.totalAttempts += 1;
    if (left.wordSenseId === right.wordSenseId) {
      this.combo += 1;
      if (this.combo > this.maxCombo) this.maxCombo = this.combo;
      this.pairsMatched += 1;
      const feverTriggered = this.combo > 0 && this.combo % 10 === 0;
      if (feverTriggered) {
        this.remainingMs = Math.min(MATCH_DURATION_MS, this.remainingMs + 5000);
      }

      const points = 50 * this.getMultiplier();
      this.score += points;
      left.status = "MATCHED";
      right.status = "MATCHED";

      this.outcomes.push({
        wordSenseId: left.wordSenseId,
        outcome: "CLEARED",
        responseMs: 900,
        mistakes: 0,
      });

      return { matched: true, feverTriggered, pointsAwarded: points };
    }

    this.combo = 0;
    left.status = "WRONG";
    right.status = "WRONG";
    const word = this.activeWordMap.get(left.wordSenseId);
    if (word) {
      this.weakQueue.push(word);
      this.missedMap.set(word.wordSenseId, word);
    }
    this.outcomes.push({
      wordSenseId: left.wordSenseId,
      outcome: "MISSED",
      responseMs: 1200,
      mistakes: 1,
    });
    return { matched: false, feverTriggered: false, pointsAwarded: 0 };
  }

  public clearWrongStatus(): void {
    for (const s of this.leftSlots) if (s.status === "WRONG") s.status = "IDLE";
    for (const s of this.rightSlots) if (s.status === "WRONG") s.status = "IDLE";
  }

  public refillMatched(leftIndex: number, rightIndex: number): void {
    const oldLeft = this.leftSlots[leftIndex];
    if (oldLeft) this.activeWordMap.delete(oldLeft.wordSenseId);

    const activeList = [...this.activeWordMap.values()];
    const next = this.pickNextWord(activeList);
    if (!next) return;

    this.activeWordMap.set(next.wordSenseId, next);
    this.leftSlots[leftIndex] = {
      slotIndex: leftIndex,
      wordSenseId: next.wordSenseId,
      label: next.headword,
      audioUrl: next.audioUrl,
      status: "IDLE",
    };
    this.rightSlots[rightIndex] = {
      slotIndex: rightIndex,
      wordSenseId: next.wordSenseId,
      label: next.meaningVi,
      audioUrl: null,
      status: "IDLE",
    };
  }

  public buildResult(): GameSessionResult {
    const accuracyPct =
      this.totalAttempts <= 0 ? 100 : Math.round((this.pairsMatched / this.totalAttempts) * 100);
    return {
      gameType: "MATCH_MADNESS",
      score: this.score,
      accuracyPct,
      maxCombo: this.maxCombo,
      stageReached: Math.max(1, Math.floor(this.pairsMatched / 5) + 1),
      durationMs: Math.round(this.elapsedMs),
      metrics: { pairsMatched: this.pairsMatched },
      items: [...this.outcomes],
      missedWords: [...this.missedMap.values()],
    };
  }

  private pickNextWord(exclude: GameWordItem[]): GameWordItem | null {
    if (this.pool.length === 0) return null;
    const usedIds = new Set(exclude.map((w) => w.wordSenseId));
    const usedMeanings = new Set(exclude.map((w) => w.meaningVi.trim().toLowerCase()));

    while (this.weakQueue.length > 0) {
      const candidate = this.weakQueue.shift()!;
      if (!usedIds.has(candidate.wordSenseId) && !usedMeanings.has(candidate.meaningVi.trim().toLowerCase())) {
        return candidate;
      }
    }

    for (let i = 0; i < this.pool.length; i++) {
      const candidate = this.pool[(this.cursor + i) % this.pool.length];
      if (!usedIds.has(candidate.wordSenseId) && !usedMeanings.has(candidate.meaningVi.trim().toLowerCase())) {
        this.cursor = (this.cursor + i + 1) % this.pool.length;
        return candidate;
      }
    }

    const fallback = this.pool[this.cursor % this.pool.length];
    this.cursor = (this.cursor + 1) % this.pool.length;
    return fallback;
  }
}
