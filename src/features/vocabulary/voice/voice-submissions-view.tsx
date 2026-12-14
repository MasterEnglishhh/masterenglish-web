"use client";

import { useCallback, useEffect, useState } from "react";
import { EmptyState } from "@/components/shared/feedback/empty-state";
import { ErrorState } from "@/components/shared/feedback/error-state";
import { AuthenticatedAudioPlayer } from "@/components/shared/authenticated-audio-player";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Pagination } from "@/components/ui/data-display/pagination";
import { Skeleton } from "@/components/ui/skeleton";
import type { PageResponse } from "@/lib/http/http";
import { fetchMyVoiceSubmissions } from "./voice.api";
import {
  VOICE_STATUS_LABELS,
  formatDateTime,
  formatDuration,
  type VoiceReviewStatus,
  type VoiceSubmissionDto,
} from "./voice.model";

const FILTER_OPTIONS: ReadonlyArray<{
  value: VoiceReviewStatus | "ALL";
  label: string;
}> = [
  { value: "ALL", label: "Tất cả" },
  { value: "PENDING", label: "Chờ chấm" },
  { value: "PASS", label: "Đạt" },
  { value: "NEEDS_PRACTICE", label: "Cần luyện lại" },
];

export function VoiceSubmissionsView() {
  const [status, setStatus] = useState<VoiceReviewStatus | "ALL">("ALL");
  const [page, setPage] = useState(1);
  const [reloadTick, setReloadTick] = useState(0);
  const [data, setData] = useState<PageResponse<VoiceSubmissionDto> | null>(
    null
  );
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const reload = useCallback(() => {
    setLoading(true);
    setError(null);
    setReloadTick((t) => t + 1);
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    void fetchMyVoiceSubmissions(
      { status, page: page - 1, size: 10 },
      controller.signal
    ).then((res) => {
      if (controller.signal.aborted) return;
      setLoading(false);
      if (!res.ok) {
        setError(res.error.message);
        return;
      }
      setData(res.data);
    });
    return () => controller.abort();
  }, [page, reloadTick, status]);

  return (
    <section className="space-y-4">
      <div
        role="tablist"
        aria-label="Lọc trạng thái bài thu"
        className="flex flex-wrap gap-2"
      >
        {FILTER_OPTIONS.map((opt) => (
          <Button
            key={opt.value}
            type="button"
            role="tab"
            aria-selected={status === opt.value}
            variant={status === opt.value ? "primary" : "secondary"}
            size="sm"
            onClick={() => {
              setStatus(opt.value);
              setPage(1);
            }}
          >
            {opt.label}
          </Button>
        ))}
      </div>

      {loading ? (
        <div className="space-y-3">
          <Skeleton className="h-24 w-full rounded-2xl" />
          <Skeleton className="h-24 w-full rounded-2xl" />
        </div>
      ) : error ? (
        <ErrorState message={error} onRetry={reload} />
      ) : !data || data.items.length === 0 ? (
        <EmptyState title="Chưa có bài thu nào">
          Mở chi tiết từ vựng hoặc flashcard để thu âm phát âm và gửi giáo viên
          chấm.
        </EmptyState>
      ) : (
        <div className="space-y-3">
          {data.items.map((item) => {
            const tone =
              item.status === "PASS"
                ? "success"
                : item.status === "NEEDS_PRACTICE"
                  ? "warning"
                  : "neutral";
            return (
              <Card key={item.id} className="space-y-2.5 p-4">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <h3 className="text-ink text-lg font-bold" lang="en">
                      {item.lemma ?? "Từ vựng"}
                    </h3>
                    {item.ipa && (
                      <p className="text-ink-soft text-sm">{item.ipa}</p>
                    )}
                    <p className="text-ink-soft text-xs">
                      {formatDateTime(item.createdAt)} ·{" "}
                      {formatDuration(item.durationMs)}
                    </p>
                  </div>
                  <Badge variant={tone}>
                    {VOICE_STATUS_LABELS[item.status]}
                  </Badge>
                </div>

                <AuthenticatedAudioPlayer
                  audioPath={item.voiceAudioUrl}
                  label="Nghe bản thu"
                />

                {item.feedbackNote && (
                  <p className="text-ink rounded-xl bg-amber-50/80 px-3 py-2 text-sm">
                    <strong>Nhận xét:</strong> {item.feedbackNote}
                  </p>
                )}
              </Card>
            );
          })}

          {data.totalPages > 1 && (
            <Pagination
              page={page}
              totalPages={data.totalPages}
              onChange={setPage}
            />
          )}
        </div>
      )}
    </section>
  );
}
