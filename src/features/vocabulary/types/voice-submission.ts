export type VoiceReviewStatus = "PENDING" | "PASS" | "NEEDS_PRACTICE";

export interface VoiceSubmissionDto {
  id: string;
  wordId: string;
  lemma: string | null;
  ipa: string | null;
  standardAudioUrl: string | null;
  voiceAudioUrl: string;
  mimeType: string;
  sizeBytes: number;
  durationMs: number;
  status: VoiceReviewStatus;
  feedbackNote: string | null;
  reviewedAt: string | null;
  createdAt: string;
  updatedAt: string;
}
