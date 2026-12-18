"use client";

import { useCallback, useEffect, useState } from "react";
import type { PageResponse } from "@/lib/http/http";
import {
  fetchAdminVoiceReviews,
  gradeAdminVoiceReview,
} from "./voice-reviews.api";
import type {
  AdminVoiceStatus,
  AdminVoiceSubmissionView,
  GradeDecision,
} from "./voice-reviews.model";

export function useVoiceReviews(enabled: boolean) {
  const [status, setStatus] = useState<AdminVoiceStatus | "ALL">("PENDING");
  const [searchDraft, setSearchDraft] = useState("");
  const [query, setQuery] = useState("");
  const [page, setPage] = useState(1);
  const [reloadTick, setReloadTick] = useState(0);
  const [data, setData] =
    useState<PageResponse<AdminVoiceSubmissionView> | null>(null);
  const [loading, setLoading] = useState(enabled);
  const [error, setError] = useState<string | null>(null);

  const reload = useCallback(() => {
    setLoading(true);
    setError(null);
    setReloadTick((t) => t + 1);
  }, []);

  useEffect(() => {
    if (!enabled) return;
    const controller = new AbortController();
    void fetchAdminVoiceReviews(
      { status, q: query, page: page - 1, size: 15 },
      controller.signal
    ).then((res) => {
      if (controller.signal.aborted) return;
      setLoading(false);
      if (!res.ok) {
        setError(res.error.message);
        return;
      }
      setData(res.data);
    });
    return () => controller.abort();
  }, [enabled, page, query, reloadTick, status]);

  const changeStatus = useCallback((next: AdminVoiceStatus | "ALL") => {
    setLoading(true);
    setError(null);
    setStatus(next);
    setPage(1);
    setReloadTick((t) => t + 1);
  }, []);

  const submitSearch = useCallback(() => {
    setLoading(true);
    setError(null);
    setQuery(searchDraft.trim());
    setPage(1);
    setReloadTick((t) => t + 1);
  }, [searchDraft]);

  const grade = useCallback(
    async (input: {
      id: string;
      decision: GradeDecision;
      feedbackNote: string;
      expectedUpdatedAt: string;
    }) => {
      const res = await gradeAdminVoiceReview(input);
      if (res.ok) {
        reload();
      }
      return res;
    },
    [reload]
  );

  return {
    status,
    searchDraft,
    setSearchDraft,
    page,
    setPage,
    data,
    loading,
    error,
    reload,
    changeStatus,
    submitSearch,
    grade,
  };
}
