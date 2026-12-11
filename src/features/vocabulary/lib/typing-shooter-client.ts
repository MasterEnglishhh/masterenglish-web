import { isRecord, isUuid } from "../../../lib/http/api-validation.ts";
import { requestJson, type HttpOutcome } from "../../../lib/http/http.ts";
import type {
  ShooterDifficulty,
  ShooterMode,
  ShooterSessionSummary,
} from "../types/typing-shooter";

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
  score: number;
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

function isNonNegativeInt(value: unknown): value is number {
  return typeof value === "number" && Number.isSafeInteger(value) && value >= 0;
}

function isStartTypingSessionResponse(data: unknown): boolean {
  return (
    isRecord(data) &&
    isUuid(data.sessionId) &&
    typeof data.startedAt === "string" &&
    data.startedAt.length > 0
  );
}

function isCompleteTypingSessionResponse(data: unknown): boolean {
  return (
    isRecord(data) &&
    isNonNegativeInt(data.score) &&
    isNonNegativeInt(data.wpm) &&
    isNonNegativeInt(data.accuracyPct) &&
    data.accuracyPct <= 100
  );
}

function isTypingSessionSummaryDto(data: unknown): boolean {
  return (
    isRecord(data) &&
    isNonNegativeInt(data.bestScore) &&
    isNonNegativeInt(data.bestWpm) &&
    isNonNegativeInt(data.avgAccuracy) &&
    data.avgAccuracy <= 100 &&
    isNonNegativeInt(data.totalSessions)
  );
}

export function startTypingSession(
  body: StartTypingSessionRequest
): Promise<HttpOutcome<StartTypingSessionResponse>> {
  return requestJson<StartTypingSessionResponse>(
    "/api/v1/vocabulary/typing-sessions",
    {
      method: "POST",
      body,
      validate: isStartTypingSessionResponse,
    }
  );
}

export function completeTypingSession(
  sessionId: string,
  summary: ShooterSessionSummary
): Promise<HttpOutcome<CompleteTypingSessionResponse>> {
  if (!isUuid(sessionId)) {
    return Promise.resolve({
      ok: false,
      reason: "http",
      status: 400,
      problem: {
        code: "VALIDATION_ERROR",
        detail: "Mã phiên chơi không hợp lệ.",
      },
      retryAfterSeconds: null,
    });
  }
  const payload: CompleteTypingSessionRequest = {
    durationMs: summary.durationMs,
    waveReached: summary.waveReached,
    maxCombo: summary.maxCombo,
    totalKeystrokes: summary.totalKeystrokes,
    correctKeystrokes: summary.correctKeystrokes,
    score: summary.score,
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
      validate: isCompleteTypingSessionResponse,
    }
  );
}

export function fetchTypingSessionSummary(): Promise<
  HttpOutcome<TypingSessionSummaryDto>
> {
  return requestJson<TypingSessionSummaryDto>(
    "/api/v1/vocabulary/typing-sessions/summary",
    {
      validate: isTypingSessionSummaryDto,
    }
  );
}
