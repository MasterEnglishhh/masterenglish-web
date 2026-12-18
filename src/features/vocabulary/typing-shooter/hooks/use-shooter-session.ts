"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  fetchTypingSessionSummary,
  startTypingSession,
  type TypingSessionSummaryDto,
} from "../api/typing-shooter.api";
import { submitShooterSummary } from "./use-typing-shooter-keys";
import type {
  ShooterDifficulty,
  ShooterMode,
  ShooterSessionSummary,
} from "../model/typing-shooter";
export type ShooterSaveState = "IDLE" | "SAVING" | "SAVED" | "ERROR";

export function useShooterSession() {
  const [summary, setSummary] = useState<ShooterSessionSummary | null>(null);
  const [record, setRecord] = useState<TypingSessionSummaryDto | null>(null);
  const [previousRecord, setPreviousRecord] =
    useState<TypingSessionSummaryDto | null>(null);
  const [saveState, setSaveState] = useState<ShooterSaveState>("IDLE");
  const [saveError, setSaveError] = useState<string | null>(null);
  const [canRetrySave, setCanRetrySave] = useState(false);
  const sessionIdRef = useRef<string | null>(null);
  const startPromiseRef = useRef<Promise<void> | null>(null);
  const startErrorRef = useRef<string | null>(null);
  const hasDeckRef = useRef(false);
  const pendingSummaryRef = useRef<ShooterSessionSummary | null>(null);
  const runIdRef = useRef(0);
  const recordRef = useRef<TypingSessionSummaryDto | null>(null);

  useEffect(() => {
    recordRef.current = record;
  }, [record]);

  useEffect(() => {
    let active = true;
    void fetchTypingSessionSummary().then((res) => {
      if (active && res.ok) setRecord(res.data);
    });
    return () => {
      active = false;
    };
  }, []);

  const persistSummary = useCallback(
    async (finalSummary: ShooterSessionSummary, runId: number) => {
      if (!hasDeckRef.current) {
        setSaveState("IDLE");
        setSaveError(null);
        setCanRetrySave(false);
        return;
      }

      setSaveState("SAVING");
      setSaveError(null);
      setCanRetrySave(false);

      if (!sessionIdRef.current && startPromiseRef.current) {
        await startPromiseRef.current;
        if (runIdRef.current !== runId) return;
      }

      const sid = sessionIdRef.current;
      if (!sid) {
        setSaveState("ERROR");
        setCanRetrySave(false);
        setSaveError(
          startErrorRef.current ??
            "Không thể kết nối máy chủ khi bắt đầu ván nên kết quả ván này chưa được lưu."
        );
        return;
      }

      const res = await submitShooterSummary(sid, finalSummary);
      if (runIdRef.current !== runId) return;

      if (res.kind === "saved") {
        sessionIdRef.current = null;
        pendingSummaryRef.current = null;
        setSaveState("SAVED");
        setSaveError(null);
        setCanRetrySave(false);
        if (res.score !== null) {
          const savedScore = res.score;
          setSummary((prev) => (prev ? { ...prev, score: savedScore } : prev));
        }
        void fetchTypingSessionSummary().then((sumRes) => {
          if (runIdRef.current === runId && sumRes.ok) setRecord(sumRes.data);
        });
        return;
      }

      pendingSummaryRef.current = finalSummary;
      setSaveState("ERROR");
      setCanRetrySave(true);
      setSaveError(res.message);
    },
    []
  );

  const retrySaveSummary = useCallback(() => {
    const pending = pendingSummaryRef.current;
    if (!pending) return;
    void persistSummary(pending, runIdRef.current);
  }, [persistSummary]);

  const beginRun = useCallback(
    (mode: ShooterMode, difficulty: ShooterDifficulty, deckId?: string) => {
      const runId = ++runIdRef.current;
      sessionIdRef.current = null;
      startPromiseRef.current = null;
      startErrorRef.current = null;
      pendingSummaryRef.current = null;
      hasDeckRef.current = Boolean(deckId);
      setSaveState("IDLE");
      setSaveError(null);
      setCanRetrySave(false);
      setPreviousRecord(recordRef.current);
      if (deckId) {
        startPromiseRef.current = startTypingSession({
          deckId,
          mode,
          difficulty,
        })
          .then((res) => {
            if (runIdRef.current !== runId) return;
            if (res.ok) {
              sessionIdRef.current = res.data.sessionId;
              startErrorRef.current = null;
            } else {
              startErrorRef.current = res.error.message;
            }
          })
          .finally(() => {
            if (runIdRef.current === runId) {
              startPromiseRef.current = null;
            }
          });
      }
    },
    []
  );
  const resetRun = useCallback(() => {
    runIdRef.current += 1;
    sessionIdRef.current = null;
    startPromiseRef.current = null;
    startErrorRef.current = null;
    pendingSummaryRef.current = null;
    hasDeckRef.current = false;
    setSaveState("IDLE");
    setSaveError(null);
    setCanRetrySave(false);
  }, []);
  return {
    record,
    previousRecord,
    saveState,
    saveError,
    canRetrySave,
    retrySaveSummary,
    persistSummary,
    beginRun,
    resetRun,
    runIdRef,
    pendingSummaryRef,
    summary,
    setSummary,
  };
}
