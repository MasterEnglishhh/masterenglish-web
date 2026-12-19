"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { ArrowLeft, Clock, FileText, Layers, PlayCircle } from "lucide-react";
import { ErrorState } from "@/components/shared/feedback/error-state";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import {
  fetchHistory,
  fetchPracticeSet,
  fetchPracticeSetAvailability,
  type AttemptHistory,
  type PracticeSetAvailability,
  type PracticeSetDetail,
} from "@/features/practice";
import { useApiResource } from "@/hooks/use-api-resource";
import { isUuid } from "@/lib/http/api-validation";
import { type PageResponse } from "@/lib/http/http";
import {
  difficultyBadgeTone,
  difficultyLabel,
  formatAttemptModeAndParts,
} from "../toeic.model";
import { ToeicModeSelector } from "./toeic-mode-selector";
import { ToeicSetHistory } from "./toeic-set-history";

interface AvailabilityState {
  checking: boolean;
  data: PracticeSetAvailability | null;
  error: string | null;
}

function DynamicAvailabilityChecker({
  setId,
  retryTick,
  onChange,
}: {
  setId: string;
  retryTick: number;
  onChange: (state: AvailabilityState) => void;
}) {
  useEffect(() => {
    const controller = new AbortController();
    onChange({ checking: true, data: null, error: null });
    void fetchPracticeSetAvailability(setId, controller.signal).then((res) => {
      if (controller.signal.aborted) return;
      if (res.ok) {
        onChange({ checking: false, data: res.data, error: null });
      } else {
        onChange({
          checking: false,
          data: null,
          error: res.error.message,
        });
      }
    });
    return () => controller.abort();
  }, [setId, retryTick, onChange]);
  return null;
}

type HistoryResource = {
  data: PageResponse<AttemptHistory> | null;
  error: string | null;
  isLoading: boolean;
  reload: () => void;
};

function SetDetailContent({
  setId,
  data,
  submittedHistory,
  inProgressHistory,
  historyPage,
  onHistoryPageChange,
}: {
  setId: string;
  data: PracticeSetDetail;
  submittedHistory: HistoryResource;
  inProgressHistory: HistoryResource;
  historyPage: number;
  onHistoryPageChange: (nextPage: number) => void;
}) {
  const isDynamic = data.selectionMode === "DYNAMIC";
  const [availabilityState, setAvailabilityState] = useState<AvailabilityState>(
    () => ({
      checking: isDynamic,
      data: null,
      error: null,
    })
  );
  const [availabilityRetryTick, setAvailabilityRetryTick] = useState(0);

  const inProgressAttempt = inProgressHistory.data?.items[0] ?? null;
  const submittedAttempts = submittedHistory.data?.items ?? [];

  const blocked =
    isDynamic &&
    (availabilityState.checking ||
      availabilityState.error !== null ||
      availabilityState.data === null ||
      availabilityState.data.status !== "READY");

  return (
    <div className="grid gap-6">
      {isDynamic && (
        <DynamicAvailabilityChecker
          setId={data.id}
          retryTick={availabilityRetryTick}
          onChange={setAvailabilityState}
        />
      )}

      <Card variant="glass" padding="none" className="grid gap-4 p-5 sm:p-8">
        <div className="flex flex-wrap items-center gap-2">
          <Badge
            size="sm"
            className={
              data.partNumber === null
                ? "bg-indigo border-transparent text-white"
                : "bg-lavender-wash text-indigo-deep border-transparent"
            }
          >
            {data.partNumber === null
              ? "Full Test · Nhiều Part"
              : `Part ${data.partNumber}`}
          </Badge>
          {data.difficulty && (
            <Badge size="sm" className={difficultyBadgeTone[data.difficulty]}>
              {difficultyLabel[data.difficulty]}
            </Badge>
          )}
        </div>

        <h1 className="text-ink m-0 text-[clamp(1.6rem,3.2vw,2.3rem)] leading-tight font-black">
          {data.title}
        </h1>
        {data.description && (
          <p className="text-text-muted m-0 max-w-[72ch] leading-relaxed">
            {data.description}
          </p>
        )}

        <dl className="m-0 grid grid-cols-1 gap-3 md:grid-cols-3">
          <div className="rounded-card-md border-border-subtle grid gap-1 border bg-[var(--glass-bg-solid)] px-4 py-3.5">
            <dt className="text-text-muted flex items-center gap-1.5 text-xs font-extrabold tracking-wider uppercase">
              <Clock size={12} aria-hidden /> Thời gian làm bài
            </dt>
            <dd className="text-ink m-0 text-[1.15rem] font-black tabular-nums">
              {data.timeLimitSeconds === null
                ? "Không giới hạn"
                : `${Math.ceil(data.timeLimitSeconds / 60)} phút`}
            </dd>
          </div>
          <div className="rounded-card-md border-border-subtle grid gap-1 border bg-[var(--glass-bg-solid)] px-4 py-3.5">
            <dt className="text-text-muted flex items-center gap-1.5 text-xs font-extrabold tracking-wider uppercase">
              <Layers size={12} aria-hidden /> Số phần thi
            </dt>
            <dd className="text-ink m-0 text-[1.15rem] font-black tabular-nums">
              {data.partBreakdown.length > 0
                ? `${data.partBreakdown.length} phần`
                : data.partNumber === null
                  ? "Nhiều phần"
                  : `Part ${data.partNumber}`}
            </dd>
          </div>
          <div className="rounded-card-md border-border-subtle grid gap-1 border bg-[var(--glass-bg-solid)] px-4 py-3.5">
            <dt className="text-text-muted flex items-center gap-1.5 text-xs font-extrabold tracking-wider uppercase">
              <FileText size={12} aria-hidden /> Tổng số câu
            </dt>
            <dd className="text-ink m-0 text-[1.15rem] font-black tabular-nums">
              {data.questionCount === null
                ? "Chọn khi mở đề"
                : `${data.questionCount} câu`}
            </dd>
          </div>
        </dl>
      </Card>

      {inProgressHistory.error && (
        <ErrorState
          variant="inline"
          message={`Không tải được lượt đang làm: ${inProgressHistory.error}`}
          onRetry={inProgressHistory.reload}
        />
      )}

      {inProgressAttempt && (
        <Card
          variant="solid"
          padding="none"
          className="border-warning flex flex-wrap items-center justify-between gap-4 border-[1.5px] bg-[linear-gradient(135deg,rgba(254,243,199,0.9),rgba(255,255,255,0.9))] px-6 py-4"
          aria-label="Bài làm đang dở"
        >
          <div className="grid gap-1">
            <strong className="text-base text-[#78350f]">
              Bạn đang có lượt làm dở cho bộ đề này
            </strong>
            <span className="text-warning-ink text-[13.5px] font-semibold">
              {formatAttemptModeAndParts(inProgressAttempt)} ·{" "}
              {inProgressAttempt.totalCount} câu · Bắt đầu lúc{" "}
              {new Date(inProgressAttempt.startedAt).toLocaleString("vi-VN")}
            </span>
          </div>
          <Link
            className={buttonVariants({ variant: "primary", size: "md" })}
            href={`/learn/practice?attempt=${encodeURIComponent(inProgressAttempt.id)}`}
          >
            <PlayCircle size={18} aria-hidden />
            Tiếp tục làm bài
          </Link>
        </Card>
      )}

      <ToeicSetHistory
        submittedAttempts={submittedAttempts}
        isLoading={submittedHistory.isLoading}
        hasData={Boolean(submittedHistory.data)}
        error={submittedHistory.error}
        onRetry={submittedHistory.reload}
        page={historyPage + 1}
        totalPages={submittedHistory.data?.totalPages ?? 1}
        hasNext={submittedHistory.data?.hasNext ?? false}
        totalItems={
          submittedHistory.data?.totalItems ?? submittedAttempts.length
        }
        onPageChange={(nextPage) => onHistoryPageChange(nextPage - 1)}
      />

      <ToeicModeSelector
        setId={setId}
        data={data}
        availability={availabilityState.data}
        availabilityChecking={availabilityState.checking}
        availabilityError={availabilityState.error}
        onRetryAvailability={() => setAvailabilityRetryTick((n) => n + 1)}
        blocked={blocked}
      />
    </div>
  );
}

