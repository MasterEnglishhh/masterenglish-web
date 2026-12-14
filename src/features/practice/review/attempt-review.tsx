"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { EmptyState } from "@/components/shared/feedback/empty-state";
import { buttonVariants } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { cn } from "@/lib/cn";
import type { AttemptResult } from "../shared/model/practice.model";
import { Questions } from "../shared/questions/question-list";
import { AiExplain } from "./ai-explain";

export function AttemptReview({ attempt }: { attempt: AttemptResult }) {
  const [revealed, setRevealed] = useState(false);
  const [wrongOnly, setWrongOnly] = useState(false);

  const availableParts = useMemo(() => {
    const set = new Set<number>();
    for (const q of attempt.questions) {
      if (q.partNumber !== null) set.add(q.partNumber);
    }
    return Array.from(set).sort((a, b) => a - b);
  }, [attempt.questions]);

  const [selectedPart, setSelectedPart] = useState<number | "ALL">(() =>
    availableParts.length > 1 ? availableParts[0] : "ALL"
  );

  const wrongCount = useMemo(
    () => attempt.questions.filter((q) => !q.answer.isCorrect).length,
    [attempt.questions]
  );

  const filteredQuestions = useMemo(
    () =>
      attempt.questions.filter((q) => {
        if (wrongOnly && q.answer.isCorrect) return false;
        if (selectedPart !== "ALL" && q.partNumber !== selectedPart)
          return false;
        return true;
      }),
    [attempt.questions, wrongOnly, selectedPart]
  );

  if (!revealed) {
    return (
      <EmptyState
        title="Bạn đã hoàn thành bài thi"
        action={
          <div className="my-5 flex flex-wrap gap-3">
            <button
              type="button"
              className={buttonVariants({ variant: "primary" })}
              onClick={() => setRevealed(true)}
            >
              Xem điểm &amp; đáp án chi tiết
            </button>
            <Link
              className={buttonVariants({ variant: "ghost" })}
              href="/learn/results"
            >
              Quay lại kết quả
            </Link>
          </div>
        }
      >
        Bài làm đã được ghi nhận với {attempt.result.totalCount} câu hỏi. Bấm
        nút bên dưới để xem điểm số, lời giải và đáp án chi tiết.
      </EmptyState>
    );
  }

  const returnHref =
    attempt.category === "VOCABULARY"
      ? "/learn/vocabulary"
      : attempt.category === "GRAMMAR"
        ? "/learn/grammar"
        : "/learn/toeic";
  const returnLabel =
    attempt.category === "VOCABULARY"
      ? "Quay lại từ vựng"
      : attempt.category === "GRAMMAR"
        ? "Quay lại ngữ pháp"
        : "Luyện đề khác";

  return (
    <>
      <div className="my-6 grid grid-cols-1 gap-3 md:grid-cols-3 md:gap-5">
        <Card variant="glass" padding="none" className="px-6 py-5">
          <div className="text-text-muted text-[13px] font-extrabold">
            Kết quả
          </div>
          <div className="text-[1.75rem] font-black tabular-nums">
            {attempt.result.correctCount}/{attempt.result.totalCount}
          </div>
          <p>{Math.round(attempt.result.accuracyPercent)}% chính xác</p>
        </Card>
        <Card variant="glass" padding="none" className="px-6 py-5">
          <div className="text-text-muted text-[13px] font-extrabold">
            Trạng thái
          </div>
          <div className="text-[1.75rem] font-black tabular-nums">
            {attempt.result.submitReason === "TIME_LIMIT"
              ? "Hết giờ"
              : "Đã nộp"}
          </div>
          <p>
            {attempt.category === "TOEIC"
              ? attempt.attemptMode === "EXAM"
                ? "Thi thử TOEIC · Full Test"
                : "Luyện TOEIC"
              : attempt.category === "VOCABULARY"
                ? "Luyện từ vựng"
                : "Luyện ngữ pháp"}
          </p>
        </Card>
        <Card variant="glass" padding="none" className="px-6 py-5">
          <div className="text-text-muted text-[13px] font-extrabold">
            Nghe / Đọc
          </div>
          <div className="text-[1.75rem] font-black tabular-nums">
            {attempt.result.listeningCorrect !== null &&
            attempt.result.readingCorrect !== null
              ? `${attempt.result.listeningCorrect} / ${attempt.result.readingCorrect}`
              : "—"}
          </div>
          <p>
            {attempt.result.listeningCorrect !== null &&
            attempt.result.readingCorrect !== null
              ? "Số câu đúng Nghe · Đọc"
              : "Thống kê chi tiết theo câu"}
          </p>
        </Card>
      </div>

      <div className="my-5 flex flex-wrap gap-3">
        <Link
          className={buttonVariants({ variant: "primary" })}
          href={returnHref}
        >
          {returnLabel}
        </Link>
        <Link
          className={buttonVariants({ variant: "ghost" })}
          href="/learn/results"
        >
          Quay lại kết quả
        </Link>
      </div>

      <AiExplain attemptId={attempt.id} questions={attempt.questions} />

      <Card
        variant="glass"
        padding="none"
        className="mt-4 mb-5 flex flex-wrap items-center justify-between gap-3 px-[18px] py-3.5"
      >
        <div
          className="flex flex-wrap gap-1.5"
          role="group"
          aria-label="Lọc câu trả lời"
        >
          <button
            type="button"
            aria-pressed={!wrongOnly}
            onClick={() => setWrongOnly(false)}
            className={cn(
              "rounded-pill border-border-subtle text-ink min-h-8 cursor-pointer border bg-transparent px-2.5 py-1.5 text-[0.82rem] font-semibold [@media(pointer:coarse)]:min-h-11",
              !wrongOnly && "border-indigo bg-indigo text-white"
            )}
          >
            Tất cả · {attempt.questions.length}
          </button>
          <button
            type="button"
            aria-pressed={wrongOnly}
            onClick={() => setWrongOnly(true)}
            className={cn(
              "rounded-pill border-border-subtle text-ink min-h-8 cursor-pointer border bg-transparent px-2.5 py-1.5 text-[0.82rem] font-semibold [@media(pointer:coarse)]:min-h-11",
              wrongOnly && "border-indigo bg-indigo text-white"
            )}
          >
            Chỉ xem câu sai · {wrongCount}
          </button>
        </div>

        {availableParts.length > 1 && (
          <div
            className="flex flex-wrap gap-1.5"
            role="group"
            aria-label="Lọc theo Part"
          >
            <button
              type="button"
              aria-pressed={selectedPart === "ALL"}
              onClick={() => setSelectedPart("ALL")}
              className={cn(
                "rounded-pill border-border-subtle text-ink min-h-8 cursor-pointer border bg-transparent px-2.5 py-1.5 text-[0.82rem] font-semibold [@media(pointer:coarse)]:min-h-11",
                selectedPart === "ALL" && "border-indigo bg-indigo text-white"
              )}
            >
              Tất cả Part
            </button>
            {availableParts.map((part) => (
              <button
                key={part}
                type="button"
                aria-pressed={selectedPart === part}
                onClick={() => setSelectedPart(part)}
                className={cn(
                  "rounded-pill border-border-subtle text-ink min-h-8 cursor-pointer border bg-transparent px-2.5 py-1.5 text-[0.82rem] font-semibold [@media(pointer:coarse)]:min-h-11",
                  selectedPart === part && "border-indigo bg-indigo text-white"
                )}
              >
                Part {part}
              </button>
            ))}
          </div>
        )}
      </Card>

      {filteredQuestions.length === 0 ? (
        <EmptyState title="Không có câu hỏi nào trong bộ lọc này">
          Bạn đã trả lời đúng tất cả các câu hỏi trong phần này.
        </EmptyState>
      ) : (
        <Questions
          groups={attempt.groups}
          questions={filteredQuestions}
          review
        />
      )}
    </>
  );
}
