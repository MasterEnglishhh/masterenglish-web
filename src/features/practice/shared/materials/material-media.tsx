"use client";

import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/overlays/dialog";
import { useMediaTicket } from "@/hooks/use-media-ticket";
import type { Material } from "../model/practice.model";

let activePracticeAudio: HTMLAudioElement | null = null;

export function claimPracticeAudio(el: HTMLAudioElement | null) {
  if (!el) return;
  if (activePracticeAudio && activePracticeAudio !== el) {
    activePracticeAudio.pause();
  }
  activePracticeAudio = el;
}

export function releasePracticeAudio(el: HTMLAudioElement | null) {
  if (el && activePracticeAudio === el) {
    activePracticeAudio = null;
  }
}

const str = (v: unknown) => (typeof v === "string" ? v : "");

export function MaterialMedia({ material }: { material: Material }) {
  const [failed, setFailed] = useState(false);
  const [revision, setRevision] = useState(0);
  const [zoomed, setZoomed] = useState(false);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const autoRetried = useRef(false);
  const resumeTime = useRef<number | null>(null);
  const {
    url: resolvedUrl,
    loading: ticketLoading,
    failed: ticketFailed,
  } = useMediaTicket(material.mediaUrl, revision);

  function retryTicket(isAudio: boolean) {
    if (!autoRetried.current) {
      if (isAudio) resumeTime.current = audioRef.current?.currentTime ?? null;
      autoRetried.current = true;
      setFailed(false);
      setRevision((v) => v + 1);
      return;
    }
    setFailed(true);
  }

  useEffect(() => {
    const element = audioRef.current;
    return () => {
      element?.pause?.();
      releasePracticeAudio(element);
    };
  }, [revision, resolvedUrl]);

  if (!material.mediaUrl) {
    return <p role="status">Học liệu chưa có đường dẫn phát.</p>;
  }
  const imageTitle = str(material.body.title);
  const imageCaption = str(material.body.caption);
  const imageAlt = str(material.body.alt_text) || imageTitle || "Ảnh học liệu";
  const hasError = failed || ticketFailed;

  return (
    <>
      {ticketLoading && !hasError && (
        <p role="status">Đang tải đường dẫn học liệu...</p>
      )}
      {resolvedUrl && material.materialType === "AUDIO" ? (
        <>
          {str(material.body.directions_text) && (
            <p>{str(material.body.directions_text)}</p>
          )}
          <audio
            key={revision}
            ref={audioRef}
            controls
            preload="none"
            src={resolvedUrl}
            onLoadedMetadata={(e) => {
              if (resumeTime.current !== null && resumeTime.current > 0) {
                e.currentTarget.currentTime = resumeTime.current;
                resumeTime.current = null;
              }
            }}
            onPlay={(e) => claimPracticeAudio(e.currentTarget)}
            onError={() => retryTicket(true)}
            aria-label="Nghe học liệu"
          />
        </>
      ) : resolvedUrl ? (
        <>
          {imageTitle && <h4>{imageTitle}</h4>}
          {/* The authenticated ticket resolves to short-lived media; native img preserves this flow. */}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            key={revision}
            className="rounded-control block h-auto max-w-full cursor-zoom-in"
            src={resolvedUrl}
            alt={imageAlt}
            loading="lazy"
            onClick={() => setZoomed(true)}
            onError={() => retryTicket(false)}
          />
          {imageCaption && <p className="italic">{imageCaption}</p>}
          <Button
            type="button"
            variant="ghost"
            size="sm"
            className="mt-2"
            aria-label={`Phóng to ${imageAlt}`}
            onClick={() => setZoomed(true)}
          >
            Phóng to ảnh
          </Button>
          {zoomed && (
            <Dialog
              title={imageTitle || imageAlt}
              onClose={() => setZoomed(false)}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                className="h-auto max-h-[76vh] max-w-full object-contain"
                src={resolvedUrl}
                alt={imageAlt}
              />
            </Dialog>
          )}
        </>
      ) : null}
      {hasError && (
        <div
          role="alert"
          className="rounded-control border-danger/30 bg-danger-soft text-danger flex flex-wrap items-center justify-between gap-3 border px-4 py-3 text-sm font-semibold"
        >
          <span>
            Chưa tải được học liệu. Dịch vụ lưu trữ có thể chưa khả dụng.
          </span>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => {
              autoRetried.current = false;
              setFailed(false);
              setRevision((v) => v + 1);
            }}
          >
            Tải lại học liệu
          </Button>
        </div>
      )}
    </>
  );
}
