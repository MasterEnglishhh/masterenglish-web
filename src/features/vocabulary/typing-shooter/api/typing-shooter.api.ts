import { z } from "zod";
import { isUuid } from "@/lib/http/api-validation";
import { requestJson } from "@/lib/http/http";
import { toApiResult, type ApiResult } from "@/lib/http/result";
import type {
  ShooterDifficulty,
  ShooterMode,
  ShooterSessionSummary,
} from "../model/typing-shooter";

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

const count = z.number().int().nonnegative();
const percentage = count.max(100);
const startResponse = z.object({
  sessionId: z.string().refine(isUuid),
  startedAt: z.string().min(1),
});
const completeResponse = z.object({
  score: count,
  wpm: count,
  accuracyPct: percentage,
});
const sessionSummary = z.object({
  bestScore: count,
  bestWpm: count,
  avgAccuracy: percentage,
  totalSessions: count,
});

export function startTypingSession(
  body: StartTypingSessionRequest
): Promise<ApiResult<StartTypingSessionResponse>> {
  return requestJson<StartTypingSessionResponse>(
    "/api/v1/vocabulary/typing-sessions",
    {
      method: "POST",
      body,
      validate: (value) => startResponse.safeParse(value).success,
    }
  ).then((outcome) => toApiResult(outcome));
}

export function completeTypingSession(
  sessionId: string,
  summary: ShooterSessionSummary
): Promise<ApiResult<CompleteTypingSessionResponse>> {
  if (!isUuid(sessionId)) {
    return Promise.resolve({
      ok: false,
      error: {
        status: 400,
        retryable: false,
        code: "VALIDATION_ERROR",
        message: "Mã phiên chơi không hợp lệ.",
      },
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
      validate: (value) => completeResponse.safeParse(value).success,
    }
  ).then((outcome) => toApiResult(outcome));
}

export function fetchTypingSessionSummary(): Promise<
  ApiResult<TypingSessionSummaryDto>
> {
  return requestJson<TypingSessionSummaryDto>(
    "/api/v1/vocabulary/typing-sessions/summary",
    {
      validate: (value) => sessionSummary.safeParse(value).success,
    }
  ).then((outcome) => toApiResult(outcome));
}
