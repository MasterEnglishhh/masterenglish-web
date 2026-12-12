"use client";

import { useCallback, useState } from "react";
import { useCountdownClock } from "./use-countdown-clock";

/** Theo dõi cooldown theo khóa (`send`, `verify`, `resend`, `login`) dựa trên `Retry-After` hoặc hạn OTP. */
export function useCooldown(keepTicking = false) {
  const [deadlines, setDeadlines] = useState<Record<string, number>>({});
  const maxDeadline = Math.max(0, ...Object.values(deadlines));
  const { remaining, syncNow } = useCountdownClock(keepTicking, maxDeadline);

  const blockFor = useCallback(
    (key: string, seconds?: number) => {
      if (!seconds || seconds <= 0) return;
      const until = syncNow() + seconds * 1000;
      setDeadlines((previous) => ({ ...previous, [key]: until }));
    },
    [syncNow],
  );

  const secondsLeft = (...keys: string[]) =>
    remaining(Math.max(0, ...keys.map((key) => deadlines[key] ?? 0)));

  const secondsUntil = (timestampMs: number) => remaining(timestampMs);

  return { blockFor, secondsLeft, secondsUntil, syncNow };
}
