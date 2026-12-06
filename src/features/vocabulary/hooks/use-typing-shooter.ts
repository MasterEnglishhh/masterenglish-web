"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { apiErrorMessage } from "../../../lib/http";
import { TypingShooterAudio } from "../lib/typing-shooter-audio";
import {
  completeTypingSession,
  fetchTypingSessionSummary,
  startTypingSession,
  type TypingSessionSummaryDto,
} from "../lib/typing-shooter-client";
import { TypingShooterEngine } from "../lib/typing-shooter-engine";
import { MAX_SHIELDS, shuffleArray } from "../lib/typing-shooter-utils";
import type {
  ShooterDifficulty,
  ShooterHudSnapshot,
  ShooterMode,
  ShooterPhase,
  ShooterSessionSummary,
  ShooterThemeId,
  ShooterWordItem,
} from "../types/typing-shooter";

const VIETNAMESE_CHAR_RE = /[àáạảãâầấậẩẫăằắặẳẵèéẹẻẽêềếệểễìíịỉĩòóọỏõôồốộổỗơờớợởỡùúụủũưừứựửữỳýỵỷỹđ]/i;

const INITIAL_HUD: ShooterHudSnapshot = {
  phase: "LOBBY",
  score: 0,
  wpm: 0,
  accuracy: 100,
  combo: 0,
  maxCombo: 0,
  multiplier: 1,
  overdrive: false,
  shields: MAX_SHIELDS,
  maxShields: MAX_SHIELDS,
  wave: 1,
  empCharge: 0,
  freezeRemainingMs: 0,
  waveBannerText: null,
  powerUpBannerText: null,
  countdownRemainingMs: 0,
  lockedWord: null,
  nextComboMilestone: 10,
  lastMissedWord: null,
  imeWarning: false,
};

export interface VisualEffectsBridge {
  onShot?: (targetX: number, targetY: number, isOverdrive: boolean) => void;
  onExplosion?: (x: number, y: number, points: number, isPowerUp: boolean) => void;
  onEmpWave?: () => void;
  onShieldLost?: () => void;
}

export type ShooterSaveState = "IDLE" | "SAVING" | "SAVED" | "ERROR";

export function useTypingShooter(vfxBridge?: VisualEffectsBridge) {
  const engineRef = useRef<TypingShooterEngine | null>(null);
  const audioRef = useRef<TypingShooterAudio | null>(null);
  const vfxRef = useRef<VisualEffectsBridge | undefined>(vfxBridge);

  useEffect(() => {
    vfxRef.current = vfxBridge;
  }, [vfxBridge]);

  const [phase, setPhase] = useState<ShooterPhase>("LOBBY");
  const [hud, setHud] = useState<ShooterHudSnapshot>(INITIAL_HUD);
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

      const res = await completeTypingSession(sid, finalSummary);
      if (runIdRef.current !== runId) return;

      if (res.ok) {
        sessionIdRef.current = null;
        pendingSummaryRef.current = null;
        setSaveState("SAVED");
        setSaveError(null);
        setCanRetrySave(false);
        setSummary((prev) => (prev ? { ...prev, score: res.data.score } : prev));
        void fetchTypingSessionSummary().then((sumRes) => {
          if (runIdRef.current === runId && sumRes.ok) setRecord(sumRes.data);
        });
        return;
      }

      if (res.reason === "http" && res.status === 409) {
        sessionIdRef.current = null;
        pendingSummaryRef.current = null;
        setSaveState("SAVED");
        setSaveError(null);
        setCanRetrySave(false);
        void fetchTypingSessionSummary().then((sumRes) => {
          if (runIdRef.current === runId && sumRes.ok) setRecord(sumRes.data);
        });
        return;
      }

      pendingSummaryRef.current = finalSummary;
      setSaveState("ERROR");
      setCanRetrySave(true);
      setSaveError(
        res.reason === "http" && res.problem?.detail
          ? res.problem.detail
          : apiErrorMessage(res),
      );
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
        callbacks: {
          onKeyHit: (enemy, _charIndex, combo) => {
            audioRef.current?.playHit(combo);
            vfxRef.current?.onShot?.(enemy.x, enemy.y, combo >= 35);
          },
          onKeyMiss: () => {
            audioRef.current?.playMiss();
          },
          onEnemyCleared: (enemy, points) => {
            audioRef.current?.playClear();
            audioRef.current?.playPronunciation(enemy.word.audioUrl);
            vfxRef.current?.onExplosion?.(enemy.x, enemy.y, points, Boolean(enemy.powerUp));
          },
          onEnemyMissed: (enemy) => {
            audioRef.current?.playShieldLost();
            audioRef.current?.playPronunciation(enemy.word.audioUrl);
            vfxRef.current?.onShieldLost?.();
          },
          onEmpActivated: () => {
            audioRef.current?.playEmp();
            vfxRef.current?.onEmpWave?.();
          },
          onPowerUpActivated: () => {
            audioRef.current?.playPowerUp();
          },
          onWaveChanged: () => {
            audioRef.current?.playWaveUp();
          },
        },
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
    setHud(INITIAL_HUD);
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

      if (e.ctrlKey || e.metaKey || e.altKey) return;

      if (VIETNAMESE_CHAR_RE.test(e.key)) {
        e.preventDefault();
        engine.imeWarning = true;
        setHud(engine.getHudSnapshot());
        return;
      }

      if (
        e.key === " " ||
        e.key === "Backspace" ||
        e.key === "Tab" ||
        e.key === "Enter" ||
        (e.key.length === 1 && /[a-z '-]/i.test(e.key))
      ) {
        e.preventDefault();
      }

      if (e.key === "Tab") {
        if (engine.cycleTarget()) {
          audioRef.current?.playCountdownTick(false);
        }
        setHud(engine.getHudSnapshot());
        return;
      }

      if (e.key === "Escape" && engine.lockedEnemyId === null && engine.countdownRemainingMs <= 0) {
        pauseSession();
        return;
      }

      engine.imeWarning = false;
      engine.handleKey(e.key);
      setHud(engine.getHudSnapshot());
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
