import { z } from "zod";

export const ADMIN_VOICE_STATUSES = [
  "PENDING",
  "PASS",
  "NEEDS_PRACTICE",
] as const;

export type AdminVoiceStatus = (typeof ADMIN_VOICE_STATUSES)[number];
export type GradeDecision = "PASS" | "NEEDS_PRACTICE";

export const adminVoiceSubmissionSchema = z.object({
  id: z.string().uuid(),
  userId: z.string().uuid(),
  learnerEmail: z.string().nullable().optional().default(null),
  learnerDisplayName: z.string().nullable().optional().default(null),
  wordId: z.string().uuid(),
  lemma: z.string().nullable().optional().default(null),
  ipa: z.string().nullable().optional().default(null),
  standardAudioUrl: z.string().nullable().optional().default(null),
  voiceAudioUrl: z.string(),
  mimeType: z.string(),
  sizeBytes: z.number(),
  durationMs: z.number(),
  status: z.enum(ADMIN_VOICE_STATUSES),
  feedbackNote: z.string().nullable().optional().default(null),
  reviewedBy: z.string().uuid().nullable().optional().default(null),
  reviewerEmail: z.string().nullable().optional().default(null),
  reviewerDisplayName: z.string().nullable().optional().default(null),
  reviewedAt: z.string().nullable().optional().default(null),
  createdAt: z.string(),
  updatedAt: z.string(),
});

export type AdminVoiceSubmissionView = z.infer<
  typeof adminVoiceSubmissionSchema
>;

export const ADMIN_VOICE_STATUS_LABELS: Record<AdminVoiceStatus, string> = {
  PENDING: "Chờ chấm",
  PASS: "Đạt",
  NEEDS_PRACTICE: "Cần luyện lại",
};

export function formatVoiceDuration(ms: number): string {
  return `${Math.max(0.1, ms / 1000).toFixed(1)}s`;
}

export function formatVoiceTimestamp(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return date.toLocaleString("vi-VN", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}
