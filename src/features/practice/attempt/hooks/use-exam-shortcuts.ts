"use client";

import { useEffect } from "react";
import type { ExamUnit } from "../../shared/model/exam-units";

const OPTION_KEYS: Record<string, number> = {
  a: 0,
  b: 1,
  c: 2,
  d: 3,
  "1": 0,
  "2": 1,
  "3": 2,
  "4": 3,
};

export function useExamShortcuts({
  enabled,
  unitIndex,
  currentUnit,
  focusedQuestionId,
  onGoToUnit,
  onToggleFlag,
  onSelect,
}: {
  enabled: boolean;
  unitIndex: number;
  currentUnit?: ExamUnit;
  focusedQuestionId: string | null;
  onGoToUnit: (nextIndex: number) => void;
  onToggleFlag: (snapshotId: string) => void;
  onSelect: (snapshotId: string, optionId: string) => void;
}) {
  useEffect(() => {
    if (!enabled) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey || e.repeat || e.isComposing)
        return;
      if (
        typeof document !== "undefined" &&
        document.querySelector('dialog[open], [aria-modal="true"]')
      ) {
        return;
      }
      const target = e.target as HTMLElement | null;
      const tag = target?.tagName;
      if (
        (tag === "INPUT" &&
          !["radio", "checkbox"].includes((target as HTMLInputElement).type)) ||
        tag === "TEXTAREA" ||
        tag === "SELECT" ||
        tag === "AUDIO" ||
        tag === "VIDEO" ||
        target?.isContentEditable
      ) {
        return;
      }
      if (e.key === "ArrowRight") {
        e.preventDefault();
        onGoToUnit(unitIndex + 1);
        return;
      }
      if (e.key === "ArrowLeft") {
        e.preventDefault();
        onGoToUnit(unitIndex - 1);
        return;
      }
      const targetQuestion =
        currentUnit?.questions.find(
          (q) => q.snapshotId === focusedQuestionId
        ) ?? currentUnit?.questions[0];
      if (!targetQuestion) return;
      if (e.key.toLowerCase() === "f") {
        e.preventDefault();
        onToggleFlag(targetQuestion.snapshotId);
        return;
      }
      const optIdx = OPTION_KEYS[e.key.toLowerCase()];
      if (optIdx !== undefined && targetQuestion.options[optIdx]) {
        e.preventDefault();
        onSelect(
          targetQuestion.snapshotId,
          targetQuestion.options[optIdx].optionId
        );
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [
    enabled,
    unitIndex,
    currentUnit,
    focusedQuestionId,
    onGoToUnit,
    onToggleFlag,
    onSelect,
  ]);
}
