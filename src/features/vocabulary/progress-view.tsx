"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useAuthSession } from "@/features/auth";
import {
  fetchLearningProgress,
  fetchReviewHistory,
} from "./shared/vocabulary.api";
import type {
  LearningProgressResponse,
  PageResponse,
  RatingType,
  ReviewHistoryItemDto,
} from "./shared/vocabulary.model";
import { EmptyState } from "@/components/shared/feedback/empty-state";
import { ErrorState } from "@/components/shared/feedback/error-state";
import { Pagination } from "@/components/ui/data-display/pagination";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";

const ratingLabels: Record<RatingType, string> = {
  AGAIN: "Quên",
  HARD: "Khó",
  GOOD: "Đã nhớ",
};

const dateTime = new Intl.DateTimeFormat("vi-VN", {
  dateStyle: "short",
  timeStyle: "short",
});

export function ProgressView() {
  const { user } = useAuthSession();
  const [attempt, setAttempt] = useState(0);
  return (
    <ProgressContent
      key={`${user?.id}:${attempt}`}
      reload={() => setAttempt((value) => value + 1)}
    />
  );
}

function ProgressContent({ reload }: { reload: () => void }) {
  const [progress, setProgress] = useState<LearningProgressResponse | null>(
    null
  );
  const [page, setPage] = useState(0);
  const [history, setHistory] =
    useState<PageResponse<ReviewHistoryItemDto> | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [historyError, setHistoryError] = useState<string | null>(null);
  const [historyAttempt, setHistoryAttempt] = useState(0);

  useEffect(() => {
    let active = true;
    void fetchLearningProgress().then((result) => {
      if (!active) return;
      if (result.ok) setProgress(result.data);
      else setError(result.error.message);
    });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    let active = true;
    void fetchReviewHistory({ page, size: 20 }).then((result) => {
      if (!active) return;
      if (result.ok) {
        setHistory(result.data);
        setHistoryError(null);
      } else {
        setHistoryError(result.error.message);
      }
    });
    return () => {
      active = false;
    };
  }, [page, historyAttempt]);

  if (error)
    return (
      <ErrorState message={error} onRetry={reload} idSuffix="-progress-error" />
    );
  if (!progress || (!history && !historyError))
    return <p role="status">Đang tải tiến độ học tập...</p>;

  const stats = [
    ["Nghĩa đã học", progress.studiedSenses],
    ["Đã thuộc", progress.masteredSenses],
    ["Đến hạn ôn", progress.dueNow],
    ["Đã lưu", progress.savedSenses],
    ["Lượt ôn 7 ngày qua", progress.reviewsLast7Days],
    ["Tổng lượt ôn", progress.totalReviews],
  ] as const;

  return (
    <>
      <dl className="progress-stats [margin:0_0_24px] grid [grid-template-columns:repeat(2,_minmax(0,_1fr))] gap-[12px] [&_dd]:[margin:6px_0_0] [&_dd]:[font-size:2rem] [&_dd]:[line-height:1.2] [&_dd]:font-black [&_dt]:text-[13px] [&_dt]:[line-height:1.4] [&_dt]:font-extrabold [&_dt]:[color:var(--text-muted)] [&>div]:[border-radius:var(--radius-lg)] [&>div]:[padding:18px_20px] [&>div]:[box-shadow:var(--glass-shadow)] [&>div]:[background:var(--glass-bg-solid)] [&>div]:[border:1px_solid_var(--glass-line)] [&>div:nth-child(3n)]:[background:linear-gradient(160deg,_rgba(255,_225,_203,_0.85),_var(--glass-bg-strong))] [&>div:nth-child(3n+1)]:[background:linear-gradient(160deg,_rgba(222,_219,_253,_0.9),_var(--glass-bg-strong))] [&>div:nth-child(3n+2)]:[background:linear-gradient(160deg,_rgba(199,_242,_220,_0.8),_var(--glass-bg-strong))] [@media(min-width:700px)]:[grid-template-columns:repeat(3,_minmax(0,_1fr))] [@media(min-width:700px)]:gap-[16px]">
        {stats.map(([label, value]) => (
          <div key={label}>
            <dt>{label}</dt>
            <dd>{value}</dd>
          </div>
        ))}
      </dl>
      {progress.dueNow > 0 && (
        <div className="progress-due [margin:0_0_24px] flex flex-wrap items-center justify-between gap-[12px] [border-radius:var(--radius-lg)] [padding:16px_20px] font-extrabold [background:rgba(217,_245,_134,_0.35)]">
          <span>Bạn có {progress.dueNow} thẻ đến hạn ôn.</span>
          <Link
            className={buttonVariants({ variant: "lime" })}
            href="/learn/review"
          >
            Ôn ngay
          </Link>
        </div>
      )}

      <h2 className="progress-heading [margin:36px_0_16px] [font-size:1.5rem] font-black">
        Lịch sử ôn tập
      </h2>
      {historyError ? (
        <ErrorState
          variant="inline"
          message={historyError}
          onRetry={() => setHistoryAttempt((n) => n + 1)}
          idSuffix="-progress-history-error"
        />
      ) : !history || history.items.length === 0 ? (
        <EmptyState
          title="Chưa có lượt ôn nào"
          mascot="sleepy"
          action={
            <Link
              className={buttonVariants({ variant: "primary" })}
              href="/learn/vocabulary"
            >
              Học từ mới
            </Link>
          }
        >
          Học một bộ thẻ để bắt đầu ghi lại tiến độ.
        </EmptyState>
      ) : (
        <>
          <ul className="progress-history [margin:0_0_20px] grid gap-[10px] p-0 [list-style:none] [&_li]:grid [&_li]:[grid-template-columns:1fr_auto] [&_li]:items-center [&_li]:[gap:4px_16px] [&_li]:[border-radius:var(--radius-md)] [&_li]:[padding:14px_18px] [&_li]:[background:rgba(255,_255,_255,_0.88)] [&_li]:[border:1px_solid_var(--glass-line)] [&_li_div]:flex [&_li_div]:flex-wrap [&_li_div]:items-baseline [&_li_div]:[gap:4px_10px] [&_li_div_span]:text-[14px] [&_li_div_span]:font-semibold [&_li_div_span]:[color:var(--text-muted)] [&_small]:[grid-column:1_/_-1] [&_small]:text-[14px] [&_small]:font-semibold [&_small]:[color:var(--text-muted)]">
            {history.items.map((item) => (
              <li key={item.reviewId}>
                <div>
                  <strong>{item.lemma ?? "Từ không còn khả dụng"}</strong>
                  {item.meaningVi && <span>{item.meaningVi}</span>}
                </div>
                <Badge
                  className={
                    item.rating === "AGAIN"
                      ? "bg-[var(--peach)]"
                      : item.rating === "HARD"
                        ? "bg-[var(--lavender)]"
                        : "bg-[var(--lime)]"
                  }
                >
                  {ratingLabels[item.rating]}
                </Badge>
                <small>
                  <time dateTime={item.reviewedAt}>
                    {dateTime.format(new Date(item.reviewedAt))}
                  </time>
                  {" · ôn lại "}
                  <time dateTime={item.nextDueAt}>
                    {dateTime.format(new Date(item.nextDueAt))}
                  </time>
                </small>
              </li>
            ))}
          </ul>
          <Pagination
            page={history.page + 1}
            totalPages={history.totalPages}
            hasNext={history.hasNext}
            onChange={(next) => setPage(next - 1)}
            label="Phân trang lịch sử ôn tập"
          />
        </>
      )}
    </>
  );
}
