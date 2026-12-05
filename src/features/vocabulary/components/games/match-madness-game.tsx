"use client";

import { Headphones, RotateCcw, Sparkles, Timer, Volume2 } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { TypingShooterAudio } from "../../lib/typing-shooter-audio";
import { MatchMadnessEngine, type MatchSlot } from "../../lib/games/match-madness-engine";
import type { GameSessionResult, GameWordItem } from "../../types/vocab-games";
import styles from "./vocab-arcade.module.css";

interface MatchMadnessGameProps {
  words: GameWordItem[];
  onComplete: (result: GameSessionResult) => void;
  onExit: () => void;
}

interface MatchUiSnapshot {
  leftSlots: MatchSlot[];
  rightSlots: MatchSlot[];
  remainingMs: number;
  score: number;
  combo: number;
  multiplier: number;
  pairsMatched: number;
}

const RIGHT_KEYS = ["q", "w", "e", "r", "t"];

function snapshotEngine(engine: MatchMadnessEngine): MatchUiSnapshot {
  return {
    leftSlots: engine.leftSlots.map((s) => ({ ...s })),
    rightSlots: engine.rightSlots.map((s) => ({ ...s })),
    remainingMs: engine.remainingMs,
    score: engine.score,
    combo: engine.combo,
    multiplier: engine.getMultiplier(),
    pairsMatched: engine.pairsMatched,
  };
}

