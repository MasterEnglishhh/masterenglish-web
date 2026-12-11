"use client";

import { useCallback, useState } from "react";
import { ErrorState } from "@/components/shared/error-state";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import {
  fetchPartStatistics,
  fetchStatisticsOverview,
  fetchStatisticsTrends,
} from "@/features/practice";
import { useApiResource } from "@/hooks/use-api-resource";
import { AccuracyGauge, TrendLineChart } from "./statistics-charts";

export function StatisticsPanel({
  category,
  from,
  to,
}: {
  category: string;
  from?: string;
  to?: string;
}) {
  const [granularity, setGranularity] = useState<"DAY" | "WEEK">("WEEK");
  const showParts = !category || category === "TOEIC";
  const loadOverview = useCallback(
    (signal: AbortSignal) =>
      fetchStatisticsOverview(
        category || undefined,
        signal,
        from && to ? { from, to } : undefined
      ),
    [category, from, to]
  );
  const loadParts = useCallback(
    (signal: AbortSignal) =>
      showParts
        ? fetchPartStatistics(signal, from && to ? { from, to } : undefined)
        : Promise.resolve({
            ok: true as const,
            status: 200,
            data: { view: "PART" as const, items: [] },
          }),
    [showParts, from, to]
  );
  const loadTrends = useCallback(
    (signal: AbortSignal) =>
      fetchStatisticsTrends(
        granularity,
        signal,
        from && to ? { from, to } : undefined
      ),
    [granularity, from, to]
  );
  const overview = useApiResource(loadOverview);
  const parts = useApiResource(loadParts);
  const trends = useApiResource(loadTrends);

  const statsError =
    overview.error ?? (showParts ? parts.error : null) ?? trends.error;
  if (!overview.data && !parts.data && !trends.data && !statsError) return null;

  const totals = overview.data?.totals;
  const wrongCount = totals
    ? Math.max(0, totals.questionCount - totals.correctCount)
    : 0;

  return (
    <div className="my-5 grid gap-5">
      {statsError && (
        <ErrorState
          variant="inline"
          message={`Không tải được thống kê: ${statsError}`}
          onRetry={() => {
            if (overview.error) overview.reload();
            if (showParts && parts.error) parts.reload();
            if (trends.error) trends.reload();
          }}
        />
      )}
      {totals && (
        <Card variant="glass" padding="md" className="grid gap-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="m-0 text-[1.1rem] font-black text-ink">
              Tổng quan kết quả luyện tập
            </h2>
            <p className="m-0 text-[0.9rem] text-text-muted">
              {from && to ? `Từ ${from} đến ${to}` : "30 ngày gần nhất"}
            </p>
          </div>
          <div className="grid grid-cols-1 items-center gap-5 min-[721px]:grid-cols-[minmax(220px,1fr)_minmax(0,1.5fr)]">
            <AccuracyGauge
              percent={totals.accuracyPercent}
              insufficientData={totals.insufficientData}
            />
            <div className="grid grid-cols-2 gap-3">
              <div className="grid gap-1.5 rounded-card-md border border-border-subtle bg-[var(--glass-bg-solid)] px-4 py-3.5">
                <span className="text-[0.84rem] font-bold text-text-muted">
                  Số câu trả lời đúng
                </span>
                <strong className="text-xl font-black tabular-nums text-[#15803d]">
                  {totals.correctCount}/{totals.questionCount}
                </strong>
              </div>
              <div className="grid gap-1.5 rounded-card-md border border-border-subtle bg-[var(--glass-bg-solid)] px-4 py-3.5">
                <span className="text-[0.84rem] font-bold text-text-muted">
                  Số câu trả lời sai
                </span>
                <strong className="text-xl font-black tabular-nums text-[#dc2626]">
                  {wrongCount}
                </strong>
              </div>
              <div className="grid gap-1.5 rounded-card-md border border-border-subtle bg-[var(--glass-bg-solid)] px-4 py-3.5">
                <span className="text-[0.84rem] font-bold text-text-muted">
                  Tổng lượt đã nộp
                </span>
                <strong className="text-xl font-black tabular-nums text-ink">
                  {totals.attemptCount}
                </strong>
              </div>
              <div className="grid gap-1.5 rounded-card-md border border-border-subtle bg-[var(--glass-bg-solid)] px-4 py-3.5">
                <span className="text-[0.84rem] font-bold text-text-muted">
                  Tổng câu đã làm
                </span>
                <strong className="text-xl font-black tabular-nums text-ink">
                  {totals.questionCount}
                </strong>
              </div>
            </div>
          </div>
        </Card>
      )}

      {showParts && parts.data && parts.data.items.length > 0 && (
        <Card variant="glass" padding="md" className="grid gap-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h3 className="m-0 text-[1.1rem] font-black text-ink">
              Thống kê tỷ lệ đúng sai theo từng Part TOEIC
            </h3>
          </div>
          <div className="w-full overflow-x-auto">
            <div className="grid min-h-[240px] grid-cols-[repeat(auto-fit,minmax(64px,1fr))] items-end gap-3.5 rounded-card-md border border-border-subtle bg-[var(--glass-bg-solid)] px-3 pt-4 pb-2">
              {parts.data.items.map((p) => {
                const hasData =
                  !p.insufficientData &&
                  p.accuracyPercent !== null &&
                  p.questionCount > 0;
                const rightPct = hasData
                  ? Math.max(0, Math.min(100, Math.round(p.accuracyPercent!)))
                  : 0;
                const wrongPct = hasData ? 100 - rightPct : 0;
                return (
                  <div key={p.partNumber} className="flex flex-col items-center gap-2">
                    <div
                      className="flex h-[180px] w-10 flex-col overflow-hidden rounded-lg border border-border-subtle bg-[#f1f5f9]"
                      title={`Part ${p.partNumber}: ${p.correctCount}/${p.questionCount} câu đúng`}
                    >
                      {hasData ? (
                        <>
                          {wrongPct > 0 && (
                            <div
                              className="flex items-center justify-center bg-[#ef4444] text-[0.72rem] font-extrabold text-white transition-[height] duration-250"
                              style={{ height: `${wrongPct}%` }}
                            >
                              {wrongPct >= 14 ? `${wrongPct}%` : ""}
                            </div>
                          )}
                          {rightPct > 0 && (
                            <div
                              className="flex items-center justify-center bg-[#16a34a] text-[0.74rem] font-extrabold text-white transition-[height] duration-250"
                              style={{ height: `${rightPct}%` }}
                            >
                              {rightPct >= 14 ? `${rightPct}%` : ""}
                            </div>
                          )}
                        </>
                      ) : (
                        <div className="flex flex-1 items-center justify-center p-1 text-center text-[0.72rem] text-text-muted">
                          Chưa đủ
                        </div>
                      )}
                    </div>
                    <span className="text-[0.85rem] font-extrabold text-ink">
                      Part {p.partNumber}
                    </span>
                    <span className="text-xs tabular-nums text-text-muted">
                      {p.correctCount}/{p.questionCount}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
          <div className="flex flex-wrap justify-center gap-4.5 text-[0.84rem] font-bold text-ink">
            <span className="inline-flex items-center gap-1.5">
              <span className="inline-block h-2.5 w-2.5 rounded-full bg-[#16a34a]" aria-hidden="true" />
              Tỷ lệ trả lời đúng
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="inline-block h-2.5 w-2.5 rounded-full bg-[#ef4444]" aria-hidden="true" />
              Tỷ lệ trả lời sai
            </span>
          </div>
        </Card>
      )}

      {trends.data && (
        <Card variant="glass" padding="md" className="grid gap-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h3 className="m-0 text-[1.1rem] font-black text-ink">
              Xu hướng làm bài
            </h3>
            <div className="flex flex-wrap gap-3">
              <Button
                variant={granularity === "WEEK" ? "primary" : "ghost"}
                size="sm"
                onClick={() => setGranularity("WEEK")}
              >
                Theo tuần
              </Button>
              <Button
                variant={granularity === "DAY" ? "primary" : "ghost"}
                size="sm"
                onClick={() => setGranularity("DAY")}
              >
                Theo ngày
              </Button>
            </div>
          </div>
          {trends.data.points.length > 0 ? (
            <>
              <TrendLineChart points={trends.data.points} />
              <div className="flex flex-wrap justify-center gap-4.5 text-[0.84rem] font-bold text-ink">
                <span className="inline-flex items-center gap-1.5">
                  <span className="inline-block h-2.5 w-2.5 rounded-full bg-[#16a34a]" aria-hidden="true" />
                  Độ chính xác trung bình theo mốc
                </span>
              </div>
            </>
          ) : (
            <p className="m-0 text-[0.9rem] text-text-muted">
              Chưa có dữ liệu xu hướng trong giai đoạn này.
            </p>
          )}
        </Card>
      )}
    </div>
  );
}
