"use client";

import { memo, useEffect, useRef, useState, useSyncExternalStore } from "react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/cn";
import type { Question } from "../../shared/model/practice.model";

type SheetFilter = "ALL" | "UNANSWERED" | "FLAGGED";

export const AnswerSheet = memo(function AnswerSheet({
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
  const isMobileViewport = useSyncExternalStore(
    (onStoreChange) => {
      const mq = window.matchMedia("(max-width: 1023px)");
      mq.addEventListener("change", onStoreChange);
      return () => mq.removeEventListener("change", onStoreChange);
    },
    () => window.innerWidth < 1024,
    () => false
  );
  const mobileDrawer = open && isMobileViewport;
  const sheetRef = useRef<HTMLElement>(null);
  const closeBtnRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!mobileDrawer || typeof window === "undefined") return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    requestAnimationFrame(() => closeBtnRef.current?.focus());
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        onClose();
        return;
      }
      if (e.key === "Tab" && sheetRef.current) {
        const focusables = Array.from(
          sheetRef.current.querySelectorAll<HTMLElement>(
            'button:not([disabled]), [href], [tabindex]:not([tabindex="-1"])'
          )
        );
        if (focusables.length === 0) return;
        const first = focusables[0];
        const last = focusables[focusables.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      document.body.style.overflow = prevOverflow;
    };
  }, [mobileDrawer, onClose]);

  useEffect(() => {
    if (!open || !sheetRef.current) return;
    const activeCell = sheetRef.current.querySelector<HTMLElement>(
      '[data-active="true"]'
    );
    activeCell?.scrollIntoView?.({ block: "nearest" });
  }, [open, activeQuestionIds]);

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
          className="fixed inset-0 z-30 bg-slate-900/35 lg:hidden"
          aria-hidden="true"
          onClick={onClose}
        />
      )}
      <aside
        ref={sheetRef}
        id="exam-answer-sheet"
        hidden={!open}
        role={mobileDrawer ? "dialog" : undefined}
        aria-modal={mobileDrawer ? true : undefined}
        aria-label="Phiếu trả lời"
        className={cn(
          "glass-card rounded-card-lg fixed inset-y-0 right-0 z-35 w-[min(320px,90vw)] flex-col gap-3.5 bg-[var(--glass-bg-solid)] p-[18px] transition-transform motion-reduce:transition-none lg:sticky lg:top-[196px] lg:z-[5] lg:max-h-[calc(100dvh-216px)] lg:w-auto lg:translate-x-0",
          open ? "flex translate-x-0" : "hidden translate-x-full"
        )}
      >
        <div className="flex items-center justify-between">
          <h2 className="m-0 text-[1.05rem] font-extrabold">Phiếu trả lời</h2>
          <Button
            ref={closeBtnRef}
            type="button"
            variant="ghost"
            size="sm"
            onClick={onClose}
            aria-label="Ẩn phiếu trả lời"
          >
            Ẩn
          </Button>
        </div>

        <div
          className="flex flex-wrap gap-1.5"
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
              aria-pressed={filter === key}
              onClick={() => setFilter(key)}
              className={cn(
                "rounded-pill border-border-subtle text-ink min-h-8 cursor-pointer border bg-transparent px-2.5 py-1.5 text-[0.82rem] font-semibold [@media(pointer:coarse)]:min-h-11",
                filter === key && "border-indigo bg-indigo text-white"
              )}
            >
              {label}
            </button>
          ))}
        </div>

        <div className="grid flex-1 content-start gap-3.5 overflow-y-auto">
          {filtered.length === 0 ? (
            <p className="text-text-muted text-sm">Không có câu hỏi phù hợp.</p>
          ) : (
            Array.from(groupedByPart.entries()).map(([partLabel, items]) => (
              <div key={partLabel}>
                <h3 className="text-text-muted m-0 mb-2 text-[0.85rem]">
                  {partLabel}
                </h3>
                <div className="grid grid-cols-5 gap-1.5">
                  {items.map((q) => {
                    const isAnswered = Boolean(selected[q.snapshotId]);
                    const isFlagged = flagged.has(q.snapshotId);
                    const isActive = activeQuestionIds.has(q.snapshotId);
                    return (
                      <button
                        key={q.snapshotId}
                        type="button"
                        data-active={isActive ? "true" : undefined}
                        aria-label={`Câu ${q.displayNumber}${isAnswered ? ", đã chọn" : ", chưa chọn"}${isFlagged ? ", đã gắn cờ" : ""}`}
                        aria-current={isActive ? "true" : undefined}
                        onClick={() => onJumpToQuestion(q.snapshotId)}
                        className={cn(
                          "rounded-control border-border-subtle text-ink min-h-9 cursor-pointer border bg-transparent text-[0.85rem] font-semibold tabular-nums [@media(pointer:coarse)]:min-h-11",
                          isAnswered &&
                            !isActive &&
                            "border-indigo bg-lavender-wash",
                          isActive && "border-indigo bg-indigo text-white",
                          isFlagged && "shadow-[inset_0_0_0_2px_var(--warning)]"
                        )}
                      >
                        {q.displayNumber}
                        {isFlagged && (
                          <span
                            className={cn(
                              "ml-0.5 text-[0.65rem]",
                              isActive ? "text-lime" : "text-warning-ink"
                            )}
                            aria-hidden="true"
                          >
                            ★
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>
            ))
          )}
        </div>

        <div className="border-border-subtle text-text-muted flex gap-3 border-t pt-2.5 text-[0.8rem]">
          <span className="inline-flex items-center gap-1">
            <i className="border-indigo bg-lavender-wash inline-block size-2.5 rounded-full border" />{" "}
            Đã làm
          </span>
          <span className="inline-flex items-center gap-1">
            <i className="bg-warning inline-block size-2.5 rounded-full" /> Gắn
            cờ
          </span>
          <span className="inline-flex items-center gap-1">
            <i className="bg-indigo inline-block size-2.5 rounded-full" /> Đang
            xem
          </span>
        </div>
      </aside>
    </>
  );
});
