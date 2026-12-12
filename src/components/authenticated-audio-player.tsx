"use client";

import { useEffect, useRef, useState } from "react";
import { Play, Loader2 } from "lucide-react";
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
    const result = await fetchAuthenticatedAudioBlob(audioPath, controller.signal);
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
        <button
          type="button"
          className="button button-light btn-sm"
          disabled={loading}
          onClick={() => void loadAndPlay()}
        >
          {loading ? (
            <Loader2 size={15} className="spin" aria-hidden="true" />
          ) : (
            <Play size={15} aria-hidden="true" />
          )}
          {loading ? "Đang tải..." : label}
        </button>
      ) : (
        <audio controls autoPlay src={objectUrl} preload="none" />
      )}
      {error && (
        <p role="alert" className="field-error">
          {error}
        </p>
      )}
    </div>
  );
}
