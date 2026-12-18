"use client";

import { useEffect, useState } from "react";
import { fetchMediaTicket } from "@/lib/media-ticket";

interface TicketState {
  key: string;
  url: string | null;
  failed: boolean;
}

export function useMediaTicket(mediaUrl: string | null, revision = 0) {
  const requestKey = mediaUrl ? `${mediaUrl}::${revision}` : null;
  const [state, setState] = useState<TicketState | null>(null);

  useEffect(() => {
    if (!mediaUrl || !requestKey) return;
    const controller = new AbortController();
    void fetchMediaTicket(mediaUrl, controller.signal).then((outcome) => {
      if (controller.signal.aborted) return;
      if (outcome.ok) {
        setState({ key: requestKey, url: outcome.data.url, failed: false });
      } else {
        setState({ key: requestKey, url: null, failed: true });
      }
    });
    return () => controller.abort();
  }, [mediaUrl, requestKey]);

  const current = requestKey && state?.key === requestKey ? state : null;
  return {
    url: current?.url ?? null,
    loading: Boolean(requestKey && current === null),
    failed: current?.failed ?? false,
  };
}
