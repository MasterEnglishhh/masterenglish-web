"use client";

import { Mascot } from "@/components/mascot";
import Link from "next/link";
import { useMemo, useRef, useState } from "react";
import { useDeckLibrary } from "../../hooks/use-deck-library";
import { useShooterDeckSource } from "../../hooks/use-shooter-deck-source";
import { useTypingShooter } from "../../hooks/use-typing-shooter";
import { pickNextTheme, SHOOTER_THEMES } from "../../lib/typing-shooter-themes";
import type {
  ShooterDifficulty,
  ShooterMode,
  ShooterThemeChoice,
  ShooterThemeId,
  ShooterWordItem,
} from "../../types/typing-shooter";
import { ShooterCanvas, type ShooterCanvasHandle } from "./shooter-canvas";
import { ShooterHud } from "./shooter-hud";
import { ShooterLobby } from "./shooter-lobby";
import { ShooterSummary } from "./shooter-summary";
import styles from "./typing-shooter.module.css";

const EMPTY_FILTER = { q: "", level: "" };

export function TypingShooterPage() {
  const { data: libraryData, error: libraryError } = useDeckLibrary(EMPTY_FILTER, 0);
  const decks = useMemo(() => libraryData?.decks?.items ?? [], [libraryData]);

  const [selectedDeckId, setSelectedDeckId] = useState("");
  const [mode, setMode] = useState<ShooterMode>("SPEED_STRIKE");
  const [difficulty, setDifficulty] = useState<ShooterDifficulty>("STANDARD");
  const [themeChoice, setThemeChoice] = useState<ShooterThemeChoice>("AUTO");
  const [activeTheme, setActiveTheme] = useState<ShooterThemeId>("STAR_GUARDIAN");

  const activeDeckId = selectedDeckId || decks[0]?.id || "";

  const { words, isLoading: isLoadingWords, error: wordsError } =
    useShooterDeckSource(activeDeckId || null);

  const canvasHandleRef = useRef<ShooterCanvasHandle | null>(null);

  const {
    engineRef,
    phase,
    hud,
    summary,
    record,
    sfxEnabled,
    setSfxEnabled,
    voiceEnabled,
    setVoiceEnabled,
    startSession,
    pauseSession,
    resumeSession,
    returnToLobby,
    playPronunciation,
  } = useTypingShooter({
    onShot: (x, y, isOverdrive) => canvasHandleRef.current?.spawnShot(x, y, isOverdrive),
    onExplosion: (x, y, points, isPowerUp) =>
      canvasHandleRef.current?.spawnExplosion(x, y, points, isPowerUp),
    onEmpWave: () => canvasHandleRef.current?.spawnEmpWave(),
  });

  const handleStart = (customWords?: ShooterWordItem[]) => {
    const pool = customWords && customWords.length > 0 ? customWords : words;
    if (pool.length === 0) return;
    setActiveTheme((prev) => pickNextTheme(themeChoice, prev));
    startSession(pool, mode, difficulty, activeDeckId || undefined);
  };

  return (
    <main className={styles.wrapper}>
      <header className={styles.header}>
        <div>
          <h1 className={styles.title}>Word Strike — Xạ thủ Từ vựng</h1>
          <p className={styles.subtitle}>
            Luyện phản xạ gõ và ghi nhớ chủ động trên chính bộ thẻ MasterEnglish của bạn.
          </p>
        </div>
        <Link href="/learn/vocabulary" className="button button-light" style={{ minHeight: 40, padding: "0 16px" }}>
          ← Quay lại Từ vựng
        </Link>
      </header>

      {phase === "LOBBY" && (
        <ShooterLobby
          decks={decks}
          selectedDeckId={activeDeckId}
          onSelectDeck={setSelectedDeckId}
          mode={mode}
          onSelectMode={setMode}
          difficulty={difficulty}
          onSelectDifficulty={setDifficulty}
          themeChoice={themeChoice}
          onSelectTheme={setThemeChoice}
          wordCount={words.length}
          isLoadingWords={isLoadingWords}
          error={libraryError ?? wordsError}
          record={record}
          onStart={() => handleStart()}
        />
      )}

      {(phase === "PLAYING" || phase === "PAUSED") && (
        <section className={styles.arenaShell}>
          <ShooterHud
            hud={hud}
            themeId={activeTheme}
            sfxEnabled={sfxEnabled}
            voiceEnabled={voiceEnabled}
            onToggleSfx={() => setSfxEnabled((v) => !v)}
            onToggleVoice={() => setVoiceEnabled((v) => !v)}
            onPause={pauseSession}
          />
          <ShooterCanvas
            engineRef={engineRef}
            mode={mode}
            themeId={activeTheme}
            canvasHandleRef={canvasHandleRef}
          />

          {SHOOTER_THEMES[activeTheme].showMascot && (
            <div className={styles.arenaMascotOverlay} aria-hidden="true">
              <Mascot
                expression={hud.overdrive ? "celebrating" : hud.shields === 1 ? "thinking" : "happy"}
                idSuffix="-arena"
                className={styles.arenaMascot}
              />
            </div>
          )}

          {hud.waveBannerText && <div className={styles.bannerOverlay}>{hud.waveBannerText}</div>}

          {hud.lastMissedWord && (
            <div className={styles.missedToast}>
              Trượt: {hud.lastMissedWord.headword} — {hud.lastMissedWord.meaningVi}
            </div>
          )}

          {hud.imeWarning && (
            <div className={styles.imeToast}>
              Đang bật bộ gõ tiếng Việt — chuyển sang chế độ EN để bắn chuẩn hơn
            </div>
          )}

          {phase === "PAUSED" && (
            <div className={styles.pauseOverlay}>
              <h2 style={{ margin: 0 }}>Đang tạm dừng</h2>
              <div className={styles.actionsRow}>
                <button type="button" className="button button-dark" onClick={resumeSession}>
                  Tiếp tục bắn
                </button>
                <button type="button" className="button button-light" onClick={returnToLobby}>
                  Thoát về sảnh
                </button>
              </div>
            </div>
          )}
        </section>
      )}

      {phase === "SUMMARY" && summary && (
        <ShooterSummary
          summary={summary}
          onReplay={() => handleStart()}
          onPracticeMissed={(missed) => handleStart(missed)}
          onBackToLobby={returnToLobby}
          onPlayPronunciation={playPronunciation}
        />
      )}
    </main>
  );
}
