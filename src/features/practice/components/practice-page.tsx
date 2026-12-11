"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useState, useSyncExternalStore } from "react";
import { useSearchParams } from "next/navigation";
import { useApiResource } from "@/hooks/use-api-resource";
import { isUuid } from "@/lib/http/api-validation";
import { ErrorState } from "@/components/shared/error-state";
import { EmptyState } from "@/components/shared/empty-state";
import { Dialog } from "@/components/ui/dialog";
import { SubmitAttemptDialog } from "./attempt-submit-dialog";
import { fetchAttempt } from "../lib/practice-client";
import {
  buildExamUnits,
  buildPartSummaries,
  findUnitIndexForQuestion,
} from "../lib/exam-units";
import { useAttemptSession } from "../hooks/use-attempt-session";
import { usePracticeNavigation } from "../hooks/use-practice-navigation";
import { useExamShortcuts } from "../hooks/use-exam-shortcuts";
import { ExamHeader } from "./exam-header";
import { AnswerSheet } from "./answer-sheet";
import { ExamUnitView } from "./questions";
import type { ActiveAttempt } from "../types/practice";
import "../styles/practice.css";

function AttemptSession({ attempt }: { attempt: ActiveAttempt }) {
  const session = useAttemptSession(attempt);
  const navigation = usePracticeNavigation(
    !session.saves.settled || session.submitting
  );
  const [confirm, setConfirm] = useState(false);
  const [sheetOverride, setSheetOverride] = useState<boolean | null>(null);
  const isDesktop = useSyncExternalStore(
    (onStoreChange) => {
      const mq = window.matchMedia("(min-width: 1024px)");
      mq.addEventListener("change", onStoreChange);
      return () => mq.removeEventListener("change", onStoreChange);
    },
    () => window.innerWidth >= 1024,
    () => false
  );
  const sheetOpen = sheetOverride ?? isDesktop;
  const setSheetOpen = useCallback(
    (next: boolean | ((prev: boolean) => boolean)) => {
      setSheetOverride((prev) =>
        typeof next === "function" ? next(prev ?? isDesktop) : next
      );
    },
    [isDesktop]
  );
  const [unitIndex, setUnitIndex] = useState(0);
  const [focusedQuestionId, setFocusedQuestionId] = useState<string | null>(
    attempt.questions[0]?.snapshotId ?? null
  );
  const flagStorageKey = `exam-flags:${attempt.id}`;
  const [flagged, setFlagged] = useState<Set<string>>(() => new Set());

  useEffect(() => {
    try {
      const raw = window.sessionStorage.getItem(flagStorageKey);
      const parsed = raw ? JSON.parse(raw) : [];
      // eslint-disable-next-line react-hooks/set-state-in-effect -- khôi phục danh sách gắn cờ từ sessionStorage sau hydrate
      setFlagged(
        Array.isArray(parsed)
          ? new Set(parsed.filter((v): v is string => typeof v === "string"))
          : new Set()
      );
    } catch {
      setFlagged(new Set());
    }
  }, [flagStorageKey]);

  const units = useMemo(
    () => buildExamUnits(attempt.groups, attempt.questions),
    [attempt.groups, attempt.questions]
  );
  const parts = useMemo(
    () => buildPartSummaries(units, session.saves.selected),
    [units, session.saves.selected]
  );

  const safeUnitIndex = Math.min(unitIndex, Math.max(0, units.length - 1));
  const currentUnit = units[safeUnitIndex];
  const activeQuestionIds = useMemo(
    () => new Set(currentUnit?.questions.map((q) => q.snapshotId) ?? []),
    [currentUnit]
  );

  const answered = Object.values(session.saves.selected).filter(
    (v) => v !== null
  ).length;
  const locked =
    session.submitting ||
    session.submitUncertain ||
    session.closedStatus !== "IN_PROGRESS" ||
    session.expired;

  const saveState = session.saves.saving
    ? "saving"
    : session.saves.failed
      ? "failed"
      : "saved";
  const saveStatus = session.saves.saving
    ? "Đang lưu..."
    : session.saves.failed
      ? "Chưa xác nhận lưu"
      : session.saves.settled
        ? "Đã lưu"
        : "Đang chờ lưu";

  const goToUnit = useCallback(
    (nextIndex: number, targetQuestionId?: string) => {
      const clamped = Math.max(0, Math.min(nextIndex, units.length - 1));
      setUnitIndex(clamped);
      const nextUnit = units[clamped];
      const targetId =
        targetQuestionId ?? nextUnit?.questions[0]?.snapshotId ?? null;
      setFocusedQuestionId(targetId);
      if (targetQuestionId) {
        requestAnimationFrame(() => {
          document
            .getElementById(`question-${targetQuestionId}`)
            ?.scrollIntoView({ behavior: "smooth", block: "nearest" });
        });
      } else {
        requestAnimationFrame(() => {
          const pane = document.querySelector(".exam-main-pane");
          if (pane && pane.scrollTop > 0) {
            pane.scrollTo({ top: 0, behavior: "smooth" });
          }
          if (typeof window !== "undefined" && window.scrollY > 0) {
            window.scrollTo({ top: 0, behavior: "smooth" });
          }
        });
      }
    },
    [units]
  );

  const toggleFlag = useCallback(
    (snapshotId: string) => {
      setFlagged((prev) => {
        const next = new Set(prev);
        if (next.has(snapshotId)) next.delete(snapshotId);
        else next.add(snapshotId);
        try {
          window.sessionStorage.setItem(
            flagStorageKey,
            JSON.stringify([...next])
          );
        } catch {
          // Ignore storage quota errors
        }
        return next;
      });
    },
    [flagStorageKey]
  );

  const findNextQuestion = useCallback(
    (predicate: (qId: string) => boolean) => {
      const list = attempt.questions;
      if (list.length === 0) return null;
      const start = Math.max(
        0,
        list.findIndex((q) => q.snapshotId === focusedQuestionId) + 1
      );
      for (let offset = 0; offset < list.length; offset++) {
        const candidate = list[(start + offset) % list.length];
        if (predicate(candidate.snapshotId)) return candidate.snapshotId;
      }
      return null;
    },
    [attempt.questions, focusedQuestionId]
  );

  const nextUnansweredId = findNextQuestion(
    (id) => !session.saves.selected[id]
  );
  const nextFlaggedId = findNextQuestion((id) => flagged.has(id));

  const jumpToQuestion = useCallback(
    (snapshotId: string | null) => {
      if (!snapshotId) return;
      const idx = findUnitIndexForQuestion(units, snapshotId);
      if (idx >= 0) goToUnit(idx, snapshotId);
    },
    [units, goToUnit]
  );

  useExamShortcuts({
    enabled: !locked && !confirm && !navigation.destination,
    unitIndex: safeUnitIndex,
    currentUnit,
    focusedQuestionId,
    onGoToUnit: goToUnit,
    onToggleFlag: toggleFlag,
    onSelect: session.select,
  });

  return (
    <>
      {navigation.destination && (
        <Dialog
          title="Đáp án chưa lưu xong"
          description={
            <p>
              Rời bài lúc này có thể làm mất lựa chọn chưa được máy chủ xác
              nhận. Bạn có thể ở lại để lưu hoặc thử đồng bộ lại.
            </p>
          }
          onClose={navigation.stay}
        >
          <div className="study-actions">
            <button
              type="button"
              className="btn-primary"
              onClick={navigation.stay}
            >
              Ở lại lưu đáp án
            </button>
            <button
              type="button"
              className="btn-ghost"
              onClick={navigation.leave}
            >
              Rời bài luyện
            </button>
          </div>
        </Dialog>
      )}

      <ExamHeader
        category={attempt.category}
        attemptMode={attempt.attemptMode}
        answered={answered}
        totalCount={attempt.totalCount}
        saveStatus={saveStatus}
        saveState={saveState}
        onRetrySave={session.saves.failed ? session.retrySave : undefined}
        remaining={session.remaining}
        locked={locked}
        submitting={session.submitting}
        canSubmit={session.saves.settled}
        activePart={currentUnit?.partNumber ?? null}
        parts={parts}
        flaggedCount={flagged.size}
        sheetOpen={sheetOpen}
        onSelectPart={(idx) => goToUnit(idx)}
        onToggleSheet={() => setSheetOpen((v) => !v)}
        onSubmitClick={() => setConfirm(true)}
      />

      {session.saves.message && (
        <ErrorState
          variant="inline"
          message={session.saves.message}
          onRetry={session.saves.failed ? session.retrySave : undefined}
          retryLabel="Thử đồng bộ lại"
        />
      )}
      {session.studyWarning && (
        <p role="status" className="practice-notice">
          {session.studyWarning}
        </p>
      )}
      {session.submitError && (
        <ErrorState
          variant="inline"
          message={
            session.submitUncertain
              ? "Chưa xác nhận được lần nộp. Đáp án tạm khóa; hãy thử nộp lại để nhận kết quả."
              : session.submitError
          }
          onRetry={() => void session.submit()}
          retryLabel="Thử nộp lại"
        />
      )}
      {session.expired && (
        <p role="status" className="practice-notice">
          Đã hết thời gian. Đang xác nhận kết quả trên máy chủ...
        </p>
      )}
      {session.closedStatus === "ABANDONED" ? (
        <EmptyState
          title="Bài luyện đã đóng"
          action={
            <Link
              className="btn-primary"
              href={
                attempt.category === "VOCABULARY"
                  ? "/learn/vocabulary"
                  : attempt.category === "GRAMMAR"
                    ? "/learn/grammar"
                    : "/learn/toeic"
              }
            >
              Chọn bài luyện khác
            </Link>
          }
        >
          Bài đã bỏ dở và không thể tiếp tục hoặc xem đáp án.
        </EmptyState>
      ) : (
        <div className={`exam-workspace ${sheetOpen ? "sheet-open" : ""}`}>
          <div className="exam-main-pane">
            {currentUnit && (
              <ExamUnitView
                key={currentUnit.id}
                unit={currentUnit}
                selected={session.saves.selected}
                flagged={flagged}
                focusedQuestionId={focusedQuestionId}
                disabled={locked}
                onSelect={session.select}
                onToggleFlag={toggleFlag}
                onFocusQuestion={setFocusedQuestionId}
              />
            )}

          <div className="exam-unit-pager">
            <button
              type="button"
              className="btn-ghost"
              disabled={safeUnitIndex <= 0}
              onClick={() => goToUnit(safeUnitIndex - 1)}
            >
              ← Trước
            </button>
            <span className="exam-unit-counter">
              Mục {safeUnitIndex + 1} / {units.length} · Phím tắt: A–D chọn đáp
              án, ←/→ chuyển câu, F gắn cờ
            </span>
            <div className="exam-pager-jumps">
              {nextUnansweredId && (
                <button
                  type="button"
                  className="btn-ghost btn-sm"
                  onClick={() => jumpToQuestion(nextUnansweredId)}
                >
                  Câu chưa làm tiếp
                </button>
              )}
              {nextFlaggedId && (
                <button
                  type="button"
                  className="btn-ghost btn-sm"
                  onClick={() => jumpToQuestion(nextFlaggedId)}
                >
                  Câu gắn cờ tiếp
                </button>
              )}
            </div>
            <button
              type="button"
              className="btn-primary"
              disabled={safeUnitIndex >= units.length - 1}
              onClick={() => goToUnit(safeUnitIndex + 1)}
            >
              Tiếp →
            </button>
          </div>
        </div>

        <AnswerSheet
          questions={attempt.questions}
          selected={session.saves.selected}
          flagged={flagged}
          activeQuestionIds={activeQuestionIds}
          open={sheetOpen}
          onClose={() => {
            setSheetOpen(false);
            document.getElementById("exam-sheet-toggle")?.focus();
          }}
          onJumpToQuestion={(snapshotId) => {
            const idx = findUnitIndexForQuestion(units, snapshotId);
            if (idx >= 0) goToUnit(idx, snapshotId);
            if (!window.matchMedia("(min-width: 1024px)").matches) {
              setSheetOpen(false);
              document.getElementById("exam-sheet-toggle")?.focus();
            }
          }}
        />
        </div>
      )}

      {confirm && (
        <SubmitAttemptDialog
          answered={answered}
          totalCount={attempt.totalCount}
          submitting={session.submitting}
          savesSettled={session.saves.settled}
          submitError={session.submitError}
          onClose={() => setConfirm(false)}
          onSubmit={() => void session.submit()}
        />
      )}
    </>
  );
}

