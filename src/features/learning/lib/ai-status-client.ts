import { requestJson } from "../../../lib/http.ts";
import { isRecord } from "../../../lib/api-validation.ts";

export interface AiTutorStatus {
  enabled: boolean;
  remainingRequests: number;
  dailyRequestLimit: number;
}

const isAiTutorStatus = (v: unknown): v is AiTutorStatus =>
  isRecord(v) &&
  typeof v.enabled === "boolean" &&
  typeof v.remainingRequests === "number" &&
  typeof v.dailyRequestLimit === "number";

/** Bản sao có chủ đích của `fetchAiStatus` bên practice: learning không import practice để tránh vòng phụ thuộc. */
export function fetchAiTutorStatus(signal?: AbortSignal) {
  return requestJson<AiTutorStatus>("/api/v1/ai/status", { signal, validate: isAiTutorStatus });
}
