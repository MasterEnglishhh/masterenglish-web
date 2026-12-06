"use client";

import { useCallback, useState } from "react";
import {
  fetchPartStatistics,
  fetchStatisticsOverview,
  fetchStatisticsTrends,
} from "@/features/practice";
import { useApiResource } from "@/lib/use-api-resource";
import "../styles/results.css";

function AccuracyGauge({
  percent,
  insufficientData,
}: {
  percent: number | null;
  insufficientData: boolean;
}) {
  const safePercent =
    insufficientData || percent === null
      ? 0
      : Math.max(0, Math.min(100, percent));
  // Nửa vòng tròn bán kính 68: chu vi nửa vòng ~ 213.6
  const arcLength = 213.6;
  const dashOffset = arcLength - (arcLength * safePercent) / 100;

  return (
    <div className="results-gauge-box">
      <svg
        viewBox="0 0 160 95"
        className="results-gauge-svg"
        role="img"
        aria-label={
          insufficientData || percent === null
            ? "Chưa đủ dữ liệu độ chính xác"
            : `Độ chính xác ${safePercent}%`
        }
      >
        <path
          d="M 12 82 A 68 68 0 0 1 148 82"
          fill="none"
          stroke="#e2e8f0"
          strokeWidth="12"
          strokeLinecap="round"
        />
        {safePercent > 0 && (
          <path
            d="M 12 82 A 68 68 0 0 1 148 82"
            fill="none"
            stroke="#16a34a"
            strokeWidth="12"
            strokeLinecap="round"
            strokeDasharray={arcLength}
            strokeDashoffset={dashOffset}
          />
        )}
        <text x="80" y="56" textAnchor="middle" className="results-gauge-label">
          Độ chính xác
        </text>
        <text x="80" y="82" textAnchor="middle" className="results-gauge-value">
          {insufficientData || percent === null ? "—" : `${safePercent}%`}
        </text>
      </svg>
      <span className="results-stats-sub">
        {insufficientData || percent === null
          ? "Làm thêm bài để tính tỷ lệ chính xác"
          : safePercent >= 70
            ? "Kết quả rất tốt, hãy tiếp tục phát huy"
            : "Tiếp tục luyện thêm để nâng cao tỷ lệ đúng"}
      </span>
    </div>
  );
}

function TrendLineChart({
  points,
}: {
  points: {
    from: string;
    to: string;
    attemptCount: number;
    accuracyPercent: number | null;
    insufficientData: boolean;
  }[];
}) {
  const width = Math.max(520, points.length * 84);
  const height = 210;
  const padLeft = 44;
  const padRight = 24;
  const padTop = 22;
  const padBottom = 44;
  const plotW = width - padLeft - padRight;
  const plotH = height - padTop - padBottom;

  const coords = points.map((pt, i) => {
    const x =
      points.length === 1
        ? padLeft + plotW / 2
        : padLeft + (i / (points.length - 1)) * plotW;
    const hasVal = !pt.insufficientData && pt.accuracyPercent !== null;
    const val = hasVal
      ? Math.max(0, Math.min(100, Math.round(pt.accuracyPercent!)))
      : null;
    const y =
      val !== null ? padTop + plotH - (val / 100) * plotH : padTop + plotH;
    return { x, y, val, hasVal, pt };
  });

  const validCoords = coords.filter((c) => c.hasVal);
  const linePath =
    validCoords.length >= 2
      ? validCoords
          .map((c, idx) => `${idx === 0 ? "M" : "L"} ${c.x} ${c.y}`)
          .join(" ")
      : "";
  const areaPath =
    validCoords.length >= 2
      ? `${linePath} L ${validCoords[validCoords.length - 1].x} ${padTop + plotH} L ${validCoords[0].x} ${padTop + plotH} Z`
      : "";

  return (
    <div className="results-chart-wrap">
      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="results-trend-svg"
        role="img"
        aria-label="Biểu đồ đường xu hướng độ chính xác theo thời gian"
      >
        <defs>
          <linearGradient id="trendAreaGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#4f46e5" stopOpacity="0.22" />
            <stop offset="100%" stopColor="#4f46e5" stopOpacity="0.02" />
          </linearGradient>
        </defs>

        {[0, 25, 50, 75, 100].map((tick) => {
          const y = padTop + plotH - (tick / 100) * plotH;
          return (
            <g key={tick}>
              <line
                x1={padLeft}
                y1={y}
                x2={width - padRight}
                y2={y}
                stroke="#e2e8f0"
                strokeDasharray={tick === 0 ? undefined : "4 4"}
              />
              <text
                x={padLeft - 8}
                y={y + 4}
                textAnchor="end"
                className="results-axis-text"
              >
                {tick}%
              </text>
            </g>
          );
        })}

        {areaPath && <path d={areaPath} fill="url(#trendAreaGrad)" />}
        {linePath && (
          <path
            d={linePath}
            fill="none"
            stroke="#4f46e5"
            strokeWidth="2.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        )}

        {coords.map(({ x, y, val, hasVal, pt }) => (
          <g key={`${pt.from}-${pt.to}`}>
            <circle
              cx={x}
              cy={y}
              r={hasVal ? 5 : 4}
              fill={hasVal ? "#16a34a" : "#cbd5e1"}
              stroke="#fff"
              strokeWidth="2"
            />
            <text
              x={x}
              y={y - 10}
              textAnchor="middle"
              className="results-point-val"
            >
              {hasVal ? `${val}%` : "—"}
            </text>
            <text
              x={x}
              y={padTop + plotH + 18}
              textAnchor="middle"
              className="results-axis-label"
            >
              {pt.from.slice(5)}
            </text>
            <text
              x={x}
              y={padTop + plotH + 33}
              textAnchor="middle"
              className="results-axis-sub"
            >
              {pt.attemptCount} lượt
            </text>
          </g>
        ))}
      </svg>
    </div>
  );
}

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

  const totals = overview.data?.totals;
  const wrongCount = totals
    ? Math.max(0, totals.questionCount - totals.correctCount)
    : 0;

  return (
    <div className="results-stats-stack">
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

      {parts.data && parts.data.items.length > 0 && (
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
