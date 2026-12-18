"use client";

import { useCallback, useEffect, useState } from "react";

/** Quản lý danh sách câu gắn cờ cho một bài luyện và đồng bộ vào sessionStorage. */
export function useFlaggedQuestions(attemptId: string) {
  const flagStorageKey = `exam-flags:${attemptId}`;
  const [flagged, setFlagged] = useState<Set<string>>(() => new Set());

  useEffect(() => {
    try {
      const raw = window.sessionStorage.getItem(flagStorageKey);
      const parsed = raw ? JSON.parse(raw) : [];
      // eslint-disable-next-line react-hooks/set-state-in-effect -- khôi phục danh sách gắn cờ từ sessionStorage sau hydrate
      setFlagged(
        Array.isArray(parsed)
          ? new Set(parsed.filter((v): v is string => typeof v === "string"))
          : new Set()
      );
    } catch {
      setFlagged(new Set());
    }
  }, [flagStorageKey]);

  const toggleFlag = useCallback(
    (snapshotId: string) => {
      setFlagged((prev) => {
        const next = new Set(prev);
        if (next.has(snapshotId)) next.delete(snapshotId);
        else next.add(snapshotId);
        try {
          window.sessionStorage.setItem(
            flagStorageKey,
            JSON.stringify([...next])
          );
        } catch {
          // Bỏ qua lỗi hạn mức sessionStorage khi người dùng duyệt ở chế độ riêng tư.
        }
        return next;
      });
    },
    [flagStorageKey]
  );

  return { flagged, toggleFlag };
}
