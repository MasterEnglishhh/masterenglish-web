"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Mic, RotateCcw, Send, Square } from "lucide-react";
import { AuthenticatedAudioPlayer } from "@/components/authenticated-audio-player";
import { isUuid } from "@/lib/api-validation";
import {
  fetchMyVoiceSubmissions,
  submitVoiceRecording,
} from "../lib/voice-submission-client";
import type {
  VoiceReviewStatus,
  VoiceSubmissionDto,
} from "../types/voice-submission";
import styles from "./vocabulary.module.css";

const MAX_DURATION_MS = 15_000;
const MAX_AUDIO_BYTES = 2 * 1024 * 1024;
const MIME_CANDIDATES = [
  "audio/webm;codecs=opus",
  "audio/webm",
  "audio/mp4",
  "audio/ogg;codecs=opus",
];
const STATUS_LABELS: Record<VoiceReviewStatus, string> = {
  PENDING: "Chờ giáo viên chấm",
  PASS: "Đạt",
  NEEDS_PRACTICE: "Cần luyện lại",
};
function pickRecorderMimeType(): string {
  if (typeof MediaRecorder === "undefined") return "";
  for (const candidate of MIME_CANDIDATES) {
    if (MediaRecorder.isTypeSupported(candidate)) return candidate;
  }
  return "";
}
function extensionForBlobType(mime: string): string {
  const lower = mime.toLowerCase();
  if (lower.includes("mp4") || lower.includes("m4a")) return "m4a";
  if (lower.includes("ogg")) return "ogg";
  if (lower.includes("wav")) return "wav";
  if (lower.includes("mpeg")) return "mp3";
  return "webm";
}

