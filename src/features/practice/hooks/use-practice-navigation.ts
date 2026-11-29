"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";

const HISTORY_BACK = "__HISTORY_BACK__";

interface NavigateEventLike extends Event {
  navigationType?: string;
  cancelable: boolean;
  destination?: {
    url?: string;
    key?: string;
  };
}

interface NavigationLike {
  addEventListener: (
    type: string,
    listener: (event: NavigateEventLike) => void
  ) => void;
  removeEventListener: (
    type: string,
    listener: (event: NavigateEventLike) => void
  ) => void;
  entries?: () => { key?: string }[];
  traverseTo?: (key: string) => {
    committed?: Promise<unknown>;
    finished?: Promise<unknown>;
  };
}

function getNavigation(): NavigationLike | undefined {
  if (typeof window === "undefined") return undefined;
  const nav = (window as unknown as { navigation?: NavigationLike }).navigation;
  return nav && typeof nav.addEventListener === "function" ? nav : undefined;
}

function readLocation() {
  const loc = typeof window !== "undefined" ? window.location : undefined;
  if (!loc) return { route: "", url: "" };
  if (loc.href) {
    const parsed = new URL(loc.href);
    const route = parsed.pathname + parsed.search;
    return { route, url: route + parsed.hash };
  }
  const route = (loc.pathname ?? "") + (loc.search ?? "");
  return { route, url: route + (loc.hash ?? "") };
}

export function usePracticeNavigation(dirty: boolean) {
  const router = useRouter();
  const [destination, setDestination] = useState<string | null>(null);
  const bypassRef = useRef(false);
  const pendingTraverseKeyRef = useRef<string | null>(null);
  const savedRouteRef = useRef("");
  const savedUrlRef = useRef("");
  const savedStateRef = useRef<unknown>(null);
  useEffect(() => {
    bypassRef.current = false;
    pendingTraverseKeyRef.current = null;
    if (!dirty) return;
    const syncSavedLocation = () => {
      const { route, url } = readLocation();
      savedRouteRef.current = route;
      savedUrlRef.current = url;
      if (window.history?.state != null) {
        savedStateRef.current = window.history.state;
      }
    };
    savedStateRef.current = window.history?.state ?? null;
    syncSavedLocation();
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
    const onNavigate = (event: NavigateEventLike) => {
      if (event.navigationType !== "traverse" || !event.cancelable) return;
      const destUrl = event.destination?.url;
      if (destUrl) {
        const parsed = new URL(destUrl, window.location.href);
        if (parsed.pathname + parsed.search === savedRouteRef.current) return;
      }
      if (bypassRef.current) {
        bypassRef.current = false;
        return;
      }
      event.preventDefault();
      pendingTraverseKeyRef.current = event.destination?.key ?? null;
      setDestination(HISTORY_BACK);
    };
    const onPopState = (event: PopStateEvent) => {
      if (bypassRef.current) {
        bypassRef.current = false;
        return;
      }
      if (readLocation().route === savedRouteRef.current) {
        syncSavedLocation();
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
    const onHashChange = () => {
      syncSavedLocation();
    };
    const nav = getNavigation();
    // Bắt cả liên kết trong bài lẫn Back/Forward trước handler của Next Router.
    window.addEventListener("click", prevent, { capture: true });
    window.addEventListener("hashchange", onHashChange);
    if (nav) {
      nav.addEventListener("navigate", onNavigate);
    } else {
      window.addEventListener("popstate", onPopState, { capture: true });
    }
    return () => {
      bypassRef.current = false;
      pendingTraverseKeyRef.current = null;
      window.removeEventListener("click", prevent, { capture: true });
      window.removeEventListener("hashchange", onHashChange);
      if (nav) {
        nav.removeEventListener("navigate", onNavigate);
      } else {
        window.removeEventListener("popstate", onPopState, { capture: true });
      }
    };
  }, [dirty]);
  return {
    destination,
    stay: () => {
      bypassRef.current = false;
      pendingTraverseKeyRef.current = null;
      setDestination(null);
    },
    leave: () => {
      if (destination === HISTORY_BACK) {
        const traverseKey = pendingTraverseKeyRef.current;
        pendingTraverseKeyRef.current = null;
        setDestination(null);
        const nav = getNavigation();
        if (
          nav?.traverseTo &&
          traverseKey &&
          nav.entries?.().some((entry) => entry.key === traverseKey)
        ) {
          bypassRef.current = true;
          const result = nav.traverseTo(traverseKey);
          result?.committed?.catch?.(() => {});
          result?.finished?.catch?.(() => {});
          return;
        }
        if (typeof window !== "undefined" && window.history?.back) {
          bypassRef.current = true;
          window.history.back();
        }
        return;
      }
      bypassRef.current = false;
      pendingTraverseKeyRef.current = null;
      if (destination) router.push(destination);
      setDestination(null);
    },
  };
}
