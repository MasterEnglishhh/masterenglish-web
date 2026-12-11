"use client";

import { ErrorState } from "@/components/shared/error-state";
import {
  MIXED_MAX_TOPICS,
  MIXED_MIN_TOPICS,
  type useMixedPractice,
} from "../hooks/use-mixed-practice";

/** Thanh bắt đầu luyện trộn; chủ điểm được đánh dấu ngay trên thẻ chủ điểm. */
export function MixedPracticeLauncher({
  mixed,
}: {
  mixed: ReturnType<typeof useMixedPractice>;
}) {
  const {
    topicIds,
    count,
    setCount,
    start,
    clear,
    locked,
    pending,
    retrying,
    failure,
  } = mixed;
  return (
    <section className="glass-card study-card grammar-mixed-practice">
      <h2>Luyện trộn nhiều chủ điểm</h2>
      <p>
        Đánh dấu từ {MIXED_MIN_TOPICS} đến {MIXED_MAX_TOPICS} chủ điểm bên dưới.{" "}
        <span aria-live="polite">Đã chọn: {topicIds.length}.</span>
      </p>
      <form className="study-form" onSubmit={start}>
        <label>
          Số câu
          <input
            type="number"
            min={1}
            max={100}
            value={count}
            disabled={locked}
            onChange={(event) => setCount(Number(event.target.value))}
            required
          />
        </label>
        <button
          className="btn-primary"
          type="submit"
          disabled={pending || topicIds.length < MIXED_MIN_TOPICS}
        >
          {pending
            ? "Đang mở lượt..."
            : retrying
              ? "Thử lại lượt vừa mở"
              : "Luyện trộn"}
        </button>
        {topicIds.length > 0 && (
          <button
            className="btn-ghost"
            type="button"
            disabled={locked}
            onClick={clear}
          >
            Bỏ chọn
          </button>
        )}
      </form>
      {failure && <ErrorState message={failure} variant="inline" />}
    </section>
  );
}