function SetDetailLoader({ setId }: { setId: string }) {
  const [historyPage, setHistoryPage] = useState(0);
  const loadSet = useCallback(
    (signal: AbortSignal) => fetchPracticeSet(setId, signal),
    [setId]
  );
  const { data, error, reload } = useApiResource(loadSet);

  const loadSubmittedHistory = useCallback(
    (signal: AbortSignal) =>
      fetchHistory(
        { sourceSetId: setId, status: "SUBMITTED", page: historyPage },
        signal
      ),
    [setId, historyPage]
  );
  const submittedHistory = useApiResource(loadSubmittedHistory);

  const loadInProgress = useCallback(
    (signal: AbortSignal) =>
      fetchHistory(
        { sourceSetId: setId, status: "IN_PROGRESS", page: 0 },
        signal
      ),
    [setId]
  );
  const inProgressHistory = useApiResource(loadInProgress);

  if (error) {
    return <ErrorState message={error} onRetry={reload} />;
  }
  if (!data) {
    return <p role="status">Đang tải thông tin bộ đề...</p>;
  }
  return (
    <SetDetailContent
      key={data.id}
      setId={setId}
      data={data}
      submittedHistory={submittedHistory}
      inProgressHistory={inProgressHistory}
      historyPage={historyPage}
      onHistoryPageChange={setHistoryPage}
    />
  );
}

export function ToeicSetDetail({ setId }: { setId: string }) {
  return (
    <main className="learning-content inner-page">
      <Link
        href="/learn/toeic"
        className="text-indigo-deep mb-3 inline-flex min-h-11 items-center gap-2 font-extrabold hover:underline"
      >
        <ArrowLeft size={16} aria-hidden />
        Danh sách bộ đề
      </Link>

      {!isUuid(setId) ? (
        <ErrorState message="Mã bộ đề không hợp lệ." />
      ) : (
        <SetDetailLoader setId={setId} />
      )}
    </main>
  );
}
