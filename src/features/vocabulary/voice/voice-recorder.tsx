"use client";

import { useEffect, useState } from "react";
import { Mic, RotateCcw, Send, Square } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { fetchMyVoiceSubmissions } from "./voice.api";
import {
  VOICE_STATUS_LABELS,
  formatDuration,
  type VoiceSubmissionDto,
} from "./voice.model";
import { useVoiceRecorder } from "./use-voice-recorder";

export function VoiceRecorder({
  wordId,
  lemma,
  compact = false,
  onRecordingChange,
}: {
  wordId: string;
  lemma: string;
  compact?: boolean;
  onRecordingChange?: (recording: boolean) => void;
}) {
  const [latest, setLatest] = useState<VoiceSubmissionDto | null>(null);
  const {
    phase,
    elapsedMs,
    previewUrl,
    error,
    notice,
    startRecording,
    stopRecording,
    reset,
    submit,
  } = useVoiceRecorder({
    wordId,
    onRecordingChange,
    onSubmitted: (sub) => setLatest(sub),
  });

  useEffect(() => {
    const controller = new AbortController();
    void fetchMyVoiceSubmissions(
      { wordId, page: 0, size: 1 },
      controller.signal
    ).then((res) => {
      if (!controller.signal.aborted && res.ok) {
        setLatest(res.data.items[0] ?? null);
      }
    });
    return () => controller.abort();
  }, [wordId]);

  const statusTone =
    latest?.status === "PASS"
      ? "success"
      : latest?.status === "NEEDS_PRACTICE"
        ? "warning"
        : "neutral";

  return (
    <section
      aria-label={`Thu âm phát âm từ ${lemma}`}
      className={
        compact
          ? "border-ink/10 mt-3 flex flex-wrap items-center gap-2 rounded-2xl border bg-white/75 px-3 py-2"
          : "border-ink/10 mt-3 flex flex-col gap-2.5 rounded-2xl border bg-white/80 p-3.5"
      }
    >
      <div className="flex flex-wrap items-center gap-2">
        {phase === "idle" || phase === "requesting" ? (
          <Button
            type="button"
            variant="secondary"
            size="sm"
            disabled={phase === "requesting"}
            onClick={() => void startRecording()}
          >
            <Mic className="size-4" aria-hidden="true" />
            {phase === "requesting" ? "Đang mở micro..." : "Thu âm phát âm"}
          </Button>
        ) : phase === "recording" ? (
          <Button
            type="button"
            variant="danger"
            size="sm"
            onClick={stopRecording}
          >
            <Square className="size-3.5" aria-hidden="true" />
            Dừng ({formatDuration(elapsedMs)})
          </Button>
        ) : null}

        {latest && (
          <Badge variant={statusTone}>
            {VOICE_STATUS_LABELS[latest.status]}
          </Badge>
        )}
      </div>

      {previewUrl && (
        <div className="flex flex-wrap items-center gap-2">
          <audio
            controls
            src={previewUrl}
            preload="metadata"
            className="h-9 max-w-full"
          />
          <Button
            type="button"
            size="sm"
            disabled={phase === "uploading"}
            onClick={() => void submit()}
          >
            <Send className="size-3.5" aria-hidden="true" />
            {phase === "uploading" ? "Đang gửi..." : "Gửi giáo viên chấm"}
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            disabled={phase === "uploading"}
            onClick={reset}
          >
            <RotateCcw className="size-3.5" aria-hidden="true" />
            Thu lại
          </Button>
        </div>
      )}

      {notice && (
        <p role="status" className="text-sm font-medium text-emerald-700">
          {notice}
        </p>
      )}
      {error && (
        <p role="alert" className="text-sm text-rose-700">
          {error}
        </p>
      )}
    </section>
  );
}
