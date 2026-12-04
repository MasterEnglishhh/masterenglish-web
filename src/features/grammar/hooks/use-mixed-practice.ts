"use client";

import { useState, type FormEvent } from "react";
import { useStartAttempt } from "@/features/practice";

/** Giới hạn của backend cho nguồn MIXED_GRAMMAR. */
export const MIXED_MIN_TOPICS = 2;
export const MIXED_MAX_TOPICS = 10;

export function useMixedPractice() {
  const [topicIds, setTopicIds] = useState<string[]>([]);
  const [count, setCount] = useState(10);
  const launch = useStartAttempt();
  // Đang gửi hoặc chờ thử lại: giữ nguyên lựa chọn để khớp yêu cầu đã gửi.
  const locked = launch.pending || launch.hasRetry;
  function toggle(id: string) {
    if (locked) return;
    setTopicIds((current) =>
      current.includes(id)
        ? current.filter((other) => other !== id)
        : current.length < MIXED_MAX_TOPICS
          ? [...current, id]
          : current
    );
  }
  async function start(event: FormEvent) {
    event.preventDefault();
    if (
      topicIds.length < MIXED_MIN_TOPICS ||
      !Number.isInteger(count) ||
      count < 1 ||
      count > 100
    )
      return;
    await launch.start({
      source: { type: "MIXED_GRAMMAR", topicIds },
      questionCount: count,
      mode: "PRACTICE",
    });
  }
  return {
    topicIds,
    toggle,
    clear: () => {
      if (!locked) setTopicIds([]);
    },
    count,
    setCount,
    start,
    locked,
    pending: launch.pending,
    retrying: launch.hasRetry,
    failure: launch.failure,
  };
}
