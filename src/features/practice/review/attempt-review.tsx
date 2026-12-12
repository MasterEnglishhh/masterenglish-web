"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { EmptyState } from "@/components/shared/empty-state";
import { AiExplain } from "./ai-explain";
import { Questions } from "../shared/questions";
import type { AttemptResult } from "../shared/practice";
import "../styles/practice.css";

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
          <div className="study-actions">
            <button
              type="button"
              className="btn-primary"
              onClick={() => setRevealed(true)}
            >
              Xem điểm &amp; đáp án chi tiết
            </button>
            <Link className="btn-ghost" href="/learn/results">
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

  return (
    <>
      <div className="practice-result-summary">
        <div className="glass-card stat-card">
          <div className="stat-label">Kết quả</div>
          <div className="stat-value">
            {attempt.result.correctCount}/{attempt.result.totalCount}
          </div>
          <p>{Math.round(attempt.result.accuracyPercent)}% chính xác</p>
        </div>
        <div className="glass-card stat-card">
          <div className="stat-label">Trạng thái</div>
          <div className="stat-value">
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
        </div>
        <div className="glass-card stat-card">
          <div className="stat-label">Nghe / Đọc</div>
          <div className="stat-value">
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
        </div>
      </div>

      <div className="study-actions">
        {attempt.category === "VOCABULARY" ? (
          <Link className="btn-primary" href="/learn/vocabulary">
            Quay lại từ vựng
          </Link>
        ) : attempt.category === "GRAMMAR" ? (
          <Link className="btn-primary" href="/learn/grammar">
            Quay lại ngữ pháp
          </Link>
        ) : (
          <Link className="btn-primary" href="/learn/toeic">
            Luyện đề khác
          </Link>
        )}
        <Link className="btn-ghost" href="/learn/results">
          Quay lại kết quả
        </Link>
      </div>

      <AiExplain attemptId={attempt.id} questions={attempt.questions} />

      <div className="glass-card review-filter-bar">
        <div
          className="review-filter-group"
          role="group"
          aria-label="Lọc câu trả lời"
        >
          <button
            type="button"
            className={`exam-filter-pill ${!wrongOnly ? "active" : ""}`}
            onClick={() => setWrongOnly(false)}
          >
            Tất cả · {attempt.questions.length}
          </button>
          <button
            type="button"
            className={`exam-filter-pill ${wrongOnly ? "active" : ""}`}
            onClick={() => setWrongOnly(true)}
          >
            Chỉ xem câu sai · {wrongCount}
          </button>
        </div>

        {availableParts.length > 1 && (
          <div
            className="review-filter-group"
            role="group"
            aria-label="Lọc theo Part"
          >
            <button
              type="button"
              className={`exam-filter-pill ${selectedPart === "ALL" ? "active" : ""}`}
              onClick={() => setSelectedPart("ALL")}
            >
              Tất cả Part
            </button>
            {availableParts.map((part) => (
              <button
                key={part}
                type="button"
                className={`exam-filter-pill ${selectedPart === part ? "active" : ""}`}
                onClick={() => setSelectedPart(part)}
              >
                Part {part}
              </button>
            ))}
          </div>
        )}
      </div>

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
