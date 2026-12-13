import { z } from "zod";
import { requestJson, type PageResponse } from "@/lib/http/http";
import { toApiResult, type ApiResult } from "@/lib/http/result";
import {
  adminVoiceSubmissionSchema,
  type AdminVoiceStatus,
  type AdminVoiceSubmissionView,
  type GradeDecision,
} from "./voice-reviews.model";

const pageSchema = z.object({
  items: z.array(adminVoiceSubmissionSchema),
  page: z.number(),
  size: z.number(),
  totalItems: z.number(),
  totalPages: z.number(),
  hasNext: z.boolean(),
});

export async function fetchAdminVoiceReviews(
  params: {
    status?: AdminVoiceStatus | "ALL";
    q?: string;
    page?: number;
    size?: number;
  } = {},
  signal?: AbortSignal
): Promise<ApiResult<PageResponse<AdminVoiceSubmissionView>>> {
  const query = new URLSearchParams();
  if (params.status && params.status !== "ALL") {
    query.set("status", params.status);
  }
  if (params.q && params.q.trim()) {
    query.set("q", params.q.trim());
  }
  query.set("page", String(params.page ?? 0));
  query.set("size", String(params.size ?? 15));

  const outcome = await requestJson<PageResponse<AdminVoiceSubmissionView>>(
    `/api/v1/admin/voice-reviews?${query}`,
    {
      signal,
      validate: (d): d is PageResponse<AdminVoiceSubmissionView> =>
        pageSchema.safeParse(d).success,
    }
  );
  return toApiResult(outcome);
}

export async function gradeAdminVoiceReview(input: {
  id: string;
  decision: GradeDecision;
  feedbackNote?: string;
  expectedUpdatedAt: string;
  signal?: AbortSignal;
}): Promise<ApiResult<AdminVoiceSubmissionView>> {
  const outcome = await requestJson<AdminVoiceSubmissionView>(
    `/api/v1/admin/voice-reviews/${encodeURIComponent(input.id)}`,
    {
      method: "PUT",
      body: {
        decision: input.decision,
        feedbackNote: input.feedbackNote?.trim() || null,
        expectedUpdatedAt: input.expectedUpdatedAt,
      },
      signal: input.signal,
      validate: (d): d is AdminVoiceSubmissionView =>
        adminVoiceSubmissionSchema.safeParse(d).success,
    }
  );
  return toApiResult(outcome, {
    statusMessages: {
      409: "Bài thu này vừa được người khác cập nhật. Vui lòng tải lại danh sách.",
    },
  });
}
