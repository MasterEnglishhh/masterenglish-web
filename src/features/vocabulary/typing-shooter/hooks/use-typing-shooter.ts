"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { TypingShooterAudio } from "../audio/typing-shooter-audio";
import { TypingShooterEngine } from "../engine/typing-shooter-engine";
import { shuffleArray } from "../engine/typing-shooter-utils";
import {
  createShooterCallbacks,
  INITIAL_SHOOTER_HUD,
  processShooterKeyDown,
  VIETNAMESE_CHAR_RE,
  type VisualEffectsBridge,
} from "./use-typing-shooter-keys";
import type {
  ShooterDifficulty,
  ShooterHudSnapshot,
  ShooterMode,
  ShooterPhase,
  ShooterThemeId,
  ShooterWordItem,
} from "../model/typing-shooter";

export type { VisualEffectsBridge };

import { useShooterSession } from "./use-shooter-session";

export type { ShooterSaveState } from "./use-shooter-session";
export function useTypingShooter(vfxBridge?: VisualEffectsBridge) {
  const engineRef = useRef<TypingShooterEngine | null>(null);
  const audioRef = useRef<TypingShooterAudio | null>(null);
  const vfxRef = useRef<VisualEffectsBridge | undefined>(vfxBridge);

  useEffect(() => {
    vfxRef.current = vfxBridge;
  }, [vfxBridge]);

  const [phase, setPhase] = useState<ShooterPhase>("LOBBY");
  const [hud, setHud] = useState<ShooterHudSnapshot>(INITIAL_SHOOTER_HUD);
  const {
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
  } = useShooterSession();
  const [sfxEnabled, setSfxEnabled] = useState(true);
  const [voiceEnabled, setVoiceEnabled] = useState(true);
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

  const startSession = useCallback(
    (
      words: ShooterWordItem[],
      mode: ShooterMode,
      difficulty: ShooterDifficulty,
      deckId?: string,
      arenaWidth = 860,
      arenaHeight = 520
    ) => {
      beginRun(mode, difficulty, deckId);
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
    [beginRun, setSummary]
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
    resetRun();
    engineRef.current = null;
    setPhase("LOBBY");
    setSummary(null);
    setHud(INITIAL_SHOOTER_HUD);
  }, [resetRun, setSummary]);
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
  }, [phase, persistSummary, pendingSummaryRef, runIdRef, setSummary]);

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
    setAudioTheme: (themeId: ShooterThemeId) =>
      audioRef.current?.setTheme(themeId),
    playPronunciation: (url: string | null) =>
      audioRef.current?.playPronunciation(url),
  };
}
