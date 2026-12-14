"use client";

import Link from "next/link";
import { useCallback, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import { EmptyState } from "@/components/shared/feedback/empty-state";
import { ErrorState } from "@/components/shared/feedback/error-state";
import { buttonVariants } from "@/components/ui/button";
import { useApiResource } from "@/hooks/use-api-resource";
import { cn } from "@/lib/cn";
import { isUuid } from "@/lib/http/api-validation";
import {
  buildExamUnits,
  buildPartSummaries,
  findUnitIndexForQuestion,
} from "../shared/model/exam-units";
import { fetchAttempt } from "../shared/api/practice.api";
import type { ActiveAttempt } from "../shared/model/practice.model";
import { ExamUnitView } from "../shared/questions/questions";
import { AnswerSheet } from "./components/answer-sheet";
import {
  AttemptLeaveDialog,
  ExamUnitPager,
} from "./components/attempt-controls";
import { SubmitAttemptDialog } from "./components/attempt-submit-dialog";
import { ExamHeader } from "./components/exam-header";
import { useAttemptSession } from "./hooks/use-attempt-session";
import { useExamShortcuts } from "./hooks/use-exam-shortcuts";
import { useFlaggedQuestions } from "./hooks/use-flagged-questions";
import { usePracticeNavigation } from "./hooks/use-practice-navigation";
import { useResponsiveSheet } from "./hooks/use-responsive-sheet";

function AttemptSession({ attempt }: { attempt: ActiveAttempt }) {
  const session = useAttemptSession(attempt);
  const navigation = usePracticeNavigation(
    !session.saves.settled || session.submitting
  );
  const { sheetOpen, setSheetOpen, closeSheet } = useResponsiveSheet();
  const { flagged, toggleFlag } = useFlaggedQuestions(attempt.id);
  const [confirm, setConfirm] = useState(false);
  const [unitIndex, setUnitIndex] = useState(0);
  const [focusedQuestionId, setFocusedQuestionId] = useState<string | null>(
    attempt.questions[0]?.snapshotId ?? null
  );

  const units = useMemo(
    () => buildExamUnits(attempt.groups, attempt.questions),
    [attempt]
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
      setFocusedQuestionId(
        targetQuestionId ?? nextUnit?.questions[0]?.snapshotId ?? null
      );
      requestAnimationFrame(() => {
        if (targetQuestionId) {
          document
            .getElementById(`question-${targetQuestionId}`)
            ?.scrollIntoView({ behavior: "smooth", block: "nearest" });
          return;
        }
        const pane = document.querySelector(".exam-main-pane");
        if (pane && pane.scrollTop > 0)
          pane.scrollTo({ top: 0, behavior: "smooth" });
        if (typeof window !== "undefined" && window.scrollY > 0) {
          window.scrollTo({ top: 0, behavior: "smooth" });
        }
      });
    },
    [units]
  );

  const findNextQuestion = (predicate: (qId: string) => boolean) => {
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
  };
  const nextUnansweredId = findNextQuestion(
    (id) => !session.saves.selected[id]
  );
  const nextFlaggedId = findNextQuestion((id) => flagged.has(id));

  const jumpToQuestion = (snapshotId: string | null) => {
    if (!snapshotId) return;
    const idx = findUnitIndexForQuestion(units, snapshotId);
    if (idx >= 0) goToUnit(idx, snapshotId);
  };

  useExamShortcuts({
    enabled: !locked && !confirm && !navigation.destination,
    unitIndex: safeUnitIndex,
    currentUnit,
    focusedQuestionId,
    onGoToUnit: goToUnit,
    onToggleFlag: toggleFlag,
    onSelect: session.select,
  });

  const retryRoute =
    attempt.category === "VOCABULARY"
      ? "/learn/vocabulary"
      : attempt.category === "GRAMMAR"
        ? "/learn/grammar"
        : "/learn/toeic";

  return (
    <>
      {navigation.destination && (
        <AttemptLeaveDialog
          onStay={navigation.stay}
          onLeave={navigation.leave}
        />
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
        <p role="status" className="rounded-control bg-lavender-wash my-4 p-4">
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
        <p role="status" className="rounded-control bg-lavender-wash my-4 p-4">
          Đã hết thời gian. Đang xác nhận kết quả trên máy chủ...
        </p>
      )}

      {session.closedStatus === "ABANDONED" ? (
        <EmptyState
          title="Bài luyện đã đóng"
          action={
            <Link
              className={buttonVariants({ variant: "primary" })}
              href={retryRoute}
            >
              Chọn bài luyện khác
            </Link>
          }
        >
          Bài đã bỏ dở và không thể tiếp tục hoặc xem đáp án.
        </EmptyState>
      ) : (
        <div
          className={cn(
            "grid grid-cols-1 items-start gap-5",
            sheetOpen && "lg:grid-cols-[minmax(0,1fr)_224px]"
          )}
        >
          <div className="exam-main-pane @container grid min-w-0 gap-5">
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
            <ExamUnitPager
              unitIndex={safeUnitIndex}
              unitCount={units.length}
              nextUnansweredId={nextUnansweredId}
              nextFlaggedId={nextFlaggedId}
              onGoToUnit={goToUnit}
              onJumpToQuestion={jumpToQuestion}
            />
          </div>

          <AnswerSheet
            questions={attempt.questions}
            selected={session.saves.selected}
            flagged={flagged}
            activeQuestionIds={activeQuestionIds}
            open={sheetOpen}
            onClose={() => closeSheet(true)}
            onJumpToQuestion={(snapshotId) => {
              jumpToQuestion(snapshotId);
              if (!window.matchMedia("(min-width: 1024px)").matches)
                closeSheet(true);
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
  if (!data) {
    return error ? (
      <ErrorState message={error} onRetry={reload} />
    ) : (
      <p role="status">Đang tải bài luyện...</p>
    );
  }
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

export function AttemptPage() {
  const id = useSearchParams().get("attempt");
  return (
    <main className="exam-page mx-auto w-full max-w-[1680px] min-w-0 px-[clamp(16px,2vw,32px)] pt-6 pb-16">
      {id && !isUuid(id) ? (
        <>
          <ErrorState message="Mã bài luyện không hợp lệ." />
          <div className="my-5 flex flex-wrap gap-3">
            <Link
              className={buttonVariants({ variant: "ghost" })}
              href="/learn/results"
            >
              Xem lịch sử bài luyện
            </Link>
            <Link
              className={buttonVariants({ variant: "primary" })}
              href="/learn/toeic"
            >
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
            <Link
              className={buttonVariants({ variant: "primary" })}
              href="/learn/toeic"
            >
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

export { AttemptPage as PracticePage };
