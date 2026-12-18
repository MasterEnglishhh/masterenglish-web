import { z } from "zod";

export const VOICE_REVIEW_STATUSES = [
  "PENDING",
  "PASS",
  "NEEDS_PRACTICE",
] as const;

export type VoiceReviewStatus = (typeof VOICE_REVIEW_STATUSES)[number];

export const voiceSubmissionSchema = z.object({
  id: z.string().uuid(),
  wordId: z.string().uuid(),
  lemma: z.string().nullable().optional().default(null),
  ipa: z.string().nullable().optional().default(null),
  standardAudioUrl: z.string().nullable().optional().default(null),
  voiceAudioUrl: z.string(),
  mimeType: z.string(),
  sizeBytes: z.number(),
  durationMs: z.number(),
  status: z.enum(VOICE_REVIEW_STATUSES),
  feedbackNote: z.string().nullable().optional().default(null),
  reviewedAt: z.string().nullable().optional().default(null),
  createdAt: z.string(),
  updatedAt: z.string(),
});

export type VoiceSubmissionDto = z.infer<typeof voiceSubmissionSchema>;

export const VOICE_MAX_DURATION_MS = 15_000;
export const VOICE_MAX_BYTES = 2 * 1024 * 1024;

export const VOICE_STATUS_LABELS: Record<VoiceReviewStatus, string> = {
  PENDING: "Chờ giáo viên chấm",
  PASS: "Đạt",
  NEEDS_PRACTICE: "Cần luyện lại",
};

export function formatDuration(ms: number): string {
  const sec = Math.max(0.1, ms / 1000);
  return `${sec.toFixed(1)}s`;
}

export function formatDateTime(iso: string): string {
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

export function extensionForMime(mimeType: string): string {
  if (mimeType.includes("ogg")) return "ogg";
  if (mimeType.includes("mp4") || mimeType.includes("m4a")) return "m4a";
  if (mimeType.includes("mpeg") || mimeType.includes("mp3")) return "mp3";
  if (mimeType.includes("wav")) return "wav";
  return "webm";
}
