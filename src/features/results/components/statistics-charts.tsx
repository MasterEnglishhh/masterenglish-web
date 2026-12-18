"use client";

export function AccuracyGauge({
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
    <div className="rounded-card-md border-border-subtle flex flex-col items-center justify-center gap-2 border bg-[var(--glass-bg-solid)] p-4">
      <svg
        viewBox="0 0 160 95"
        className="h-[110px] w-[170px] overflow-visible"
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
        <text
          x="80"
          y="56"
          textAnchor="middle"
          className="fill-text-muted text-[0.78rem] font-bold"
        >
          Độ chính xác
        </text>
        <text
          x="80"
          y="82"
          textAnchor="middle"
          className="fill-ink text-[1.8rem] font-black"
        >
          {insufficientData || percent === null ? "—" : `${safePercent}%`}
        </text>
      </svg>
      <span className="text-text-muted m-0 text-[0.9rem]">
        {insufficientData || percent === null
          ? "Làm thêm bài để tính tỷ lệ chính xác"
          : safePercent >= 70
            ? "Kết quả rất tốt, hãy tiếp tục phát huy"
            : "Tiếp tục luyện thêm để nâng cao tỷ lệ đúng"}
      </span>
    </div>
  );
}

export function TrendLineChart({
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
    <div className="w-full overflow-x-auto">
      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="rounded-card-md border-border-subtle block h-auto w-full min-w-[480px] border bg-[var(--glass-bg-solid)] px-2 pt-3 pb-1"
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
                className="fill-text-muted text-[11px] font-semibold"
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
              className="fill-ink text-[11.5px] font-extrabold"
            >
              {hasVal ? `${val}%` : "—"}
            </text>
            <text
              x={x}
              y={padTop + plotH + 18}
              textAnchor="middle"
              className="fill-ink text-[11.5px] font-extrabold"
            >
              {pt.from.slice(5)}
            </text>
            <text
              x={x}
              y={padTop + plotH + 33}
              textAnchor="middle"
              className="fill-text-muted text-[10.5px]"
            >
              {pt.attemptCount} lượt
            </text>
          </g>
        ))}
      </svg>
    </div>
  );
}
