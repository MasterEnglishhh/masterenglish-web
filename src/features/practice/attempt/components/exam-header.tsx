"use client";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/cn";
import type { PartSummary } from "../../shared/model/exam-units";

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
    <header className="glass-card rounded-card-lg sticky top-[60px] z-10 mb-5 grid gap-2 bg-[var(--glass-bg-solid)] px-3 py-2.5 md:top-[72px] md:gap-3 md:px-5 md:py-3.5 lg:px-[18px] lg:py-3">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2.5">
          <strong>
            {category === "TOEIC"
              ? attemptMode === "EXAM"
                ? "Thi thử TOEIC"
                : "Phòng thi TOEIC"
              : "Luyện ngữ pháp"}
          </strong>
          {category === "TOEIC" && attemptMode === "EXAM" && (
            <Badge variant="lime">Full Test</Badge>
          )}
          {activePart !== null && (
            <Badge variant="indigo">Part {activePart}</Badge>
          )}
          <span
            className="rounded-pill bg-lavender-wash px-2.5 py-1 text-[0.9rem] font-semibold tabular-nums"
            aria-label="Tiến độ trả lời"
          >
            {answered} / {totalCount} câu
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <span
            className="text-text-muted inline-flex items-center gap-1.5 text-[0.85rem]"
            aria-live="polite"
            role="status"
          >
            <span
              className={cn(
                "size-2 flex-none rounded-full",
                saveState === "saving"
                  ? "bg-warning"
                  : saveState === "failed"
                    ? "bg-danger"
                    : "bg-success"
              )}
              aria-hidden="true"
            />
            {saveStatus}
          </span>
          {saveState === "failed" && onRetrySave && (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={onRetrySave}
            >
              Đồng bộ
            </Button>
          )}
          {remaining !== null && (
            <>
              <span
                role="timer"
                aria-label="Thời gian còn lại"
                className={cn(
                  "rounded-control bg-lavender-wash px-3 py-1 font-mono text-base font-bold tabular-nums",
                  lowTime && "border-danger text-danger border"
                )}
              >
                {String(minutes).padStart(2, "0")}:
                {String(seconds).padStart(2, "0")}
              </span>
              <p role="status" aria-live="polite" className="sr-only">
                {milestoneAnnouncement}
              </p>
            </>
          )}
          <Button
            type="button"
            variant="ghost"
            size="sm"
            id="exam-sheet-toggle"
            aria-expanded={sheetOpen}
            aria-controls="exam-answer-sheet"
            onClick={onToggleSheet}
          >
            {sheetOpen ? "Ẩn phiếu trả lời" : "Hiện phiếu trả lời"}
            {flaggedCount > 0 ? ` · ${flaggedCount} cờ` : ""}
          </Button>
          <Button
            type="button"
            variant="primary"
            size="sm"
            disabled={locked || !canSubmit}
            onClick={onSubmitClick}
          >
            {submitting ? "Đang nộp..." : "Nộp bài"}
          </Button>
        </div>
      </div>

      {parts.length > 1 && (
        <nav
          className="flex min-w-0 flex-wrap gap-2 pb-0.5"
          aria-label="Chuyển phần thi"
        >
          {parts.map((part) => {
            const isActive = activePart === part.partNumber;
            const isDone = part.answered === part.total && part.total > 0;
            return (
              <button
                key={part.partNumber}
                type="button"
                aria-current={isActive ? "step" : undefined}
                onClick={() => onSelectPart(part.firstUnitIndex)}
                className={cn(
                  "rounded-control border-border-subtle text-ink inline-flex min-h-11 shrink-0 cursor-pointer items-center gap-1.5 border bg-transparent px-3 py-1.5 text-[0.88rem] font-semibold whitespace-nowrap tabular-nums transition-colors",
                  isDone && !isActive && "bg-lavender-wash",
                  isActive && "border-indigo bg-indigo text-white"
                )}
              >
                <span>{part.label}</span>
                <small className={isActive ? "opacity-90" : "opacity-75"}>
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
