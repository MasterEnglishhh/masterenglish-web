import type { PageResponse } from "../../../lib/http.ts";
import { apiErrorMessage, requestJson } from "../../../lib/http.ts";
import {
  isPageResponse,
  isRecord,
  isUuid,
} from "../../../lib/api-validation.ts";
import type {
  VoiceReviewStatus,
  VoiceSubmissionDto,
} from "../types/voice-submission.ts";

const VOICE_STATUSES = ["PENDING", "PASS", "NEEDS_PRACTICE"] as const;

const isVoiceSubmission = (v: unknown): v is VoiceSubmissionDto =>
  isRecord(v) &&
  isUuid(v.id) &&
  isUuid(v.wordId) &&
  typeof v.voiceAudioUrl === "string" &&
  typeof v.mimeType === "string" &&
  typeof v.sizeBytes === "number" &&
  typeof v.durationMs === "number" &&
  (VOICE_STATUSES as readonly unknown[]).includes(v.status) &&
  typeof v.createdAt === "string";

export type VoiceResult<T> =
  | { success: true; data: T }
  | { success: false; error: { message: string; status: number } };

export async function submitVoiceRecording(input: {
  wordId: string;
  durationMs: number;
  blob: Blob;
  filename?: string;
  signal?: AbortSignal;
}): Promise<VoiceResult<VoiceSubmissionDto>> {
  const form = new FormData();
  form.append("wordId", input.wordId);
  form.append("durationMs", String(Math.max(1, Math.round(input.durationMs))));
  form.append("file", input.blob, input.filename ?? "recording.webm");

  const outcome = await requestJson<VoiceSubmissionDto>(
    "/api/v1/vocabulary/voice-submissions",
    {
      method: "POST",
      body: form,
      signal: input.signal,
      timeoutMs: 45_000,
      validate: isVoiceSubmission,
    }
  );
  if (outcome.ok) {
    return { success: true, data: outcome.data };
  }
  return {
    success: false,
    error: {
      message: apiErrorMessage(outcome),
      status: outcome.status,
    },
  };
}

export async function fetchMyVoiceSubmissions(
  params: {
    status?: VoiceReviewStatus | "ALL";
    wordId?: string;
    page?: number;
    size?: number;
  } = {},
  signal?: AbortSignal
): Promise<VoiceResult<PageResponse<VoiceSubmissionDto>>> {
  const query = new URLSearchParams();
  if (params.status && params.status !== "ALL") {
    query.set("status", params.status);
  }
  if (params.wordId) {
    query.set("wordId", params.wordId);
  }
  query.set("page", String(params.page ?? 0));
  query.set("size", String(params.size ?? 10));

  const outcome = await requestJson<PageResponse<VoiceSubmissionDto>>(
    `/api/v1/vocabulary/voice-submissions?${query}`,
    {
      signal,
      validate: (d) => isPageResponse(d, isVoiceSubmission),
    }
  );
  if (outcome.ok) {
    return { success: true, data: outcome.data };
  }
  return {
    success: false,
    error: {
      message: apiErrorMessage(outcome),
      status: outcome.status,
    },
  };
}
