"use client";

import { Gamepad2, Keyboard } from "lucide-react";
import Link from "next/link";
import { useMemo, useRef, useState, type MouseEvent } from "react";
import { Button, buttonVariants } from "@/components/ui/button";
import { useDeckLibrary } from "../../decks/use-deck-library";
import { useShooterDeckSource } from "../hooks/use-shooter-deck-source";
import { useTypingShooter } from "../hooks/use-typing-shooter";
import { createThemeQueue } from "../render/index";
import type {
  ShooterDifficulty,
  ShooterMode,
  ShooterThemeChoice,
  ShooterThemeId,
  ShooterWordItem,
} from "../model/typing-shooter";
import { ShooterCanvas, type ShooterCanvasHandle } from "./shooter-canvas";
import { ShooterHud } from "./shooter-hud";
import { ShooterLobby } from "./shooter-lobby";
import { ShooterSummary } from "./shooter-summary";
import styles from "./typing-shooter.module.css";

const EMPTY_FILTER = { q: "", level: "" };

export function TypingShooterPage() {
  const { data: libraryData, error: libraryError } = useDeckLibrary(
    EMPTY_FILTER,
    0
  );
  const decks = useMemo(() => libraryData?.decks?.items ?? [], [libraryData]);

  const [selectedDeckId, setSelectedDeckId] = useState("");
  const [mode, setMode] = useState<ShooterMode>("SPEED_STRIKE");
  const [difficulty, setDifficulty] = useState<ShooterDifficulty>("STANDARD");
  const [themeChoice, setThemeChoice] = useState<ShooterThemeChoice>("AUTO");
  const themeQueueRef = useRef<ShooterThemeId[]>([]);
  const hasPlayedRef = useRef(false);
  const [activeTheme, setActiveTheme] = useState<ShooterThemeId>("FISH_CATCH");

  const activeDeckId = selectedDeckId || decks[0]?.id || "";
  const {
    words,
    isLoading: isLoadingWords,
    error: wordsError,
  } = useShooterDeckSource(activeDeckId || null);

  const canvasHandleRef = useRef<ShooterCanvasHandle | null>(null);
  const mobileInputRef = useRef<HTMLInputElement | null>(null);

  const {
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
    setAudioTheme,
    playPronunciation,
  } = useTypingShooter({
    onShot: (x, y, isOverdrive) =>
      canvasHandleRef.current?.spawnShot(x, y, isOverdrive),
    onExplosion: (x, y, points, isPowerUp) =>
      canvasHandleRef.current?.spawnExplosion(x, y, points, isPowerUp),
    onEmpWave: () => canvasHandleRef.current?.spawnEmpWave(),
    onShieldLost: () => canvasHandleRef.current?.triggerShieldLost(),
  });

  const pickRotatingTheme = (prev: ShooterThemeId): ShooterThemeId => {
    if (themeQueueRef.current.length === 0) {
      themeQueueRef.current = createThemeQueue(
        hasPlayedRef.current ? prev : undefined
      );
    }
    hasPlayedRef.current = true;
    return themeQueueRef.current.shift() ?? "FISH_CATCH";
  };

  const handleStart = (customWords?: ShooterWordItem[]) => {
    const pool = customWords && customWords.length > 0 ? customWords : words;
    if (pool.length === 0) return;
    const nextTheme =
      themeChoice === "AUTO" ? pickRotatingTheme(activeTheme) : themeChoice;
    setActiveTheme(nextTheme);
    setAudioTheme(nextTheme);
    startSession(pool, mode, difficulty, activeDeckId || undefined);
  };

  const focusMobileInput = (e?: MouseEvent<HTMLElement>) => {
    if (phase !== "PLAYING") return;
    if (
      e &&
      e.target instanceof Element &&
      e.target.closest("button, a, input")
    ) {
      return;
    }
    mobileInputRef.current?.focus({ preventScroll: true });
  };

  const isInArena = phase === "PLAYING" || phase === "PAUSED";

  return (
    <main
      className={`${styles.wrapper} ${isInArena ? styles.wrapperPlaying : ""}`}
    >
      <header className={styles.header}>
        <div className={styles.headerBrand}>
          <span className={styles.headerIconBadge} aria-hidden="true">
            <Gamepad2 size={20} />
          </span>
          <div>
            <h1 className={styles.title}>Word Strike — Xạ thủ Từ vựng</h1>
            <p className={styles.subtitle}>
              Luyện phản xạ gõ và ghi nhớ chủ động trên chính bộ thẻ
              MasterEnglish của bạn.
            </p>
          </div>
        </div>
        <Link
          href="/learn/vocabulary"
          className={buttonVariants({ variant: "secondary", size: "md" })}
        >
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
          onSelectThemeChoice={setThemeChoice}
          wordCount={words.length}
          isLoadingWords={isLoadingWords}
          error={libraryError ?? wordsError}
          record={record}
          onStart={() => handleStart()}
        />
      )}

      {(phase === "PLAYING" || phase === "PAUSED") && (
        <section className={styles.arenaShell} onClick={focusMobileInput}>
          <input
            ref={mobileInputRef}
            className={styles.mobileInput}
            type="text"
            inputMode="text"
            autoCapitalize="none"
            autoComplete="off"
            autoCorrect="off"
            spellCheck={false}
            enterKeyHint="send"
            aria-label="Ô nhập ký tự cho Word Strike"
            onChange={(e) => {
              const val = e.target.value;
              if (val) {
                handleTextInput(val);
                e.target.value = "";
              }
            }}
          />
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

          {hud.countdownRemainingMs > 0 && (
            <div className={styles.countdownOverlay} aria-live="assertive">
              <span className={styles.countdownNumber}>
                {Math.ceil(hud.countdownRemainingMs / 800)}
              </span>
              <span className={styles.countdownSub}>
                Đặt tay lên bàn phím...
              </span>
            </div>
          )}

          {hud.waveBannerText && (
            <div className={styles.bannerOverlay}>{hud.waveBannerText}</div>
          )}

          {hud.powerUpBannerText && (
            <div className={styles.powerUpToast}>{hud.powerUpBannerText}</div>
          )}

          {hud.lockedWord && (
            <div className={styles.focusMeaningBar}>
              <span className={styles.focusMeaningPos}>
                {hud.lockedWord.partOfSpeech}
              </span>
              <span>{hud.lockedWord.meaningVi}</span>
            </div>
          )}

          {hud.lastMissedWord && (
            <div className={styles.missedToast}>
              Trượt: {hud.lastMissedWord.headword} —{" "}
              {hud.lastMissedWord.meaningVi}
            </div>
          )}

          {hud.imeWarning && (
            <div className={styles.imeToast}>
              Đang bật bộ gõ tiếng Việt — chuyển sang chế độ EN để bắn chuẩn hơn
            </div>
          )}

          {phase === "PLAYING" && hud.countdownRemainingMs <= 0 && (
            <button
              type="button"
              className={styles.mobileKeyboardBtn}
              onClick={() =>
                mobileInputRef.current?.focus({ preventScroll: true })
              }
            >
              <Keyboard size={15} aria-hidden="true" />
              <span>Mở bàn phím</span>
            </button>
          )}

          {phase === "PAUSED" && (
            <div className={styles.pauseOverlay}>
              <h2 style={{ margin: 0 }}>Đang tạm dừng</h2>
              <p className={styles.pauseHint}>
                Nhấn Esc hoặc Enter để tiếp tục
              </p>
              <div className={styles.actionsRow}>
                <Button variant="primary" size="lg" onClick={resumeSession}>
                  Tiếp tục bắn
                </Button>
                <Button variant="secondary" size="lg" onClick={returnToLobby}>
                  Thoát về sảnh
                </Button>
              </div>
            </div>
          )}
        </section>
      )}

      {phase === "SUMMARY" && summary && (
        <ShooterSummary
          summary={summary}
          previousRecord={previousRecord}
          saveState={saveState}
          saveError={saveError}
          canRetrySave={canRetrySave}
          onRetrySave={retrySaveSummary}
          onReplay={() => handleStart()}
          onPracticeMissed={(missed) => handleStart(missed)}
          onBackToLobby={returnToLobby}
          onPlayPronunciation={playPronunciation}
        />
      )}
    </main>
  );
}
