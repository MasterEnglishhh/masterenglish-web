"use client";

import { useCallback, useState } from "react";
import {
  fetchPartStatistics,
  fetchStatisticsOverview,
  fetchStatisticsTrends,
} from "@/features/practice";
import { useApiResource } from "@/lib/use-api-resource";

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
      fetchPartStatistics(signal, from && to ? { from, to } : undefined),
    [from, to]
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

  if (!overview.data && !parts.data && !trends.data) return null;

  return (
    <section className="glass-card study-card">
      <h2>Thống kê tổng quan & tiến bộ</h2>
      <p>
        {from && to
          ? `Từ ${from} đến ${to}.`
          : "Trong 30 ngày gần nhất. Chọn khoảng ngày ở trên để đổi."}
      </p>
      {overview.data && (
        <dl className="study-facts">
          <div>
            <dt>Tổng lượt nộp</dt>
            <dd>{overview.data.totals.attemptCount}</dd>
          </div>
          <div>
            <dt>Tổng câu đã làm</dt>
            <dd>
              {overview.data.totals.correctCount}/
              {overview.data.totals.questionCount}
            </dd>
          </div>
          <div>
            <dt>Độ chính xác</dt>
            <dd>
              {overview.data.totals.insufficientData ||
              overview.data.totals.accuracyPercent === null
                ? "Chưa đủ dữ liệu"
                : `${overview.data.totals.accuracyPercent}%`}
            </dd>
          </div>
        </dl>
      )}
      {parts.data && parts.data.items.length > 0 && (
        <>
          <h3>Theo từng Part TOEIC</h3>
          <ul className="study-list">
            {parts.data.items.map((p) => (
              <li key={p.partNumber}>
                <strong>Part {p.partNumber}</strong>
                <span>
                  {p.correctCount}/{p.questionCount} câu đúng ·{" "}
                  {p.insufficientData || p.accuracyPercent === null
                    ? "Chưa đủ dữ liệu"
                    : `${p.accuracyPercent}%`}
                </span>
              </li>
            ))}
          </ul>
        </>
      )}
      {trends.data && (
        <>
          <div className="study-actions">
            <h3>Xu hướng</h3>
            <button
              type="button"
              className={granularity === "WEEK" ? "btn-primary" : "btn-ghost"}
              onClick={() => setGranularity("WEEK")}
            >
              Theo tuần
            </button>
            <button
              type="button"
              className={granularity === "DAY" ? "btn-primary" : "btn-ghost"}
              onClick={() => setGranularity("DAY")}
            >
              Theo ngày
            </button>
          </div>
          {trends.data.points.length > 0 ? (
            <ul className="study-list">
              {trends.data.points.map((pt) => (
                <li key={`${pt.from}-${pt.to}`}>
                  <strong>
                    {pt.from} → {pt.to}
                  </strong>
                  <span>
                    {pt.attemptCount} lượt ·{" "}
                    {pt.insufficientData || pt.accuracyPercent === null
                      ? "Chưa đủ dữ liệu"
                      : `${pt.accuracyPercent}%`}
                  </span>
                </li>
              ))}
            </ul>
          ) : (
            <p>Chưa có dữ liệu xu hướng trong giai đoạn này.</p>
          )}
        </>
      )}
    </section>
  );
}
