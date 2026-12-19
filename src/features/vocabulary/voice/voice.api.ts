import { z } from "zod";
import { requestJson, type PageResponse } from "@/lib/http/http";
import { toApiResult, type ApiResult } from "@/lib/http/result";
import {
  voiceSubmissionSchema,
  type VoiceReviewStatus,
  type VoiceSubmissionDto,
} from "./voice.model";

const pageSchema = z.object({
  items: z.array(voiceSubmissionSchema),
  page: z.number(),
  size: z.number(),
  totalItems: z.number(),
  totalPages: z.number(),
  hasNext: z.boolean(),
});

export async function submitVoiceRecording(input: {
  wordId: string;
  durationMs: number;
  blob: Blob;
  filename?: string;
  signal?: AbortSignal;
}): Promise<ApiResult<VoiceSubmissionDto>> {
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
      validate: (d): d is VoiceSubmissionDto =>
        voiceSubmissionSchema.safeParse(d).success,
    }
  );
  return toApiResult(outcome);
}

export async function fetchMyVoiceSubmissions(
  params: {
    status?: VoiceReviewStatus | "ALL";
    wordId?: string;
    page?: number;
    size?: number;
  } = {},
  signal?: AbortSignal
): Promise<ApiResult<PageResponse<VoiceSubmissionDto>>> {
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
      validate: (d): d is PageResponse<VoiceSubmissionDto> =>
        pageSchema.safeParse(d).success,
    }
  );
  return toApiResult(outcome);
}
