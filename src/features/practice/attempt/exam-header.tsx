"use client";

import type { PartSummary } from "../shared/exam-units";

export function ExamHeader({
  category,
  attemptMode,
  answered,
  totalCount,
  saveStatus,
  saveState = "saved",
  onRetrySave,
  remaining,
  locked,
  submitting,
  canSubmit,
  activePart,
  parts,
  flaggedCount,
  sheetOpen,
  onSelectPart,
  onToggleSheet,
  onSubmitClick,
}: {
  category: string;
  attemptMode?: "PRACTICE" | "EXAM";
  answered: number;
  totalCount: number;
  saveStatus: string;
  saveState?: "saved" | "saving" | "failed";
  onRetrySave?: () => void;
  remaining: number | null;
  locked: boolean;
  submitting: boolean;
  canSubmit: boolean;
  activePart: number | null;
  parts: PartSummary[];
  flaggedCount: number;
  sheetOpen: boolean;
  onSelectPart: (firstUnitIndex: number) => void;
  onToggleSheet: () => void;
  onSubmitClick: () => void;
}) {
  const minutes = remaining !== null ? Math.floor(remaining / 60) : 0;
  const seconds = remaining !== null ? remaining % 60 : 0;
  const lowTime = remaining !== null && remaining <= 300;
  const milestoneAnnouncement =
    remaining !== null && remaining > 0
      ? remaining <= 60
        ? "Còn dưới 1 phút làm bài."
        : remaining <= 300
          ? "Còn 5 phút làm bài."
          : ""
      : "";

  return (
    <header className="glass-card exam-header">
      <div className="exam-header-top">
        <div className="exam-header-title">
          <strong>
            {category === "TOEIC"
              ? attemptMode === "EXAM"
                ? "Thi thử TOEIC"
                : "Phòng thi TOEIC"
              : "Luyện ngữ pháp"}
          </strong>
          {category === "TOEIC" && attemptMode === "EXAM" && (
            <span className="exam-mode-pill">Full Test</span>
          )}
          {activePart !== null && (
            <span className="exam-part-badge">Part {activePart}</span>
          )}
          <span className="exam-progress-pill" aria-label="Tiến độ trả lời">
            {answered} / {totalCount} câu
          </span>
        </div>

        <div className="exam-header-meta">
          <span className="exam-save-status" aria-live="polite" role="status">
            <span className={`exam-save-dot ${saveState}`} aria-hidden="true" />
            {saveStatus}
          </span>
          {saveState === "failed" && onRetrySave && (
            <button type="button" className="btn-ghost btn-sm" onClick={onRetrySave}>
              Đồng bộ
            </button>
          )}
          {remaining !== null && (
            <>
              <span
                role="timer"
                aria-label="Thời gian còn lại"
                className={`exam-timer ${lowTime ? "low" : ""}`}
              >
                {String(minutes).padStart(2, "0")}:
                {String(seconds).padStart(2, "0")}
              </span>
              <p role="status" aria-live="polite" className="sr-only">
                {milestoneAnnouncement}
              </p>
            </>
          )}
          <button
            type="button"
            className="btn-ghost btn-sm exam-sheet-toggle"
            id="exam-sheet-toggle"
            aria-expanded={sheetOpen}
            aria-controls="exam-answer-sheet"
            onClick={onToggleSheet}
          >
            {sheetOpen ? "Ẩn phiếu trả lời" : "Hiện phiếu trả lời"}
            {flaggedCount > 0 ? ` · ${flaggedCount} cờ` : ""}
          </button>
          <button
            type="button"
            className="btn-primary btn-sm"
            disabled={locked || !canSubmit}
            onClick={onSubmitClick}
          >
            {submitting ? "Đang nộp..." : "Nộp bài"}
          </button>
        </div>
      </div>

      {parts.length > 1 && (
        <nav className="exam-part-switcher" aria-label="Chuyển phần thi">
          {parts.map((part) => {
            const isActive = activePart === part.partNumber;
            const isDone = part.answered === part.total && part.total > 0;
            return (
              <button
                key={part.partNumber}
                type="button"
                className={`exam-part-tab ${isActive ? "active" : ""} ${isDone ? "done" : ""}`}
                aria-current={isActive ? "step" : undefined}
                onClick={() => onSelectPart(part.firstUnitIndex)}
              >
                <span>{part.label}</span>
                <small>
                  {part.answered}/{part.total}
                </small>
              </button>
            );
          })}
        </nav>
      )}
    </header>
  );
}
