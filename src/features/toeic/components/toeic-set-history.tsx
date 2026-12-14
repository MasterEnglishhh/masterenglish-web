"use client";

import Link from "next/link";
import { ErrorState } from "@/components/shared/feedback/error-state";
import { buttonVariants } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Pagination } from "@/components/ui/data-display/pagination";
import type { AttemptHistory } from "@/features/practice";
import { formatAttemptModeAndParts, formatDuration } from "../toeic.model";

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
    <Card
      variant="glass"
      padding="none"
      className="grid gap-4 p-5 sm:p-7"
      aria-labelledby="toeic-history-heading"
    >
      <h2
        id="toeic-history-heading"
        className="text-ink m-0 text-xl font-black"
      >
        Kết quả làm bài của bạn
      </h2>
      {error ? (
        <ErrorState variant="inline" message={error} onRetry={onRetry} />
      ) : isLoading && !hasData ? (
        <p role="status">Đang tải lịch sử làm bài...</p>
      ) : submittedAttempts.length === 0 ? (
        <p className="text-text-muted m-0 text-sm">
          Bạn chưa hoàn thành lượt nào cho bộ đề này.
        </p>
      ) : (
        <div className="max-w-full overflow-x-auto">
          <table className="w-full border-collapse text-sm">
            <thead>
              <tr className="border-border-subtle text-text-muted border-b text-left text-xs font-extrabold tracking-wider uppercase">
                <th className="px-3.5 py-3 whitespace-nowrap">Ngày làm</th>
                <th className="px-3.5 py-3 whitespace-nowrap">
                  Chế độ &amp; Phần thi
                </th>
                <th className="px-3.5 py-3 whitespace-nowrap">Kết quả</th>
                <th className="px-3.5 py-3 whitespace-nowrap">Thời gian làm</th>
                <th className="px-3.5 py-3 whitespace-nowrap" />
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
                  <tr
                    key={item.id}
                    className="border-border-subtle text-ink border-b font-semibold tabular-nums"
                  >
                    <td className="px-3.5 py-3 align-middle">
                      {new Date(
                        item.submittedAt ?? item.startedAt
                      ).toLocaleString("vi-VN")}
                    </td>
                    <td className="px-3.5 py-3 align-middle">
                      {formatAttemptModeAndParts(item)}
                    </td>
                    <td className="px-3.5 py-3 align-middle">
                      <strong>
                        {item.correctCount ?? 0}/{item.totalCount}
                      </strong>
                      {hasLR && (
                        <span className="text-text-muted mt-0.5 block text-[12.5px]">
                          L {item.listeningCorrect} · R {item.readingCorrect}
                        </span>
                      )}
                    </td>
                    <td className="px-3.5 py-3 align-middle">
                      {formatDuration(item.durationSeconds)}
                    </td>
                    <td className="px-3.5 py-3 align-middle">
                      <Link
                        className={buttonVariants({
                          variant: "ghost",
                          size: "sm",
                        })}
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
    </Card>
  );
}
