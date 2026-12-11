"use client";

import Link from "next/link";
import { ErrorState } from "@/components/shared/error-state";
import { Pagination } from "@/components/ui/pagination";
import type { AttemptHistory } from "@/features/practice";

export function formatDuration(seconds: number | null | undefined): string {
  if (typeof seconds !== "number" || !Number.isFinite(seconds) || seconds < 0) {
    return "—";
  }
  const rounded = Math.round(seconds);
  if (rounded < 60) return `${rounded} giây`;
  const mins = Math.floor(rounded / 60);
  const secs = rounded % 60;
  return secs > 0 ? `${mins} phút ${secs} giây` : `${mins} phút`;
}

export function formatAttemptModeAndParts(item: AttemptHistory): string {
  if (item.attemptMode === "EXAM") return "Full test";
  const parts = Array.isArray(item.partNumbers)
    ? [...item.partNumbers].sort((a, b) => a - b)
    : [];
  if (parts.length > 0) {
    return `Luyện tập · Part ${parts.join(", ")}`;
  }
  return "Luyện tập";
}

export function ToeicSetHistory({
  submittedAttempts,
  isLoading,
  hasData,
  error,
  onRetry,
  page = 1,
  totalPages = 1,
  hasNext = false,
  totalItems = submittedAttempts.length,
  onPageChange,
}: {
  submittedAttempts: AttemptHistory[];
  isLoading: boolean;
  hasData: boolean;
  error: string | null;
  onRetry: () => void;
  page?: number;
  totalPages?: number;
  hasNext?: boolean;
  totalItems?: number;
  onPageChange?: (page: number) => void;
}) {
  return (
    <section
      className="glass-card toeic-results-card"
      aria-labelledby="toeic-history-heading"
    >
      <h2 id="toeic-history-heading">Kết quả làm bài của bạn</h2>
      {error ? (
        <ErrorState variant="inline" message={error} onRetry={onRetry} />
      ) : isLoading && !hasData ? (
        <p role="status">Đang tải lịch sử làm bài...</p>
      ) : submittedAttempts.length === 0 ? (
        <p className="toeic-empty-note">
          Bạn chưa hoàn thành lượt nào cho bộ đề này.
        </p>
      ) : (
        <div className="toeic-table-wrap">
          <table className="toeic-results-table">
            <thead>
              <tr>
                <th>Ngày làm</th>
                <th>Chế độ &amp; Phần thi</th>
                <th>Kết quả</th>
                <th>Thời gian làm</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {submittedAttempts.map((item) => {
                const hasLR =
                  item.listeningCorrect !== null &&
                  item.listeningCorrect !== undefined &&
                  item.readingCorrect !== null &&
                  item.readingCorrect !== undefined;
                return (
                  <tr key={item.id}>
                    <td>
                      {new Date(
                        item.submittedAt ?? item.startedAt
                      ).toLocaleString("vi-VN")}
                    </td>
                    <td>{formatAttemptModeAndParts(item)}</td>
                    <td>
                      <strong>
                        {item.correctCount ?? 0}/{item.totalCount}
                      </strong>
                      {hasLR && (
                        <span className="toeic-score-sub">
                          L {item.listeningCorrect} · R {item.readingCorrect}
                        </span>
                      )}
                    </td>
                    <td>{formatDuration(item.durationSeconds)}</td>
                    <td>
                      <Link
                        className="btn-ghost btn-sm"
                        href={`/learn/results?attempt=${encodeURIComponent(item.id)}`}
                      >
                        Xem chi tiết
                      </Link>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          {onPageChange && (
            <Pagination
              page={page}
              totalPages={totalPages}
              hasNext={hasNext}
              busy={isLoading}
              onChange={onPageChange}
              label="Phân trang lịch sử làm bài"
              summary={`${totalItems} lượt đã nộp`}
            />
          )}
        </div>
      )}
    </section>
  );
}
