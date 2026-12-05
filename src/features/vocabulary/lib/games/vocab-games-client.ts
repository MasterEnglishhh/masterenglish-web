import { requestJson, type HttpOutcome } from "../../../../lib/http.ts";
import type { GameSessionResult, VocabGameType } from "../../types/vocab-games";

export interface StartVocabGameResponse {
  sessionId: string;
  startedAt: string;
}

export interface CompleteVocabGameResponse {
  score: number;
  accuracyPct: number;
  stageReached: number;
}

export interface VocabGameSummaryDto {
  bestScore: number;
  bestStage: number;
  avgAccuracy: number;
  totalSessions: number;
}

export function startVocabGameSession(body: {
  deckId: string;
  gameType: VocabGameType;
  mode: string;
  difficulty?: string;
}): Promise<HttpOutcome<StartVocabGameResponse>> {
  return requestJson<StartVocabGameResponse>("/api/v1/vocabulary/game-sessions", {
    method: "POST",
    body,
  });
}

export function completeVocabGameSession(
  sessionId: string,
  result: GameSessionResult,
): Promise<HttpOutcome<CompleteVocabGameResponse>> {
  return requestJson<CompleteVocabGameResponse>(
    `/api/v1/vocabulary/game-sessions/${encodeURIComponent(sessionId)}/complete`,
    {
      method: "POST",
      body: {
        durationMs: result.durationMs,
        score: result.score,
        accuracyPct: result.accuracyPct,
        maxCombo: result.maxCombo,
        stageReached: result.stageReached,
        metrics: result.metrics,
        items: result.items,
      },
    },
  );
}

export function fetchVocabGameSummary(
  gameType?: VocabGameType,
): Promise<HttpOutcome<VocabGameSummaryDto>> {
  const qs = gameType ? `?gameType=${encodeURIComponent(gameType)}` : "";
  return requestJson<VocabGameSummaryDto>(`/api/v1/vocabulary/game-sessions/summary${qs}`);
}
