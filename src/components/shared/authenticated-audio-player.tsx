"use client";

import { useEffect, useRef, useState } from "react";
import { Loader2, Play } from "lucide-react";
import { Button } from "@/components/ui/button";
import { fetchAuthenticatedAudioBlob } from "@/lib/auth-audio";

export function AuthenticatedAudioPlayer({
  audioPath,
  label = "Nghe bản thu",
  className = "",
}: {
  audioPath: string;
  label?: string;
  className?: string;
}) {
  const [state, setState] = useState<{
    path: string;
    url: string | null;
    error: string | null;
  }>({ path: audioPath, url: null, error: null });
  const [loading, setLoading] = useState(false);
  const abortRef = useRef<AbortController | null>(null);

  const objectUrl = state.path === audioPath ? state.url : null;
  const error = state.path === audioPath ? state.error : null;

  useEffect(() => {
    const urlToRevoke = state.url;
    return () => {
      if (urlToRevoke) URL.revokeObjectURL(urlToRevoke);
    };
  }, [state.url]);

  useEffect(() => {
    return () => {
      abortRef.current?.abort();
    };
  }, [audioPath]);

  async function loadAndPlay() {
    if (loading) return;
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;
    setLoading(true);
    setState({ path: audioPath, url: null, error: null });
    const result = await fetchAuthenticatedAudioBlob(
      audioPath,
      controller.signal
    );
    if (controller.signal.aborted) return;
    setLoading(false);
    if (!result.ok) {
      setState({ path: audioPath, url: null, error: result.message });
      return;
    }
    const nextUrl = URL.createObjectURL(result.blob);
    setState({ path: audioPath, url: nextUrl, error: null });
  }

  return (
    <div className={className}>
      {!objectUrl ? (
        <Button
          type="button"
          variant="secondary"
          size="sm"
          disabled={loading}
          onClick={() => void loadAndPlay()}
        >
          {loading ? (
            <Loader2 className="size-4 animate-spin" aria-hidden="true" />
          ) : (
            <Play className="size-4" aria-hidden="true" />
          )}
          {loading ? "Đang tải..." : label}
        </Button>
      ) : (
        <audio
          controls
          autoPlay
          src={objectUrl}
          preload="none"
          className="h-9 max-w-full"
        />
      )}
      {error && (
        <p role="alert" className="mt-1.5 text-sm text-rose-700">
          {error}
        </p>
      )}
    </div>
  );
}
