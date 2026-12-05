export interface PickedRange {
  range?: { from: string; to: string };
  error?: string;
}

/** Cùng luật với backend: đủ cả hai đầu, không ở tương lai, tối đa 366 ngày. */
export function dateRange(
  from: string,
  to: string,
  today: string
): PickedRange {
  if (!from && !to) return {};
  if (!from || !to) return { error: "Chọn cả ngày bắt đầu và ngày kết thúc." };
  const valid = (day: string) => /^\d{4}-\d{2}-\d{2}$/.test(day);
  const days =
    valid(from) && valid(to)
      ? (Date.parse(to) - Date.parse(from)) / 86_400_000
      : NaN;
  if (!(days >= 0))
    return {
      error:
        "Khoảng ngày không hợp lệ: ngày kết thúc phải từ ngày bắt đầu trở đi.",
    };
  if (to > today) return { error: "Không chọn được ngày trong tương lai." };
  if (days > 365) return { error: "Khoảng ngày tối đa 366 ngày." };
  return { range: { from, to } };
}