function AttemptLoader({ id }: { id: string }) {
  const load = useCallback(
    (signal: AbortSignal) => fetchAttempt(id, signal),
    [id]
  );
  const { data, error, reload, isLoading } = useApiResource(load);
  if (!data)
    return error ? (
      <ErrorState message={error} onRetry={reload} />
    ) : (
      <p role="status">Đang tải bài luyện...</p>
    );
  return (
    <>
      {error && (
        <ErrorState message={error} onRetry={reload} variant="inline" />
      )}
      {isLoading && <p role="status">Đang đồng bộ bài luyện...</p>}
      <AttemptSession key={data.id} attempt={data} />
    </>
  );
}

export function PracticePage() {
  const id = useSearchParams().get("attempt");
  return (
    <main className="learning-content inner-page practice-page exam-page">
      {id && !isUuid(id) ? (
        <>
          <ErrorState message="Mã bài luyện không hợp lệ." />
          <div className="study-actions">
            <Link className="btn-ghost" href="/learn/results">
              Xem lịch sử bài luyện
            </Link>
            <Link className="btn-primary" href="/learn/toeic">
              Bắt đầu bài luyện TOEIC
            </Link>
          </div>
        </>
      ) : id ? (
        <AttemptLoader id={id} />
      ) : (
        <EmptyState
          title="Chưa chọn bài luyện"
          action={
            <Link className="btn-primary" href="/learn/toeic">
              Chọn bài luyện TOEIC
            </Link>
          }
        >
          Hãy chọn một bài luyện TOEIC hoặc bài tập ngữ pháp để bắt đầu.
        </EmptyState>
      )}
    </main>
  );
}
