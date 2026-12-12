import { z } from "zod";
import { isUuid } from "@/lib/http/api-validation";
import { requestJson } from "@/lib/http/http";
import { toApiResult, type ApiResult } from "@/lib/http/result";

export interface StudySession {
  sessionId: string;
  creditToken: string;
  version: number;
  todayActiveMinutes: number;
  closedAt: string | null;
  rolledOver: boolean;
}

export type StudySource = "LESSON" | "PRACTICE" | "FLASHCARD";

const idField = {
  LESSON: "lessonId",
  PRACTICE: "attemptId",
  FLASHCARD: "wordSenseId",
} as const;

const studySessionSchema = z.object({
  sessionId: z.string().refine(isUuid),
  creditToken: z.string().refine(isUuid),
  version: z.number().int().min(0),
  todayActiveMinutes: z.number().finite(),
  closedAt: z.string().nullable(),
  rolledOver: z.boolean(),
});

const validateStudySession = (value: unknown): value is StudySession =>
  studySessionSchema.safeParse(value).success;

export async function startStudySession(
  sourceType: StudySource,
  id: string,
): Promise<ApiResult<StudySession>> {
  const outcome = await requestJson<StudySession>("/api/v1/study-sessions", {
    method: "POST",
    body: {
      sourceType,
      [idField[sourceType]]: id,
      timezone: Intl.DateTimeFormat().resolvedOptions().timeZone,
    },
    validate: validateStudySession,
  });
  return toApiResult(outcome);
}

export async function heartbeatStudySession(
  id: string,
  body: { creditToken: string; version: number; active: boolean },
): Promise<ApiResult<StudySession>> {
  const outcome = await requestJson<StudySession>(
    `/api/v1/study-sessions/${encodeURIComponent(id)}/heartbeat`,
    { method: "POST", body, validate: validateStudySession },
  );
  return toApiResult(outcome);
}

export async function closeStudySession(
  id: string,
  creditToken: string,
): Promise<ApiResult<StudySession>> {
  const outcome = await requestJson<StudySession>(
    `/api/v1/study-sessions/${encodeURIComponent(id)}/close`,
    { method: "POST", body: { creditToken }, validate: validateStudySession },
  );
  return toApiResult(outcome);
}
