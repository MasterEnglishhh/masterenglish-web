"use client";

import { Mascot, type MascotExpression } from "@/components/mascot";
import { Brain, Infinity as InfinityIcon, Zap } from "lucide-react";
import type { ReactNode } from "react";
import type { TypingSessionSummaryDto } from "../../lib/typing-shooter-client";
import type { ShooterDifficulty, ShooterMode, ShooterThemeChoice } from "../../types/typing-shooter";
import type { DeckDto } from "../../types/vocabulary";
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

const MODES: { id: ShooterMode; title: string; desc: string; expression: MascotExpression; icon: ReactNode }[] = [
  {
    id: "SPEED_STRIKE",
    title: "Speed Strike",
    desc: "Hiện sẵn từ + nghĩa Việt. Tốc độ tăng dần theo thời gian.",
    expression: "happy",
    icon: <Zap size={16} />,
  },
  {
    id: "RECALL_RAIN",
    title: "Recall Rain",
    desc: "Chỉ hiện nghĩa + ô ký tự, tốc độ đồng đều giúp tập trung nhớ từ.",
    expression: "thinking",
    icon: <Brain size={16} />,
  },
  {
    id: "ENDLESS",
    title: "Endless Survival",
    desc: "Tự lặp lại từ vừa sai và tăng tốc đua WPM.",
    expression: "celebrating",
    icon: <InfinityIcon size={16} />,
  },
];

const DIFFICULTIES: { id: ShooterDifficulty; title: string }[] = [
  { id: "RELAXED", title: "Thư giãn" },
  { id: "STANDARD", title: "Tiêu chuẩn" },
  { id: "HARD", title: "Áp lực" },
];

const THEMES: { id: ShooterThemeChoice; title: string }[] = [
  { id: "AUTO", title: "Ngẫu nhiên" },
  { id: "FISH_CATCH", title: "Đại dương Bắt cá" },
  { id: "SKY_HUNT", title: "Bắn chim Bầu trời" },
  { id: "RUN_AND_SHOOT", title: "Thảo nguyên Truy đuổi" },
];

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
  const activeMode = MODES.find((m) => m.id === mode) ?? MODES[0];

  return (
    <div className={styles.lobbyCard}>
      <div className={styles.heroBanner}>
        <span className={`${styles.floatingWord} ${styles.floatingWord1}`} aria-hidden="true">rocket</span>
        <span className={`${styles.floatingWord} ${styles.floatingWord2}`} aria-hidden="true">velocity</span>
        <span className={`${styles.floatingWord} ${styles.floatingWord3}`} aria-hidden="true">horizon</span>

        <div className={styles.heroMascotWrap}>
          <Mascot expression={activeMode.expression} idSuffix="-lobby" className={styles.heroMascot} />
        </div>

        <div className={styles.heroText}>
          <span className={styles.heroBadge}>Chế độ: {activeMode.title}</span>
          <h2 className={styles.heroHeading}>Sẵn sàng khai hỏa bộ từ vựng?</h2>
          <p className={styles.heroSub}>{activeMode.desc}</p>
        </div>

        {record && record.totalSessions > 0 && (
          <div className={styles.recordPill}>
            <div>
              <strong>{record.bestWpm} WPM</strong>
              <span>Kỷ lục</span>
            </div>
            <div>
              <strong>{record.bestScore.toLocaleString()}</strong>
              <span>Điểm cao nhất</span>
            </div>
            <div>
              <strong>{record.avgAccuracy}%</strong>
              <span>Chính xác TB</span>
            </div>
          </div>
        )}
      </div>

      <div className={styles.setupRow}>
        <div>
          <div className={styles.sectionLabel}>1. Bộ thẻ từ vựng</div>
          <select
            className={styles.select}
            value={selectedDeckId}
            onChange={(e) => onSelectDeck(e.target.value)}
            aria-label="Chọn bộ thẻ từ vựng"
          >
            {decks.map((deck) => (
              <option key={deck.id} value={deck.id}>
                {deck.title} · {deck.cardCount} từ
              </option>
            ))}
          </select>
          {error && <p className="account-status-error" style={{ marginTop: 6 }}>{error}</p>}
        </div>

        <div>
          <div className={styles.sectionLabel}>2. Tốc độ khởi điểm</div>
          <div className={styles.segmentedGroup}>
            {DIFFICULTIES.map((d) => (
              <button
                key={d.id}
                type="button"
                onClick={() => onSelectDifficulty(d.id)}
                className={`${styles.segmentedBtn} ${difficulty === d.id ? styles.segmentedBtnActive : ""}`}
              >
                {d.title}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div>
        <div className={styles.sectionLabel}>3. Chế độ chơi</div>
        <div className={styles.optionGrid}>
          {MODES.map((m) => (
            <button
              key={m.id}
              type="button"
              onClick={() => onSelectMode(m.id)}
              className={`${styles.optionCard} ${mode === m.id ? styles.optionCardActive : ""}`}
            >
              <div className={styles.optionHeader}>
                <span className={styles.optionIcon}>{m.icon}</span>
                <span className={styles.optionTitle}>{m.title}</span>
              </div>
              <div className={styles.optionDesc}>{m.desc}</div>
            </button>
          ))}
        </div>
      </div>

      <div>
        <div className={styles.sectionLabel}>4. Bối cảnh bản đồ</div>
        <div className={styles.themePills}>
          {THEMES.map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => onSelectThemeChoice(t.id)}
              className={`${styles.themePill} ${themeChoice === t.id ? styles.themePillActive : ""}`}
            >
              {t.title}
            </button>
          ))}
        </div>
      </div>

      <div className={styles.actionsRow}>
        <button
          type="button"
          className={`button button-dark ${styles.startButton}`}
          disabled={isLoadingWords || wordCount === 0}
          onClick={onStart}
        >
          {isLoadingWords ? "Đang nạp từ vựng..." : `Bắt đầu bắn · ${wordCount} từ sẵn sàng`}
        </button>
        <span style={{ fontSize: "0.84rem", color: "var(--ink-muted, #55597a)" }}>
          <strong>Esc</strong> nhả khóa / tạm dừng • <strong>Tab</strong> đổi mục tiêu • <strong>Enter</strong> bắn EMP
        </span>
      </div>
    </div>
  );
}
