"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";

const HISTORY_BACK = "__HISTORY_BACK__";

function currentRelativeUrl() {
  const loc = typeof window !== "undefined" ? window.location : undefined;
  if (!loc) return "";
  if (loc.href) {
    const url = new URL(loc.href);
    return url.pathname + url.search + url.hash;
  }
  return (loc.pathname ?? "") + (loc.search ?? "") + (loc.hash ?? "");
}

export function usePracticeNavigation(dirty: boolean) {
  const router = useRouter();
  const [destination, setDestination] = useState<string | null>(null);
  const bypassRef = useRef(false);
  const savedUrlRef = useRef("");
  const savedStateRef = useRef<unknown>(null);
  useEffect(() => {
    bypassRef.current = false;
    if (!dirty) return;
    savedUrlRef.current = currentRelativeUrl();
    savedStateRef.current = window.history?.state ?? null;
    const prevent = (event: MouseEvent) => {
      if (
        event.defaultPrevented ||
        event.button !== 0 ||
        event.ctrlKey ||
        event.metaKey ||
        event.shiftKey ||
        event.altKey
      )
        return;
      const anchor = (event.target as Element | null)?.closest?.("a[href]");
      if (
        !(anchor instanceof HTMLAnchorElement) ||
        (anchor.target && anchor.target !== "_self") ||
        anchor.hasAttribute("download")
      )
        return;
      const current = new URL(window.location.href);
      const next = new URL(anchor.href);
      if (
        next.origin !== current.origin ||
        (next.pathname === current.pathname && next.search === current.search)
      )
        return;
      event.preventDefault();
      event.stopPropagation();
      setDestination(next.pathname + next.search + next.hash);
    };
    const onPopState = (event: PopStateEvent) => {
      if (bypassRef.current) {
        bypassRef.current = false;
        return;
      }
      event.stopImmediatePropagation?.();
      window.history?.pushState?.(
        savedStateRef.current,
        "",
        savedUrlRef.current
      );
      setDestination(HISTORY_BACK);
    };
    // Bắt cả liên kết trong bài lẫn Back/Forward trước handler của Next Router.
    window.addEventListener("click", prevent, { capture: true });
    window.addEventListener("popstate", onPopState, { capture: true });
    return () => {
      bypassRef.current = false;
      window.removeEventListener("click", prevent, { capture: true });
      window.removeEventListener("popstate", onPopState, { capture: true });
    };
  }, [dirty]);
  return {
    destination,
    stay: () => {
      bypassRef.current = false;
      setDestination(null);
    },
    leave: () => {
      if (destination === HISTORY_BACK) {
        setDestination(null);
        if (typeof window !== "undefined" && window.history?.back) {
          bypassRef.current = true;
          window.history.back();
        }
        return;
      }
      bypassRef.current = false;
      if (destination) router.push(destination);
      setDestination(null);
    },
  };
}
