"use client";

import { useEffect, useRef, useState } from "react";
import { Volume2, Pause } from "lucide-react";
import { Button } from "@/components/ui/button";
import { fetchPronunciationTicket } from "./vocabulary.api";

let currentAudio: HTMLAudioElement | null = null;

export function PronunciationPlayer({
  audioUrl,
  lemma,
  compact = false,
}: {
  audioUrl: string | null;
  lemma: string;
  compact?: boolean;
}) {
  const audio = useRef<HTMLAudioElement>(null);
  const request = useRef<AbortController | null>(null);
  const [loading, setLoading] = useState(false);
  const [ready, setReady] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [playing, setPlaying] = useState(false);

  useEffect(() => {
    const element = audio.current;
    return () => {
      request.current?.abort();
      setLoading(false);
      element?.pause();
      if (currentAudio === element) currentAudio = null;
    };
  }, [audioUrl]);

  async function play(rate: number) {
    if (!audioUrl || loading) return;
    if (compact && playing) {
      audio.current?.pause();
      setPlaying(false);
      return;
    }
    request.current?.abort();
    const pending = new AbortController();
    request.current = pending;
    setLoading(true);
    setError(null);
    const result = await fetchPronunciationTicket(audioUrl, pending.signal);
    if (pending.signal.aborted) return;
    setLoading(false);
    if (!result.ok) {
      setError(result.error.message);
      return;
    }
    const element = audio.current;
    if (!element) return;
    let signed: URL;
    try {
      signed = new URL(result.data.url);
      if (signed.protocol !== "https:") throw new Error("Invalid audio URL");
    } catch {
      setError("Không thể mở âm thanh. Vui lòng thử lại.");
      return;
    }
    currentAudio?.pause();
    currentAudio = element;
    element.src = signed.toString();
    element.defaultPlaybackRate = rate;
    element.playbackRate = rate;
    element.preservesPitch = true;
    setReady(true);
    try {
      await element.play();
      element.playbackRate = rate;
    } catch {
      if (!pending.signal.aborted) {
        setError(
          compact
            ? "Trình duyệt chặn phát tự động. Nhấn nút phát bên dưới để nghe."
            : "Nhấn nút phát bên dưới để nghe; nếu chưa được, chọn Nghe phát âm để thử lại."
        );
      }
    }
  }

  return (
    <div className={compact ? "max-w-[160px] flex-none" : "my-4"}>
      <div className="flex flex-wrap gap-2">
        <Button
          variant="secondary"
          size={compact ? "icon" : "lg"}
          className={
            compact
              ? "rounded-full border-[#e2ddf7] bg-[#f3f0ff] text-[#6251c7] shadow-none"
              : undefined
          }
          disabled={loading || !audioUrl}
          aria-label={`Nghe phát âm từ ${lemma}`}
          title={
            audioUrl ? `Nghe phát âm từ ${lemma}` : "Âm thanh chưa sẵn sàng"
          }
          onClick={() => void play(1)}
        >
          {playing ? (
            <Pause size={18} aria-hidden="true" />
          ) : (
            <Volume2 size={18} aria-hidden="true" />
          )}
          {!compact && (loading ? "Đang tải..." : "Nghe phát âm")}
        </Button>
        {!compact && (
          <Button
            variant="secondary"
            size="lg"
            disabled={loading || !audioUrl}
            aria-label={`Nghe chậm từ ${lemma}`}
            onClick={() => void play(0.8)}
          >
            Nghe chậm
          </Button>
        )}
      </div>
      {!compact && (
        <small className="text-text-muted mt-2 block">
          {audioUrl
            ? "Anh–Anh · Giọng tổng hợp"
            : "Âm thanh chưa sẵn sàng cho từ này."}
        </small>
      )}
      <audio
        ref={audio}
        controls={ready && (!compact || error !== null)}
        hidden={!ready || (compact && error === null)}
        preload="none"
        className="mt-2.5 block h-[38px] w-full max-w-[320px] [&[hidden]]:hidden"
        aria-label={`Phát âm từ ${lemma}`}
        onPlay={() => {
          if (currentAudio !== audio.current) currentAudio?.pause();
          currentAudio = audio.current;
          setError(null);
          setPlaying(true);
        }}
        onPause={() => setPlaying(false)}
        onEnded={() => setPlaying(false)}
        onError={() => {
          setPlaying(false);
          setError("Không tải được âm thanh. Chọn Nghe phát âm để thử lại.");
        }}
      />
      {error && (
        <p role="alert" className="text-danger-ink mt-2 max-w-full text-[13px]">
          {error}
        </p>
      )}
    </div>
  );
}
