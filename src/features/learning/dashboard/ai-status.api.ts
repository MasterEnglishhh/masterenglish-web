import { z } from "zod";
import { requestJson } from "@/lib/http/http";
import { toApiResult, type ApiResult } from "@/lib/http/result";

export interface AiTutorStatus {
  enabled: boolean;
  remainingRequests: number;
  dailyRequestLimit: number;
}

const aiTutorStatusSchema = z.object({
  enabled: z.boolean(),
  remainingRequests: z.number().finite(),
  dailyRequestLimit: z.number().finite(),
});

/** Bản sao có chủ đích của `fetchAiStatus` bên practice: learning không import practice để tránh vòng phụ thuộc. */
export async function fetchAiTutorStatus(
  signal?: AbortSignal
): Promise<ApiResult<AiTutorStatus>> {
  const outcome = await requestJson<AiTutorStatus>("/api/v1/ai/status", {
    signal,
    validate: (value): value is AiTutorStatus =>
      aiTutorStatusSchema.safeParse(value).success,
  });
  return toApiResult(outcome);
}
