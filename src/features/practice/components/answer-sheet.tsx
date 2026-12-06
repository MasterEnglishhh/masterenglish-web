"use client";

import { useState } from "react";
import type { Question } from "../types/practice";

type SheetFilter = "ALL" | "UNANSWERED" | "FLAGGED";

export function AnswerSheet({
  questions,
  selected,
  flagged,
  activeQuestionIds,
  open,
  onClose,
  onJumpToQuestion,
}: {
  questions: Question[];
  selected: Record<string, string | null>;
  flagged: Set<string>;
  activeQuestionIds: Set<string>;
  open: boolean;
  onClose: () => void;
  onJumpToQuestion: (snapshotId: string) => void;
}) {
  const [filter, setFilter] = useState<SheetFilter>("ALL");

  const filtered = questions.filter((q) => {
    if (filter === "UNANSWERED") return !selected[q.snapshotId];
    if (filter === "FLAGGED") return flagged.has(q.snapshotId);
    return true;
  });

  const groupedByPart = new Map<string, Question[]>();
  for (const q of filtered) {
    const key = q.partNumber !== null ? `Part ${q.partNumber}` : "Câu hỏi";
    const list = groupedByPart.get(key) ?? [];
    list.push(q);
    groupedByPart.set(key, list);
  }

  return (
    <>
      {open && (
        <div
          className="exam-sheet-backdrop"
          aria-hidden="true"
          onClick={onClose}
        />
      )}
      <aside
        id="exam-answer-sheet"
        hidden={!open}
        className={`glass-card exam-sheet ${open ? "open" : ""}`}
        aria-label="Phiếu trả lời"
      >
        <div className="exam-sheet-head">
          <h2>Phiếu trả lời</h2>
          <button
            type="button"
            className="btn-ghost btn-sm exam-sheet-close"
            onClick={onClose}
            aria-label="Ẩn phiếu trả lời"
          >
            Ẩn
          </button>
        </div>

        <div
          className="exam-sheet-filters"
          role="group"
          aria-label="Lọc câu hỏi"
        >
          {(
            [
              ["ALL", "Tất cả"],
              ["UNANSWERED", "Chưa làm"],
              ["FLAGGED", `Gắn cờ · ${flagged.size}`],
            ] as const
          ).map(([key, label]) => (
            <button
              key={key}
              type="button"
              className={`exam-filter-pill ${filter === key ? "active" : ""}`}
              onClick={() => setFilter(key)}
            >
              {label}
            </button>
          ))}
        </div>

        <div className="exam-sheet-body">
          {filtered.length === 0 ? (
            <p className="exam-sheet-empty">Không có câu hỏi phù hợp.</p>
          ) : (
            Array.from(groupedByPart.entries()).map(([partLabel, items]) => (
              <div key={partLabel} className="exam-sheet-section">
                <h3>{partLabel}</h3>
                <div className="exam-sheet-grid">
                  {items.map((q) => {
                    const isAnswered = Boolean(selected[q.snapshotId]);
                    const isFlagged = flagged.has(q.snapshotId);
                    const isActive = activeQuestionIds.has(q.snapshotId);
                    return (
                      <button
                        key={q.snapshotId}
                        type="button"
                        className={`exam-sheet-cell ${isAnswered ? "answered" : ""} ${isActive ? "active" : ""} ${isFlagged ? "flagged" : ""}`}
                        aria-label={`Câu ${q.displayNumber}${isAnswered ? ", đã chọn" : ", chưa chọn"}${isFlagged ? ", đã gắn cờ" : ""}`}
                        aria-current={isActive ? "true" : undefined}
                        onClick={() => {
                          onJumpToQuestion(q.snapshotId);
                        }}
                      >
                        {q.displayNumber}
                      </button>
                    );
                  })}
                </div>
              </div>
            ))
          )}
        </div>

        <div className="exam-sheet-legend">
          <span>
            <i className="legend-dot answered" /> Đã làm
          </span>
          <span>
            <i className="legend-dot flagged" /> Gắn cờ
          </span>
          <span>
            <i className="legend-dot active" /> Đang xem
          </span>
        </div>
      </aside>
    </>
  );
}
