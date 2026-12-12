"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { AuthenticatedAudioPlayer } from "@/components/authenticated-audio-player";
import { EmptyState } from "@/components/empty-state";
import { ErrorState } from "@/components/error-state";
import { Pagination } from "@/components/pagination";
import type { PageResponse } from "@/lib/http";
import { fetchMyVoiceSubmissions } from "../lib/voice-submission-client";
import type {
  VoiceReviewStatus,
  VoiceSubmissionDto,
} from "../types/voice-submission";
import { PronunciationPlayer } from "./pronunciation-player";
import styles from "./vocabulary.module.css";

const FILTERS: { value: VoiceReviewStatus | "ALL"; label: string }[] = [
  { value: "ALL", label: "Tất cả" },
  { value: "PENDING", label: "Chờ chấm" },
  { value: "PASS", label: "Đạt" },
  { value: "NEEDS_PRACTICE", label: "Cần luyện lại" },
];

const STATUS_LABELS: Record<VoiceReviewStatus, string> = {
  PENDING: "Chờ chấm",
  PASS: "Đạt",
  NEEDS_PRACTICE: "Cần luyện lại",
};

function formatDateTime(iso: string): string {
  try {
    return new Date(iso).toLocaleString("vi-VN", {
      dateStyle: "short",
      timeStyle: "short",
    });
  } catch {
    return iso;
  }
}

export function VoiceSubmissionsView() {
  const router = useRouter();
  const [status, setStatus] = useState<VoiceReviewStatus | "ALL">("ALL");
  const [page, setPage] = useState(0);
  const [data, setData] = useState<PageResponse<VoiceSubmissionDto> | null>(
    null
  );
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [reloadTick, setReloadTick] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    void fetchMyVoiceSubmissions({ status, page, size: 10 }, controller.signal).then(
      (res) => {
        if (controller.signal.aborted) return;
        setLoading(false);
        if (!res.success) {
          setError(res.error.message);
          return;
        }
        setError(null);
        setData(res.data);
      }
    );
    return () => controller.abort();
  }, [status, page, reloadTick]);

  return (
    <section className={styles.voiceListSection} aria-label="Bài thu của tôi">
      <div className={styles.voiceFilterBar}>
        {FILTERS.map((item) => (
          <button
            key={item.value}
            type="button"
            className={
              status === item.value ? "btn-primary btn-sm" : styles.secondary
            }
            onClick={() => {
              setLoading(true);
              setError(null);
              setStatus(item.value);
              setPage(0);
              setReloadTick((v) => v + 1);
            }}
          >
            {item.label}
          </button>
        ))}
      </div>

      {loading && (
        <p role="status" className={styles.notice}>
          Đang tải danh sách bài thu...
        </p>
      )}

      {error && (
        <ErrorState
          message={error}
          onRetry={() => {
            setLoading(true);
            setError(null);
            setReloadTick((v) => v + 1);
          }}
          idSuffix="-my-voices-error"
        />
      )}

      {!loading && !error && data && data.items.length === 0 && (
        <EmptyState title="Chưa có bài thu nào" idSuffix="-my-voices-empty">
          Mở một bộ từ hoặc tra từ vựng để thu âm phát âm và gửi giáo viên chấm.
        </EmptyState>
      )}

      {!loading && !error && data && data.items.length > 0 && (
        <>
          <ul className={styles.voiceList}>
            {data.items.map((item) => (
              <li key={item.id} className={`glass-card ${styles.voiceCard}`}>
                <div className={styles.voiceCardTop}>
                  <div>
                    <strong lang="en" className={styles.voiceWord}>
                      {item.lemma || "Từ vựng"}
                    </strong>
                    {item.ipa && (
                      <span className={styles.ipa}> {item.ipa}</span>
                    )}
                    <div className={styles.voiceMeta}>
                      <span>{(item.durationMs / 1000).toFixed(1)}s</span>
                      <span>·</span>
                      <span>Nộp lúc {formatDateTime(item.createdAt)}</span>
                    </div>
                  </div>
                  <span
                    className={styles.voiceStatusBadge}
                    data-status={item.status}
                  >
                    {STATUS_LABELS[item.status]}
                  </span>
                </div>

                {item.feedbackNote && (
                  <p className={styles.voiceFeedback}>
                    <strong>Nhận xét giáo viên:</strong> {item.feedbackNote}
                  </p>
                )}

                <div className={styles.voiceCardActions}>
                  <AuthenticatedAudioPlayer
                    audioPath={item.voiceAudioUrl}
                    label="Nghe bài thu của tôi"
                  />
                  {item.standardAudioUrl && (
                    <PronunciationPlayer
                      audioUrl={item.standardAudioUrl}
                      lemma={item.lemma || "từ vựng"}
                      compact
                    />
                  )}
                  <button
                    type="button"
                    className={styles.secondary}
                    onClick={() =>
                      router.push(
                        `/learn/vocabulary?view=words&word=${encodeURIComponent(
                          item.wordId
                        )}`
                      )
                    }
                  >
                    Mở từ &amp; thu lại
                  </button>
                </div>
              </li>
            ))}
          </ul>
          <Pagination
            page={data.page}
            totalPages={data.totalPages}
            onChange={(nextPage) => {
              setLoading(true);
              setError(null);
              setPage(nextPage);
            }}
          />
        </>
      )}
    </section>
  );
}