export function MatchMadnessGame({ words, onComplete, onExit }: MatchMadnessGameProps) {
  const hasAudio = words.some((w) => Boolean(w.audioUrl));
  const [matchMode, setMatchMode] = useState<"TEXT" | "AUDIO">("TEXT");
  const [started, setStarted] = useState(false);
  const [selectedLeft, setSelectedLeft] = useState<number | null>(null);
  const [selectedRight, setSelectedRight] = useState<number | null>(null);
  const [lockedInput, setLockedInput] = useState(false);
  const [feverBanner, setFeverBanner] = useState(false);
  const [result, setResult] = useState<GameSessionResult | null>(null);
  const [ui, setUi] = useState<MatchUiSnapshot | null>(null);

  const engineRef = useRef<MatchMadnessEngine | null>(null);
  const audioRef = useRef<TypingShooterAudio | null>(null);

  useEffect(() => {
    const audio = new TypingShooterAudio();
    audioRef.current = audio;
    return () => audio.dispose();
  }, []);

  const startRound = useCallback(
    (chosenMode: "TEXT" | "AUDIO") => {
      setMatchMode(chosenMode);
      const engine = new MatchMadnessEngine(words);
      engineRef.current = engine;
      setSelectedLeft(null);
      setSelectedRight(null);
      setLockedInput(false);
      setResult(null);
      setStarted(true);
      setUi(snapshotEngine(engine));
    },
    [words],
  );

  useEffect(() => {
    if (!started || result) return;
    const timer = window.setInterval(() => {
      const engine = engineRef.current;
      if (!engine) return;
      engine.tick(100);
      setUi(snapshotEngine(engine));
      if (engine.finished) {
        const finalRes = engine.buildResult();
        setResult(finalRes);
        onComplete(finalRes);
      }
    }, 100);
    return () => window.clearInterval(timer);
  }, [started, result, onComplete]);

  const tryPair = useCallback(
    (leftIdx: number, rightIdx: number) => {
      const engine = engineRef.current;
      if (!engine || lockedInput || engine.finished) return;
      const attempt = engine.attemptMatch(leftIdx, rightIdx);
      setSelectedLeft(null);
      setSelectedRight(null);
      setUi(snapshotEngine(engine));

      if (attempt.matched) {
        audioRef.current?.playHit(engine.combo);
        if (attempt.feverTriggered) {
          audioRef.current?.playClear();
          setFeverBanner(true);
          window.setTimeout(() => setFeverBanner(false), 1200);
        }
        window.setTimeout(() => {
          engine.refillMatched(leftIdx, rightIdx);
          setUi(snapshotEngine(engine));
        }, 200);
      } else {
        audioRef.current?.playMiss();
        setLockedInput(true);
        window.setTimeout(() => {
          engine.clearWrongStatus();
          setLockedInput(false);
          setUi(snapshotEngine(engine));
        }, 280);
      }
    },
    [lockedInput],
  );

  const handleSelectLeft = useCallback(
    (idx: number) => {
      const engine = engineRef.current;
      if (!engine || lockedInput || engine.finished) return;
      const slot = engine.leftSlots[idx];
      if (!slot || slot.status === "MATCHED") return;
      if (matchMode === "AUDIO" && slot.audioUrl) {
        audioRef.current?.playPronunciation(slot.audioUrl);
      }
      if (selectedRight !== null) {
        tryPair(idx, selectedRight);
      } else {
        setSelectedLeft(idx);
      }
    },
    [lockedInput, matchMode, selectedRight, tryPair],
  );

  const handleSelectRight = useCallback(
    (idx: number) => {
      const engine = engineRef.current;
      if (!engine || lockedInput || engine.finished) return;
      const slot = engine.rightSlots[idx];
      if (!slot || slot.status === "MATCHED") return;
      if (selectedLeft !== null) {
        tryPair(selectedLeft, idx);
      } else {
        setSelectedRight(idx);
      }
    },
    [lockedInput, selectedLeft, tryPair],
  );

  useEffect(() => {
    if (!started || result) return;
    const onKeyDown = (e: KeyboardEvent) => {
      const k = e.key.toLowerCase();
      if (k >= "1" && k <= "5") {
        e.preventDefault();
        handleSelectLeft(Number(k) - 1);
      } else {
        const rightIdx = RIGHT_KEYS.indexOf(k);
        if (rightIdx !== -1) {
          e.preventDefault();
          handleSelectRight(rightIdx);
        }
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [started, result, handleSelectLeft, handleSelectRight]);

  if (!started) {
    return (
      <div className={styles.panelCard}>
        <h2 style={{ margin: 0 }}>Match Madness — Nối cặp 90 giây</h2>
        <p className={styles.mutedText}>
          Nối nhanh từ tiếng Anh (hoặc âm thanh phát âm) với nghĩa tiếng Việt. Đạt chuỗi 10 cặp để
          nhận <strong>Fever +5 giây & nhân điểm</strong>! Phím tắt: <strong>1–5</strong> (trái) và{" "}
          <strong>Q/W/E/R/T</strong> (phải).
        </p>
        <div className={styles.actionsRow}>
          <button type="button" className="button button-dark" onClick={() => startRound("TEXT")}>
            Chơi Text Match
          </button>
          <button
            type="button"
            className="button button-lime"
            disabled={!hasAudio}
            title={hasAudio ? "Nghe phát âm và nối nghĩa" : "Bộ thẻ hiện tại chưa có file âm thanh R2"}
            onClick={() => startRound("AUDIO")}
          >
            <Headphones size={16} /> Audio Match {hasAudio ? "" : "(Chưa có audio)"}
          </button>
          <button type="button" className="button button-light" onClick={onExit}>
            Quay lại Hub
          </button>
        </div>
      </div>
    );
  }

  if (result) {
    return (
      <div className={styles.panelCard}>
        <h2 style={{ margin: 0 }}>Hoàn thành Match Madness!</h2>
        <div className={styles.statsRow}>
          <div className={styles.statBox}>
            <strong>{result.score.toLocaleString()}</strong>
            <span>Điểm số</span>
          </div>
          <div className={styles.statBox}>
            <strong>{String(result.metrics.pairsMatched ?? 0)}</strong>
            <span>Cặp đã nối</span>
          </div>
          <div className={styles.statBox}>
            <strong>{result.accuracyPct}%</strong>
            <span>Độ chính xác</span>
          </div>
          <div className={styles.statBox}>
            <strong>{result.maxCombo}x</strong>
            <span>Combo cao nhất</span>
          </div>
        </div>
        {result.missedWords.length > 0 && (
          <div>
            <div className={styles.sectionLabel}>Từ vừa nối nhầm</div>
            <div className={styles.missedList}>
              {result.missedWords.map((w) => (
                <div key={w.wordSenseId} className={styles.missedRow}>
                  <span>
                    <strong>{w.headword}</strong> — {w.meaningVi}
                  </span>
                  {w.audioUrl && (
                    <button
                      type="button"
                      className="button button-light"
                      style={{ minHeight: 32, padding: "0 10px" }}
                      onClick={() => audioRef.current?.playPronunciation(w.audioUrl)}
                    >
                      Nghe
                    </button>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}
        <div className={styles.actionsRow}>
          <button type="button" className="button button-dark" onClick={() => startRound(matchMode)}>
            <RotateCcw size={16} /> Chơi lại ngay
          </button>
          <button type="button" className="button button-light" onClick={onExit}>
            Đổi game khác
          </button>
        </div>
      </div>
    );
  }

  if (!ui) return null;
  const secondsLeft = Math.ceil(ui.remainingMs / 1000);

  const slotClass = (slot: MatchSlot, isSelected: boolean) =>
    [
      styles.matchTile,
      isSelected ? styles.matchTileSelected : "",
      slot.status === "MATCHED" ? styles.matchTileMatched : "",
      slot.status === "WRONG" ? styles.matchTileWrong : "",
    ]
      .filter(Boolean)
      .join(" ");

  return (
    <div className={styles.panelCard}>
      <div className={styles.hudInline}>
        <div className={styles.hudGroup}>
          <span className={styles.timerPill}>
            <Timer size={15} /> {secondsLeft}s
          </span>
          <span>{ui.score.toLocaleString()} điểm</span>
          <span>{ui.pairsMatched} cặp</span>
          {ui.combo > 1 && (
            <span className={styles.comboPill}>
              {ui.combo}x (×{ui.multiplier})
            </span>
          )}
        </div>
        {feverBanner && (
          <span className={styles.feverBadge}>
            <Sparkles size={14} /> FEVER +5s!
          </span>
        )}
        <button type="button" className="button button-light" style={{ minHeight: 34, padding: "0 12px" }} onClick={onExit}>
          Thoát
        </button>
      </div>

      <div className={styles.matchGrid}>
        <div className={styles.matchCol}>
          {ui.leftSlots.map((slot, idx) => (
            <button
              key={`l-${idx}-${slot.wordSenseId}`}
              type="button"
              className={slotClass(slot, selectedLeft === idx)}
              onClick={() => handleSelectLeft(idx)}
            >
              <span className={styles.hotkeyTag}>{idx + 1}</span>
              {matchMode === "AUDIO" && slot.audioUrl ? (
                <span className={styles.audioLabel}>
                  <Volume2 size={16} /> Nghe phát âm
                </span>
              ) : (
                <span>{slot.label}</span>
              )}
            </button>
          ))}
        </div>

        <div className={styles.matchCol}>
          {ui.rightSlots.map((slot, idx) => (
            <button
              key={`r-${idx}-${slot.wordSenseId}`}
              type="button"
              className={slotClass(slot, selectedRight === idx)}
              onClick={() => handleSelectRight(idx)}
            >
              <span className={styles.hotkeyTag}>{RIGHT_KEYS[idx].toUpperCase()}</span>
              <span>{slot.label}</span>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
