"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { apiErrorMessage } from "../../../lib/http/http";
import { TypingShooterAudio } from "../lib/typing-shooter-audio";
import {
  fetchTypingSessionSummary,
  startTypingSession,
  type TypingSessionSummaryDto,
} from "../lib/typing-shooter-client";
import { TypingShooterEngine } from "../lib/typing-shooter-engine";
import { shuffleArray } from "../lib/typing-shooter-utils";
import {
  createShooterCallbacks,
  INITIAL_SHOOTER_HUD,
  processShooterKeyDown,
  submitShooterSummary,
  VIETNAMESE_CHAR_RE,
  type VisualEffectsBridge,
} from "./use-typing-shooter-keys";
import type {
  ShooterDifficulty,
  ShooterHudSnapshot,
  ShooterMode,
  ShooterPhase,
  ShooterSessionSummary,
  ShooterThemeId,
  ShooterWordItem,
} from "../types/typing-shooter";

export type { VisualEffectsBridge };

export type ShooterSaveState = "IDLE" | "SAVING" | "SAVED" | "ERROR";

export function useTypingShooter(vfxBridge?: VisualEffectsBridge) {
  const engineRef = useRef<TypingShooterEngine | null>(null);
  const audioRef = useRef<TypingShooterAudio | null>(null);
  const vfxRef = useRef<VisualEffectsBridge | undefined>(vfxBridge);

  useEffect(() => {
    vfxRef.current = vfxBridge;
  }, [vfxBridge]);

  const [phase, setPhase] = useState<ShooterPhase>("LOBBY");
  const [hud, setHud] = useState<ShooterHudSnapshot>(INITIAL_SHOOTER_HUD);
  const [summary, setSummary] = useState<ShooterSessionSummary | null>(null);
  const [record, setRecord] = useState<TypingSessionSummaryDto | null>(null);
  const [previousRecord, setPreviousRecord] = useState<TypingSessionSummaryDto | null>(null);
  const [sfxEnabled, setSfxEnabled] = useState(true);
  const [voiceEnabled, setVoiceEnabled] = useState(true);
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

  useEffect(() => {
    const audio = new TypingShooterAudio();
    audioRef.current = audio;
    return () => {
      audio.dispose();
      audioRef.current = null;
    };
  }, []);

  useEffect(() => {
    audioRef.current?.setSfxEnabled(sfxEnabled);
  }, [sfxEnabled]);

  useEffect(() => {
    audioRef.current?.setVoiceEnabled(voiceEnabled);
  }, [voiceEnabled]);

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
            "Không thể kết nối máy chủ khi bắt đầu ván nên kết quả ván này chưa được lưu.",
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
    [],
  );

  const retrySaveSummary = useCallback(() => {
    const pending = pendingSummaryRef.current;
    if (!pending) return;
    void persistSummary(pending, runIdRef.current);
  }, [persistSummary]);

  const startSession = useCallback(
    (
      words: ShooterWordItem[],
      mode: ShooterMode,
      difficulty: ShooterDifficulty,
      deckId?: string,
      arenaWidth = 860,
      arenaHeight = 520,
    ) => {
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
        startPromiseRef.current = startTypingSession({ deckId, mode, difficulty })
          .then((res) => {
            if (runIdRef.current !== runId) return;
            if (res.ok) {
              sessionIdRef.current = res.data.sessionId;
              startErrorRef.current = null;
            } else {
              startErrorRef.current =
                res.reason === "http" && res.problem?.detail
                  ? res.problem.detail
                  : apiErrorMessage(res);
            }
          })
          .finally(() => {
            if (runIdRef.current === runId) {
              startPromiseRef.current = null;
            }
          });
      }
      const shuffledWords = shuffleArray(words);
      const engine = new TypingShooterEngine({
        mode,
        difficulty,
        words: shuffledWords,
        arenaWidth,
        arenaHeight,
        countdownMs: 2400,
        callbacks: createShooterCallbacks(audioRef, vfxRef),
      });

      engine.start();
      engineRef.current = engine;
      audioRef.current?.playCountdownTick(false);
      setSummary(null);
      setPhase("PLAYING");
      setHud(engine.getHudSnapshot());
    },
    [],
  );

  const pauseSession = useCallback(() => {
    const engine = engineRef.current;
    if (!engine) return;
    engine.pause();
    setPhase(engine.phase);
    setHud(engine.getHudSnapshot());
  }, []);

  const resumeSession = useCallback(() => {
    const engine = engineRef.current;
    if (!engine) return;
    engine.resume();
    setPhase(engine.phase);
    setHud(engine.getHudSnapshot());
  }, []);

  const returnToLobby = useCallback(() => {
    runIdRef.current += 1;
    engineRef.current = null;
    sessionIdRef.current = null;
    startPromiseRef.current = null;
    startErrorRef.current = null;
    pendingSummaryRef.current = null;
    hasDeckRef.current = false;
    setSaveState("IDLE");
    setSaveError(null);
    setCanRetrySave(false);
    setPhase("LOBBY");
    setSummary(null);
    setHud(INITIAL_SHOOTER_HUD);
  }, []);

  // Vòng lặp 60FPS tách biệt khỏi React state; chỉ sync HUD mỗi 120ms hoặc khi kết thúc
  useEffect(() => {
    if (phase !== "PLAYING") return;

    let rafId = 0;
    let lastTime = performance.now();
    let lastHudSync = 0;
    let lastCountdownStep = engineRef.current
      ? Math.ceil(engineRef.current.countdownRemainingMs / 800)
      : 0;

    const tick = (now: number) => {
      const engine = engineRef.current;
      if (!engine || engine.phase !== "PLAYING") return;

      const dt = now - lastTime;
      lastTime = now;
      engine.update(dt);

      const countdownStep = Math.ceil(engine.countdownRemainingMs / 800);
      if (countdownStep !== lastCountdownStep) {
        lastCountdownStep = countdownStep;
        if (countdownStep > 0) audioRef.current?.playCountdownTick(false);
        else audioRef.current?.playCountdownTick(true);
        setHud(engine.getHudSnapshot());
      }

      if (engine.phase !== "PLAYING") {
        setPhase(engine.phase);
        setHud(engine.getHudSnapshot());
        if (engine.phase === "SUMMARY") {
          audioRef.current?.playGameOver();
          const finalSummary = engine.getSummary();
          setSummary(finalSummary);
          pendingSummaryRef.current = finalSummary;
          void persistSummary(finalSummary, runIdRef.current);
        }
        return;
      }

      if (now - lastHudSync >= 120) {
        lastHudSync = now;
        setHud(engine.getHudSnapshot());
      }

      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [phase, persistSummary]);

  // Tự động Pause khi chuyển tab
  useEffect(() => {
    const onVisibility = () => {
      if (document.hidden && engineRef.current?.phase === "PLAYING") {
        pauseSession();
      }
    };
    document.addEventListener("visibilitychange", onVisibility);
    return () => document.removeEventListener("visibilitychange", onVisibility);
  }, [pauseSession]);

  // Bắt phím toàn cục khi đang PLAYING + phát hiện IME tiếng Việt
  useEffect(() => {
    if (phase === "PAUSED") {
      const onPausedKeyDown = (e: KeyboardEvent) => {
        if (
          e.key === "Enter" &&
          e.target instanceof HTMLElement &&
          e.target.closest("button,a")
        ) {
          return;
        }
        if (e.key === "Escape" || e.key === "Enter") {
          e.preventDefault();
          resumeSession();
        }
      };
      window.addEventListener("keydown", onPausedKeyDown);
      return () => window.removeEventListener("keydown", onPausedKeyDown);
    }

    if (phase !== "PLAYING") return;

    const onKeyDown = (e: KeyboardEvent) => {
      const engine = engineRef.current;
      if (!engine || engine.phase !== "PLAYING") return;
      processShooterKeyDown(e, engine, audioRef.current, pauseSession, setHud);
    };

    const onCompositionStart = () => {
      if (engineRef.current) {
        engineRef.current.imeWarning = true;
        setHud(engineRef.current.getHudSnapshot());
      }
    };

    window.addEventListener("keydown", onKeyDown, true);
    window.addEventListener("compositionstart", onCompositionStart);
    return () => {
      window.removeEventListener("keydown", onKeyDown, true);
      window.removeEventListener("compositionstart", onCompositionStart);
    };
  }, [phase, pauseSession, resumeSession]);

  const handleTextInput = useCallback((rawText: string) => {
    const engine = engineRef.current;
    if (!engine || engine.phase !== "PLAYING" || !rawText) return;
    for (const ch of rawText) {
      if (VIETNAMESE_CHAR_RE.test(ch)) {
        engine.imeWarning = true;
      } else {
        engine.imeWarning = false;
        engine.handleKey(ch);
      }
    }
    setHud(engine.getHudSnapshot());
  }, []);

  return {
    engineRef,
    phase,
    hud,
    summary,
    record,
    previousRecord,
    saveState,
    saveError,
    canRetrySave,
    sfxEnabled,
    setSfxEnabled,
    voiceEnabled,
    setVoiceEnabled,
    startSession,
    pauseSession,
    resumeSession,
    returnToLobby,
    retrySaveSummary,
    handleTextInput,
    setAudioTheme: (themeId: ShooterThemeId) => audioRef.current?.setTheme(themeId),
    playPronunciation: (url: string | null) => audioRef.current?.playPronunciation(url),
  };
}
