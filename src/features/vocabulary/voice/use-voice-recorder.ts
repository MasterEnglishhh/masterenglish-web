"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { submitVoiceRecording } from "./voice.api";
import {
  VOICE_MAX_BYTES,
  VOICE_MAX_DURATION_MS,
  extensionForMime,
  type VoiceSubmissionDto,
} from "./voice.model";

const PREFERRED_MIMES = [
  "audio/webm;codecs=opus",
  "audio/webm",
  "audio/ogg;codecs=opus",
  "audio/mp4",
];

function pickSupportedMime(): string {
  if (typeof MediaRecorder === "undefined") return "";
  for (const mime of PREFERRED_MIMES) {
    if (
      typeof MediaRecorder.isTypeSupported === "function" &&
      MediaRecorder.isTypeSupported(mime)
    ) {
      return mime;
    }
  }
  return "";
}

export function useVoiceRecorder({
  wordId,
  onRecordingChange,
  onSubmitted,
}: {
  wordId: string;
  onRecordingChange?: (recording: boolean) => void;
  onSubmitted?: (submission: VoiceSubmissionDto) => void;
}) {
  const [phase, setPhase] = useState<
    "idle" | "requesting" | "recording" | "preview" | "uploading"
  >("idle");
  const [elapsedMs, setElapsedMs] = useState(0);
  const [blob, setBlob] = useState<Blob | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const recorderRef = useRef<MediaRecorder | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const startedAtRef = useRef(0);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const busyRef = useRef(false);

  const clearTimer = useCallback(() => {
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }
  }, []);

  const stopStream = useCallback(() => {
    streamRef.current?.getTracks().forEach((t) => t.stop());
    streamRef.current = null;
  }, []);

  useEffect(() => {
    const url = previewUrl;
    return () => {
      if (url) URL.revokeObjectURL(url);
    };
  }, [previewUrl]);

  useEffect(() => {
    onRecordingChange?.(phase === "recording" || phase === "requesting");
  }, [phase, onRecordingChange]);

  useEffect(() => {
    return () => {
      clearTimer();
      if (recorderRef.current && recorderRef.current.state !== "inactive") {
        try {
          recorderRef.current.stop();
        } catch {
          // ignore cleanup error
        }
      }
      stopStream();
      onRecordingChange?.(false);
    };
  }, [clearTimer, stopStream, onRecordingChange]);

  const stopRecording = useCallback(() => {
    clearTimer();
    if (recorderRef.current && recorderRef.current.state !== "inactive") {
      recorderRef.current.stop();
    }
  }, [clearTimer]);

  const startRecording = useCallback(async () => {
    if (busyRef.current || phase === "recording" || phase === "requesting") {
      return;
    }
    if (
      typeof navigator === "undefined" ||
      !navigator.mediaDevices?.getUserMedia ||
      typeof MediaRecorder === "undefined"
    ) {
      setError("Trình duyệt không hỗ trợ thu âm trực tiếp.");
      return;
    }
    busyRef.current = true;
    setError(null);
    setNotice(null);
    setBlob(null);
    setPreviewUrl(null);
    setElapsedMs(0);
    setPhase("requesting");

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;
      const mime = pickSupportedMime();
      const recorder = mime
        ? new MediaRecorder(stream, { mimeType: mime })
        : new MediaRecorder(stream);
      recorderRef.current = recorder;
      chunksRef.current = [];

      recorder.ondataavailable = (ev) => {
        if (ev.data && ev.data.size > 0) chunksRef.current.push(ev.data);
      };
      recorder.onstop = () => {
        clearTimer();
        stopStream();
        busyRef.current = false;
        const duration = Math.max(200, Date.now() - startedAtRef.current);
        const type = recorder.mimeType || mime || "audio/webm";
        const recorded = new Blob(chunksRef.current, { type });
        if (!recorded.size) {
          setError("Bản thu trống, vui lòng thử lại.");
          setPhase("idle");
          return;
        }
        if (recorded.size > VOICE_MAX_BYTES) {
          setError("Bản thu vượt quá giới hạn 2 MB.");
          setPhase("idle");
          return;
        }
        setElapsedMs(duration);
        setBlob(recorded);
        setPreviewUrl(URL.createObjectURL(recorded));
        setPhase("preview");
      };

      startedAtRef.current = Date.now();
      recorder.start();
      setPhase("recording");
      timerRef.current = setInterval(() => {
        const ms = Date.now() - startedAtRef.current;
        setElapsedMs(ms);
        if (ms >= VOICE_MAX_DURATION_MS) {
          stopRecording();
        }
      }, 150);
    } catch {
      busyRef.current = false;
      stopStream();
      setPhase("idle");
      setError("Không truy cập được micro. Vui lòng cấp quyền micro.");
    }
  }, [clearTimer, phase, stopRecording, stopStream]);

  const reset = useCallback(() => {
    setBlob(null);
    setPreviewUrl(null);
    setError(null);
    setNotice(null);
    setElapsedMs(0);
    setPhase("idle");
  }, []);

  const submit = useCallback(async () => {
    if (!blob || phase === "uploading") return;
    setPhase("uploading");
    setError(null);
    setNotice(null);
    const ext = extensionForMime(blob.type);
    const res = await submitVoiceRecording({
      wordId,
      durationMs: elapsedMs || 1000,
      blob,
      filename: `recording.${ext}`,
    });
    if (!res.ok) {
      setError(res.error.message);
      setPhase("preview");
      return;
    }
    setBlob(null);
    setPreviewUrl(null);
    setPhase("idle");
    setNotice("Đã gửi bài thu cho giáo viên chấm.");
    onSubmitted?.(res.data);
  }, [blob, elapsedMs, onSubmitted, phase, wordId]);

  return {
    phase,
    elapsedMs,
    previewUrl,
    error,
    notice,
    startRecording,
    stopRecording,
    reset,
    submit,
  };
}
