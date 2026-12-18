"use client";

import { useState } from "react";
import { Check, Loader2, RotateCcw, Volume2 } from "lucide-react";
import { AuthenticatedAudioPlayer } from "@/components/shared/authenticated-audio-player";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import type { ApiResult } from "@/lib/http/result";
import { fetchMediaTicket } from "@/lib/media-ticket";
import {
  ADMIN_VOICE_STATUS_LABELS,
  formatVoiceDuration,
  formatVoiceTimestamp,
  type AdminVoiceSubmissionView,
  type GradeDecision,
} from "./voice-reviews.model";

export function VoiceReviewCard({
  item,
  onGrade,
}: {
  item: AdminVoiceSubmissionView;
  onGrade: (input: {
    id: string;
    decision: GradeDecision;
    feedbackNote: string;
    expectedUpdatedAt: string;
  }) => Promise<ApiResult<AdminVoiceSubmissionView>>;
}) {
  const [decision, setDecision] = useState<GradeDecision>(
    item.status === "PASS" || item.status === "NEEDS_PRACTICE"
      ? item.status
      : "PASS"
  );
  const [note, setNote] = useState(item.feedbackNote ?? "");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [stdUrl, setStdUrl] = useState<string | null>(null);
  const [stdLoading, setStdLoading] = useState(false);

  async function loadStandardAudio() {
    if (!item.standardAudioUrl || stdLoading) return;
    setStdLoading(true);
    setError(null);
    const resolved = await fetchMediaTicket(item.standardAudioUrl);
    setStdLoading(false);
    if (!resolved.ok) {
      setError("Không tải được âm thanh phát âm chuẩn.");
      return;
    }
    setStdUrl(resolved.data.url);
  }

  async function handleSave() {
    if (saving) return;
    setSaving(true);
    setError(null);
    const res = await onGrade({
      id: item.id,
      decision,
      feedbackNote: note,
      expectedUpdatedAt: item.updatedAt,
    });
    setSaving(false);
    if (!res.ok) {
      setError(res.error.message);
    }
  }

  const tone =
    item.status === "PASS"
      ? "success"
      : item.status === "NEEDS_PRACTICE"
        ? "warning"
        : "neutral";
  const lemmaLabel = item.lemma ?? "Từ vựng";
  const noteId = `voice-note-${item.id}`;

  return (
    <Card className="space-y-3 p-4">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <h2 className="text-ink text-lg font-bold" lang="en">
            {lemmaLabel}
          </h2>
          {item.ipa && <p className="text-ink-soft text-sm">{item.ipa}</p>}
          <p className="text-ink-soft text-xs">
            {item.learnerDisplayName ?? item.learnerEmail ?? "Học viên"} ·{" "}
            {formatVoiceTimestamp(item.createdAt)} ·{" "}
            {formatVoiceDuration(item.durationMs)}
          </p>
        </div>
        <Badge variant={tone}>{ADMIN_VOICE_STATUS_LABELS[item.status]}</Badge>
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <AuthenticatedAudioPlayer
          audioPath={item.voiceAudioUrl}
          label="Nghe voice học viên"
        />
        {item.standardAudioUrl &&
          (!stdUrl ? (
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={stdLoading}
              aria-label={`Nghe phát âm chuẩn từ ${lemmaLabel}`}
              onClick={() => void loadStandardAudio()}
            >
              {stdLoading ? (
                <Loader2 className="size-4 animate-spin" aria-hidden="true" />
              ) : (
                <Volume2 className="size-4" aria-hidden="true" />
              )}
              Phát âm chuẩn
            </Button>
          ) : (
            <audio
              controls
              autoPlay
              src={stdUrl}
              preload="none"
              className="h-9 max-w-full"
            />
          ))}
      </div>

      <div className="border-ink/10 space-y-2 border-t pt-3">
        <div className="flex flex-wrap gap-2">
          <Button
            type="button"
            size="sm"
            variant={decision === "PASS" ? "primary" : "secondary"}
            onClick={() => setDecision("PASS")}
          >
            <Check className="size-4" aria-hidden="true" />
            Đạt
          </Button>
          <Button
            type="button"
            size="sm"
            variant={decision === "NEEDS_PRACTICE" ? "primary" : "secondary"}
            onClick={() => setDecision("NEEDS_PRACTICE")}
          >
            <RotateCcw className="size-4" aria-hidden="true" />
            Cần luyện lại
          </Button>
        </div>

        <label htmlFor={noteId} className="text-ink block text-sm font-medium">
          Ghi chú cho học viên
        </label>
        <textarea
          id={noteId}
          rows={2}
          maxLength={500}
          placeholder="Nhận xét trọng âm, âm cuối hoặc ngữ điệu..."
          value={note}
          onChange={(e) => setNote(e.target.value)}
          className="border-ink/15 text-ink placeholder:text-ink-soft/70 focus:border-indigo w-full rounded-xl border bg-white/90 px-3 py-2 text-sm focus:outline-none"
        />

        <div className="flex flex-wrap items-center gap-3">
          <Button
            type="button"
            size="sm"
            disabled={saving}
            onClick={() => void handleSave()}
          >
            {saving ? "Đang lưu..." : "Lưu kết quả"}
          </Button>
          {error && (
            <p role="alert" className="text-sm text-rose-700">
              {error}
            </p>
          )}
        </div>
      </div>
    </Card>
  );
}
