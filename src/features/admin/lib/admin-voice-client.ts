import type { PageResponse } from "../../../lib/http.ts";
import {
  isPageResponse,
  isRecord,
  isUuid,
} from "../../../lib/api-validation.ts";
import { requestWithAuth, type AdminResult } from "./admin-client.ts";

const VOICE_STATUSES = ["PENDING", "PASS", "NEEDS_PRACTICE"] as const;

export type AdminVoiceStatus = (typeof VOICE_STATUSES)[number];
export type VoiceGradeDecision = "PASS" | "NEEDS_PRACTICE";

export interface AdminVoiceSubmissionView {
  id: string;
  userId: string;
  learnerEmail: string | null;
  learnerDisplayName: string | null;
  wordId: string;
  lemma: string | null;
  ipa: string | null;
  standardAudioUrl: string | null;
  voiceAudioUrl: string;
  mimeType: string;
  sizeBytes: number;
  durationMs: number;
  status: AdminVoiceStatus;
  feedbackNote: string | null;
  reviewedBy: string | null;
  reviewerEmail: string | null;
  reviewerDisplayName: string | null;
  reviewedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

const isAdminVoiceItem = (v: unknown): v is AdminVoiceSubmissionView =>
  isRecord(v) &&
  isUuid(v.id) &&
  isUuid(v.userId) &&
  isUuid(v.wordId) &&
  typeof v.voiceAudioUrl === "string" &&
  typeof v.durationMs === "number" &&
  (VOICE_STATUSES as readonly unknown[]).includes(v.status) &&
  typeof v.createdAt === "string" &&
  typeof v.updatedAt === "string";

export function fetchAdminVoiceReviews(
  params: {
    status?: AdminVoiceStatus | "ALL";
    q?: string;
    page?: number;
    size?: number;
  } = {},
  signal?: AbortSignal
): Promise<AdminResult<PageResponse<AdminVoiceSubmissionView>>> {
  const query = new URLSearchParams();
  if (params.status && params.status !== "ALL") {
    query.set("status", params.status);
  }
  if (params.q && params.q.trim()) {
    query.set("q", params.q.trim());
  }
  query.set("page", String(params.page ?? 0));
  query.set("size", String(params.size ?? 15));

  return requestWithAuth<PageResponse<AdminVoiceSubmissionView>>(
    `/api/v1/admin/voice-reviews?${query}`,
    {
      signal,
      validate: (d) => isPageResponse(d, isAdminVoiceItem),
    }
  );
}

export function gradeAdminVoiceReview(
  id: string,
  input: { decision: VoiceGradeDecision; feedbackNote?: string; expectedUpdatedAt: string }
): Promise<AdminResult<AdminVoiceSubmissionView>> {
  return requestWithAuth<AdminVoiceSubmissionView>(
    `/api/v1/admin/voice-reviews/${encodeURIComponent(id)}`,
    {
      method: "PUT",
      body: {
        decision: input.decision,
        feedbackNote: input.feedbackNote?.trim() || null,
        expectedUpdatedAt: input.expectedUpdatedAt,
      },
      validate: isAdminVoiceItem,
    }
  );
}
