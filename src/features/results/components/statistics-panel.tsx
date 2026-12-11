"use client";

import { useCallback, useState } from "react";
import { ErrorState } from "@/components/shared/error-state";
import {
  fetchPartStatistics,
  fetchStatisticsOverview,
  fetchStatisticsTrends,
} from "@/features/practice";
import { useApiResource } from "@/hooks/use-api-resource";
import { AccuracyGauge, TrendLineChart } from "./statistics-charts";
import "../styles/results.css";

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
    <div className="results-stats-stack">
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
        <section className="glass-card results-stats-card">
          <div className="results-stats-head">
            <h2>Tổng quan kết quả luyện tập</h2>
            <p className="results-stats-sub">
              {from && to
                ? `Từ ${from} đến ${to}`
                : "30 ngày gần nhất"}
            </p>
          </div>
          <div className="results-overview-grid">
            <AccuracyGauge
              percent={totals.accuracyPercent}
              insufficientData={totals.insufficientData}
            />
            <div className="results-kpi-grid">
              <div className="results-kpi-item ok">
                <span>Số câu trả lời đúng</span>
                <strong>
                  {totals.correctCount}/{totals.questionCount}
                </strong>
              </div>
              <div className="results-kpi-item bad">
                <span>Số câu trả lời sai</span>
                <strong>{wrongCount}</strong>
              </div>
              <div className="results-kpi-item">
                <span>Tổng lượt đã nộp</span>
                <strong>{totals.attemptCount}</strong>
              </div>
              <div className="results-kpi-item">
                <span>Tổng câu đã làm</span>
                <strong>{totals.questionCount}</strong>
              </div>
            </div>
          </div>
        </section>
      )}

      {showParts && parts.data && parts.data.items.length > 0 && (
        <section className="glass-card results-stats-card">
          <div className="results-stats-head">
            <h3>Thống kê tỷ lệ đúng sai theo từng Part TOEIC</h3>
          </div>
          <div className="results-chart-wrap">
            <div className="results-bar-chart">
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
                  <div key={p.partNumber} className="results-bar-col">
                    <div
                      className="results-bar-track"
                      title={`Part ${p.partNumber}: ${p.correctCount}/${p.questionCount} câu đúng`}
                    >
                      {hasData ? (
                        <>
                          {wrongPct > 0 && (
                            <div
                              className="results-bar-wrong"
                              style={{ height: `${wrongPct}%` }}
                            >
                              {wrongPct >= 14 ? `${wrongPct}%` : ""}
                            </div>
                          )}
                          {rightPct > 0 && (
                            <div
                              className="results-bar-right"
                              style={{ height: `${rightPct}%` }}
                            >
                              {rightPct >= 14 ? `${rightPct}%` : ""}
                            </div>
                          )}
                        </>
                      ) : (
                        <div className="results-bar-empty">Chưa đủ</div>
                      )}
                    </div>
                    <span className="results-bar-label">
                      Part {p.partNumber}
                    </span>
                    <span className="results-bar-sub">
                      {p.correctCount}/{p.questionCount}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
          <div className="results-legend">
            <span className="results-legend-item">
              <span className="results-dot green" aria-hidden="true" />
              Tỷ lệ trả lời đúng
            </span>
            <span className="results-legend-item">
              <span className="results-dot red" aria-hidden="true" />
              Tỷ lệ trả lời sai
            </span>
          </div>
        </section>
      )}

      {trends.data && (
        <section className="glass-card results-stats-card">
          <div className="results-stats-head">
            <h3>Xu hướng làm bài</h3>
            <div className="study-actions">
              <button
                type="button"
                className={
                  granularity === "WEEK" ? "btn-primary btn-sm" : "btn-ghost btn-sm"
                }
                onClick={() => setGranularity("WEEK")}
              >
                Theo tuần
              </button>
              <button
                type="button"
                className={
                  granularity === "DAY" ? "btn-primary btn-sm" : "btn-ghost btn-sm"
                }
                onClick={() => setGranularity("DAY")}
              >
                Theo ngày
              </button>
            </div>
          </div>
          {trends.data.points.length > 0 ? (
            <>
              <TrendLineChart points={trends.data.points} />
              <div className="results-legend">
                <span className="results-legend-item">
                  <span className="results-dot green" aria-hidden="true" />
                  Độ chính xác trung bình theo mốc
                </span>
              </div>
            </>
          ) : (
            <p className="results-stats-sub">
              Chưa có dữ liệu xu hướng trong giai đoạn này.
            </p>
          )}
        </section>
      )}
    </div>
  );
}
