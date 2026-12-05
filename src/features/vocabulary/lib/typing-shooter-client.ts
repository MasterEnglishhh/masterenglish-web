import { requestJson, type HttpOutcome } from "../../../lib/http.ts";
import type { ShooterDifficulty, ShooterMode, ShooterSessionSummary } from "../types/typing-shooter";

export interface StartTypingSessionRequest {
  deckId: string;
  mode: ShooterMode;
  difficulty: ShooterDifficulty;
}

export interface StartTypingSessionResponse {
  sessionId: string;
  startedAt: string;
}

export interface CompleteTypingSessionRequest {
  durationMs: number;
  waveReached: number;
  maxCombo: number;
  totalKeystrokes: number;
  correctKeystrokes: number;
  items: {
    wordSenseId: string;
    outcome: "CLEARED" | "MISSED";
    typedMs: number;
    mistakes: number;
  }[];
}

export interface CompleteTypingSessionResponse {
  score: number;
  wpm: number;
  accuracyPct: number;
}

export interface TypingSessionSummaryDto {
  bestScore: number;
  bestWpm: number;
  avgAccuracy: number;
  totalSessions: number;
}

export function startTypingSession(
  body: StartTypingSessionRequest,
): Promise<HttpOutcome<StartTypingSessionResponse>> {
  return requestJson<StartTypingSessionResponse>("/api/v1/vocabulary/typing-sessions", {
    method: "POST",
    body,
  });
}

export function completeTypingSession(
  sessionId: string,
  summary: ShooterSessionSummary,
): Promise<HttpOutcome<CompleteTypingSessionResponse>> {
  const payload: CompleteTypingSessionRequest = {
    durationMs: summary.durationMs,
    waveReached: summary.waveReached,
    maxCombo: summary.maxCombo,
    totalKeystrokes: summary.totalKeystrokes,
    correctKeystrokes: summary.correctKeystrokes,
    items: summary.outcomes.map((o) => ({
      wordSenseId: o.word.wordSenseId,
      outcome: o.outcome,
      typedMs: o.typedMs,
      mistakes: o.mistakes,
    })),
  };
  return requestJson<CompleteTypingSessionResponse>(
    `/api/v1/vocabulary/typing-sessions/${encodeURIComponent(sessionId)}/complete`,
    {
      method: "POST",
      body: payload,
    },
  );
}

export function fetchTypingSessionSummary(): Promise<HttpOutcome<TypingSessionSummaryDto>> {
  return requestJson<TypingSessionSummaryDto>("/api/v1/vocabulary/typing-sessions/summary");
}
