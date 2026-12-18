"use client";

import { Button } from "@/components/ui/button";
import {
  BookOpen,
  Check,
  Gamepad2,
  Gauge,
  Map as MapIcon,
  Rocket,
} from "lucide-react";
import type { TypingSessionSummaryDto } from "../api/typing-shooter.api";
import type {
  ShooterDifficulty,
  ShooterMode,
  ShooterThemeChoice,
} from "../model/typing-shooter";
import type { DeckDto } from "../../shared/vocabulary.model";
import styles from "./typing-shooter.module.css";

interface ShooterLobbyProps {
  decks: DeckDto[];
  selectedDeckId: string;
  onSelectDeck: (deckId: string) => void;
  mode: ShooterMode;
  onSelectMode: (mode: ShooterMode) => void;
  difficulty: ShooterDifficulty;
  onSelectDifficulty: (diff: ShooterDifficulty) => void;
  themeChoice: ShooterThemeChoice;
  onSelectThemeChoice: (choice: ShooterThemeChoice) => void;
  wordCount: number;
  isLoadingWords: boolean;
  error: string | null;
  record: TypingSessionSummaryDto | null;
  onStart: () => void;
}

import { MODES, DIFFICULTIES, THEMES, LobbyBanner } from "./lobby-options";
export function ShooterLobby({
  decks,
  selectedDeckId,
  onSelectDeck,
  mode,
  onSelectMode,
  difficulty,
  onSelectDifficulty,
  themeChoice,
  onSelectThemeChoice,
  wordCount,
  isLoadingWords,
  error,
  record,
  onStart,
}: ShooterLobbyProps) {
  return (
    <div className={styles.lobbyCard}>
      <LobbyBanner mode={mode} record={record} />

      <div className={styles.setupRow}>
        <div>
          <div className={styles.sectionHeader}>
            <span className={styles.stepNum}>1</span>
            <BookOpen size={15} />
            <span>Bộ thẻ từ vựng</span>
          </div>
          <select
            className={styles.select}
            value={selectedDeckId}
            onChange={(e) => onSelectDeck(e.target.value)}
            aria-label="Chọn bộ thẻ từ vựng"
          >
            {decks.map((deck) => {
              const countTag = `(${deck.cardCount} từ)`;
              const label = deck.title.includes(countTag)
                ? deck.title
                : `${deck.title} ${countTag}`;
              return (
                <option key={deck.id} value={deck.id}>
                  {label}
                </option>
              );
            })}
          </select>
          {error && (
            <p className="account-status-error" style={{ marginTop: 6 }}>
              {error}
            </p>
          )}
        </div>

        <div>
          <div className={styles.sectionHeader}>
            <span className={styles.stepNum}>2</span>
            <Gauge size={15} />
            <span>Tốc độ khởi điểm</span>
          </div>
          <div className={styles.segmentedGroup}>
            {DIFFICULTIES.map((d) => {
              const isActive = difficulty === d.id;
              return (
                <button
                  key={d.id}
                  type="button"
                  onClick={() => onSelectDifficulty(d.id)}
                  className={`${styles.segmentedBtn} ${isActive ? d.activeClass : ""}`}
                >
                  {d.icon}
                  <span>{d.title}</span>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      <div>
        <div className={styles.sectionHeader}>
          <span className={styles.stepNum}>3</span>
          <Gamepad2 size={15} />
          <span>Chế độ chơi</span>
        </div>
        <div className={styles.optionGrid}>
          {MODES.map((m) => {
            const isActive = mode === m.id;
            return (
              <button
                key={m.id}
                type="button"
                onClick={() => onSelectMode(m.id)}
                className={`${styles.optionCard} ${m.toneClass} ${isActive ? m.activeClass : ""}`}
              >
                {isActive && (
                  <span
                    className={styles.selectedCornerBadge}
                    aria-hidden="true"
                  >
                    <Check size={12} strokeWidth={3} />
                  </span>
                )}
                <div className={styles.optionHeader}>
                  <span className={styles.optionIcon}>{m.icon}</span>
                  <div>
                    <div className={styles.optionTitle}>{m.title}</div>
                    <span className={styles.modeTag}>{m.tag}</span>
                  </div>
                </div>
                <div className={styles.optionDesc}>{m.desc}</div>
              </button>
            );
          })}
        </div>
      </div>

      <div>
        <div className={styles.sectionHeader}>
          <span className={styles.stepNum}>4</span>
          <MapIcon size={15} />
          <span>Bối cảnh bản đồ</span>
        </div>
        <div className={styles.mapGrid}>
          {THEMES.map((t) => {
            const isActive = themeChoice === t.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => onSelectThemeChoice(t.id)}
                className={`${styles.mapCard} ${isActive ? styles.mapCardActive : ""}`}
              >
                <div
                  className={`${styles.mapCardBg} ${t.bgImage ? "" : styles.mapCardAutoBg}`}
                  style={
                    t.bgImage
                      ? { backgroundImage: `url(${t.bgImage})` }
                      : undefined
                  }
                  aria-hidden="true"
                />
                <div className={styles.mapCardScrim} aria-hidden="true" />
                {isActive && (
                  <span
                    className={styles.selectedCornerBadge}
                    aria-hidden="true"
                  >
                    <Check size={12} strokeWidth={3} />
                  </span>
                )}
                <div className={styles.mapCardContent}>
                  <span className={styles.mapCardIcon}>{t.icon}</span>
                  <div className={styles.mapCardTitle}>{t.title}</div>
                  <div className={styles.mapCardSub}>{t.sub}</div>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      <div className={styles.actionsRow}>
        <Button
          variant="primary"
          size="lg"
          className={styles.startButton}
          disabled={isLoadingWords || wordCount === 0}
          onClick={onStart}
        >
          <Rocket size={18} />
          <span>
            {isLoadingWords
              ? "Đang nạp từ vựng..."
              : `Bắt đầu bắn (${wordCount} từ sẵn sàng)`}
          </span>
        </Button>
        <div className={styles.shortcutRow}>
          <span>
            <kbd className={styles.kbd}>Esc</kbd> nhả khóa / tạm dừng
          </span>
          <span>
            <kbd className={styles.kbd}>Tab</kbd> đổi mục tiêu
          </span>
          <span>
            <kbd className={styles.kbd}>Enter</kbd> bắn EMP
          </span>
        </div>
      </div>
    </div>
  );
}
