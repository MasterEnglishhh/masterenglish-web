"use client";

import { useCallback, useState, useSyncExternalStore } from "react";

/** Điều phối mở/đóng phiếu trả lời theo breakpoint desktop (>= 1024px) và giữ focus nút bật. */
export function useResponsiveSheet() {
  const [sheetOverride, setSheetOverride] = useState<boolean | null>(null);
  const isDesktop = useSyncExternalStore(
    (onStoreChange) => {
      const mq = window.matchMedia("(min-width: 1024px)");
      mq.addEventListener("change", onStoreChange);
      return () => mq.removeEventListener("change", onStoreChange);
    },
    () => window.innerWidth >= 1024,
    () => false,
  );

  const sheetOpen = sheetOverride ?? isDesktop;

  const setSheetOpen = useCallback(
    (next: boolean | ((prev: boolean) => boolean)) => {
      setSheetOverride((prev) =>
        typeof next === "function" ? next(prev ?? isDesktop) : next,
      );
    },
    [isDesktop],
  );

  const closeSheet = useCallback((restoreToggleFocus = false) => {
    setSheetOverride(false);
    if (restoreToggleFocus) {
      document.getElementById("exam-sheet-toggle")?.focus();
    }
  }, []);

  return { sheetOpen, setSheetOpen, closeSheet };
}
