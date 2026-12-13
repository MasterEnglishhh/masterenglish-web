"use client";

import { ErrorState } from "@/components/shared/error-state";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/forms/input";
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
    <section className="glass-card study-card p-[24px] min-w-0 wrap-anywhere [&_h2]:[margin-top:0] [&_h2]:font-black [&_h3]:[margin-top:0] [&_h3]:font-black [&_p]:[color:var(--text-muted)] [&_p]:[line-height:1.6] [@media(max-width:700px)]:p-[20px] grammar-mixed-practice">
      <h2>Luyện trộn nhiều chủ điểm</h2>
      <p>
        Đánh dấu từ {MIXED_MIN_TOPICS} đến {MIXED_MAX_TOPICS} chủ điểm bên dưới.{" "}
        <span aria-live="polite">Đã chọn: {topicIds.length}.</span>
      </p>
      <form className="study-form" onSubmit={start}>
        <label>
          Số câu
          <Input
            type="number"
            min={1}
            max={100}
            value={count}
            disabled={locked}
            onChange={(event) => setCount(Number(event.target.value))}
            required
          />
        </label>
        <Button
          variant="primary"
          type="submit"
          disabled={pending || topicIds.length < MIXED_MIN_TOPICS}
        >
          {pending
            ? "Đang mở lượt..."
            : retrying
              ? "Thử lại lượt vừa mở"
              : "Luyện trộn"}
        </Button>
        {topicIds.length > 0 && (
          <Button
            variant="ghost"
            disabled={locked}
            onClick={clear}
          >
            Bỏ chọn
          </Button>
        )}
      </form>
      {failure && <ErrorState message={failure} variant="inline" />}
    </section>
  );
}