export function VoiceRecorder({
  wordId,
  lemma,
  compact = false,
  onSubmitted,
  onRecordingChange,
}: {
  wordId: string;
  lemma: string;
  compact?: boolean;
  onSubmitted?: (submission: VoiceSubmissionDto) => void;
  onRecordingChange?: (recording: boolean) => void;
}) {
  const [latest, setLatest] = useState<VoiceSubmissionDto | null>(null);
  const [recording, setRecording] = useState(false);
  const [elapsedMs, setElapsedMs] = useState(0);
  const [draft, setDraft] = useState<{
    blob: Blob;
    url: string;
    durationMs: number;
  } | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const mountedRef = useRef(true);
  const startingRef = useRef(false);
  const onRecordingChangeRef = useRef(onRecordingChange);
  useEffect(() => {
    onRecordingChangeRef.current = onRecordingChange;
  }, [onRecordingChange]);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const autoStopRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const startAtRef = useRef<number>(0);

  const cleanupMedia = useCallback(() => {
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }
    if (autoStopRef.current) {
      clearTimeout(autoStopRef.current);
      autoStopRef.current = null;
    }
    if (
      recorderRef.current &&
      recorderRef.current.state !== "inactive"
    ) {
      try {
        recorderRef.current.stop();
      } catch {
        // ignore stop errors on unmount
      }
    }
    recorderRef.current = null;
    if (streamRef.current) {
      for (const track of streamRef.current.getTracks()) track.stop();
      streamRef.current = null;
    }
    onRecordingChangeRef.current?.(false);
  }, []);

  useEffect(() => {
    mountedRef.current = true;
    const controller = new AbortController();
    if (isUuid(wordId)) {
      void fetchMyVoiceSubmissions({ wordId, page: 0, size: 1 }, controller.signal)
        .then((res) => {
          if (controller.signal.aborted) return;
          if (res.success) {
            setLatest(res.data.items[0] ?? null);
          }
        });
    }

    return () => {
      mountedRef.current = false;
      controller.abort();
      cleanupMedia();
    };
  }, [wordId, cleanupMedia]);

  useEffect(() => {
    return () => {
      if (draft) URL.revokeObjectURL(draft.url);
    };
  }, [draft]);

  function stopRecording() {
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }
    if (autoStopRef.current) {
      clearTimeout(autoStopRef.current);
      autoStopRef.current = null;
    }
    if (recorderRef.current && recorderRef.current.state !== "inactive") {
      recorderRef.current.stop();
    }
    setRecording(false);
    onRecordingChangeRef.current?.(false);
  }

  async function startRecording() {
    if (recording || submitting || startingRef.current) return;
    setError(null);
    setNotice(null);

    if (
      typeof navigator === "undefined" ||
      !navigator.mediaDevices?.getUserMedia ||
      typeof MediaRecorder === "undefined"
    ) {
      setError("Trình duyệt hiện tại chưa hỗ trợ thu âm trực tiếp.");
      return;
    }

    startingRef.current = true;
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      if (!mountedRef.current) {
        for (const track of stream.getTracks()) {
          track.stop();
        }
        return;
      }
      streamRef.current = stream;
      const mimeType = pickRecorderMimeType();
      const recorder = mimeType
        ? new MediaRecorder(stream, { mimeType })
        : new MediaRecorder(stream);
      recorderRef.current = recorder;
      chunksRef.current = [];
      startAtRef.current = Date.now();
      setElapsedMs(0);

      recorder.ondataavailable = (event) => {
        if (event.data && event.data.size > 0) {
          chunksRef.current.push(event.data);
        }
      };

      recorder.onstop = () => {
        const duration = Math.min(
          MAX_DURATION_MS,
          Math.max(1, Date.now() - startAtRef.current)
        );
        const rawType =
          recorder.mimeType || mimeType || chunksRef.current[0]?.type || "audio/webm";
        const blob = new Blob(chunksRef.current, { type: rawType });
        chunksRef.current = [];
        for (const track of stream.getTracks()) {
          track.stop();
        }
        streamRef.current = null;
        setRecording(false);
        onRecordingChangeRef.current?.(false);
        if (!mountedRef.current) return;

        if (blob.size === 0) {
          setError("Bản thu trống. Vui lòng thử thu lại.");
          return;
        }
        if (blob.size > MAX_AUDIO_BYTES) {
          setError("Bản thu vượt quá giới hạn 2 MB. Hãy thu ngắn hơn.");
          return;
        }
        const url = URL.createObjectURL(blob);
        setDraft((prev) => {
          if (prev) URL.revokeObjectURL(prev.url);
          return { blob, url, durationMs: duration };
        });
      };

      recorder.start();
      setRecording(true);
      onRecordingChangeRef.current?.(true);
      timerRef.current = setInterval(() => {
        setElapsedMs(Math.min(MAX_DURATION_MS, Date.now() - startAtRef.current));
      }, 200);
      autoStopRef.current = setTimeout(stopRecording, MAX_DURATION_MS);
    } catch {
      cleanupMedia();
      setRecording(false);
      setError("Không truy cập được micro. Hãy cấp quyền micro cho trình duyệt.");
    } finally {
      startingRef.current = false;
    }
  }

  function resetDraft() {
    setDraft((prev) => {
      if (prev) URL.revokeObjectURL(prev.url);
      return null;
    });
    setElapsedMs(0);
    setError(null);
    setNotice(null);
  }

  async function submitDraft() {
    if (!draft || submitting) return;
    setSubmitting(true);
    setError(null);
    setNotice(null);
    const filename = `voice.${extensionForBlobType(draft.blob.type)}`;
    const result = await submitVoiceRecording({
      wordId,
      durationMs: draft.durationMs,
      blob: draft.blob,
      filename,
    });
    setSubmitting(false);
    if (!result.success) {
      setError(result.error.message);
      return;
    }
    setLatest(result.data);
    setDraft((prev) => {
      if (prev) URL.revokeObjectURL(prev.url);
      return null;
    });
    setNotice("Đã gửi bài thu cho giáo viên chấm.");
    onSubmitted?.(result.data);
  }

  const secondsText = `${(elapsedMs / 1000).toFixed(1)}s / 15s`;

  return (
    <div
      className={`${styles.voiceBox} ${compact ? styles.voiceBoxCompact : ""}`}
      aria-label={`Thu âm phát âm từ ${lemma}`}
    >
      <div className={styles.voiceHeader}>
        <span className={styles.voiceTitle}>Luyện nói &amp; gửi giáo viên chấm</span>
        {latest && (
          <span
            className={styles.voiceStatusBadge}
            data-status={latest.status}
          >
            {STATUS_LABELS[latest.status]}
          </span>
        )}
      </div>

      {latest?.feedbackNote && (
        <p className={styles.voiceFeedback}>
          <strong>Nhận xét:</strong> {latest.feedbackNote}
        </p>
      )}

      <div className={styles.voiceControls}>
        {!recording && !draft && (
          <button
            type="button"
            className={styles.secondary}
            onClick={() => void startRecording()}
          >
            <Mic size={15} aria-hidden="true" />
            {latest ? "Thu âm lượt mới" : "Thu âm phát âm"}
          </button>
        )}

        {recording && (
          <button
            type="button"
            className="btn-primary btn-sm"
            onClick={stopRecording}
          >
            <Square size={14} aria-hidden="true" />
            Dừng ({secondsText})
          </button>
        )}

        {draft && (
          <div className={styles.voiceDraft}>
            <audio controls src={draft.url} preload="none" />
            <div className={styles.voiceDraftActions}>
              <button
                type="button"
                className={styles.secondary}
                disabled={submitting}
                onClick={resetDraft}
              >
                <RotateCcw size={14} aria-hidden="true" />
                Thu lại
              </button>
              <button
                type="button"
                className="btn-primary btn-sm"
                disabled={submitting}
                onClick={() => void submitDraft()}
              >
                <Send size={14} aria-hidden="true" />
                {submitting ? "Đang gửi..." : "Gửi giáo viên chấm"}
              </button>
            </div>
            {latest?.status === "PENDING" && (
              <small className={styles.muted}>
                Gửi bản mới sẽ thay thế bài thu đang chờ chấm trước đó.
              </small>
            )}
          </div>
        )}
      </div>

      {!recording && !draft && latest && !compact && (
        <AuthenticatedAudioPlayer
          audioPath={latest.voiceAudioUrl}
          label="Nghe lại bài đã nộp"
          className={styles.voiceReplay}
        />
      )}

      {notice && (
        <p role="status" className={styles.voiceNotice}>
          {notice}
        </p>
      )}
      {error && (
        <p role="alert" className={styles.error}>
          {error}
        </p>
      )}
    </div>
  );
}
