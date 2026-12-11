"use client";

import { Mascot, type MascotExpression } from "@/components/shared/mascot";
import { Button } from "@/components/ui/button";
import {
  BookOpen,
  Brain,
  Check,
  Crosshair,
  Flame,
  Gamepad2,
  Gauge,
  Infinity as InfinityIcon,
  Map as MapIcon,
  Rocket,
  Shuffle,
  Sparkles,
  Target,
  Trophy,
  Waves,
  Wind,
  Zap,
} from "lucide-react";
import type { ReactNode } from "react";
import type { TypingSessionSummaryDto } from "../../lib/typing-shooter-client";
import type {
  ShooterDifficulty,
  ShooterMode,
  ShooterThemeChoice,
} from "../../types/typing-shooter";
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

const MODES: {
  id: ShooterMode;
  title: string;
  tag: string;
  desc: string;
  expression: MascotExpression;
  icon: ReactNode;
  toneClass: string;
  activeClass: string;
}[] = [
  {
    id: "SPEED_STRIKE",
    title: "Speed Strike",
    tag: "Tăng tốc dần",
    desc: "Hiện sẵn từ + nghĩa Việt. Phản xạ nhanh theo nhịp tăng tốc.",
    expression: "happy",
    icon: <Zap size={18} />,
    toneClass: styles.modeSpeed,
    activeClass: styles.modeSpeedActive,
  },
  {
    id: "RECALL_RAIN",
    title: "Recall Rain",
    tag: "Tốc độ đều • Nhớ từ",
    desc: "Chỉ hiện nghĩa + ô ký tự, tốc độ ổn định giúp tập trung nhớ từ.",
    expression: "thinking",
    icon: <Brain size={18} />,
    toneClass: styles.modeRecall,
    activeClass: styles.modeRecallActive,
  },
  {
    id: "ENDLESS",
    title: "Endless Survival",
    tag: "Lặp từ sai • Đua WPM",
    desc: "Tự lặp lại từ vừa sai và tăng tốc đua kỷ lục sinh tồn.",
    expression: "celebrating",
    icon: <InfinityIcon size={18} />,
    toneClass: styles.modeEndless,
    activeClass: styles.modeEndlessActive,
  },
];

const DIFFICULTIES: {
  id: ShooterDifficulty;
  title: string;
  icon: ReactNode;
  activeClass: string;
}[] = [
  { id: "RELAXED", title: "Thư giãn", icon: <Wind size={15} />, activeClass: styles.diffRelaxedActive },
  { id: "STANDARD", title: "Tiêu chuẩn", icon: <Crosshair size={15} />, activeClass: styles.diffStandardActive },
  { id: "HARD", title: "Áp lực", icon: <Flame size={15} />, activeClass: styles.diffHardActive },
];

const THEMES: {
  id: ShooterThemeChoice;
  title: string;
  sub: string;
  icon: ReactNode;
  bgImage?: string;
}[] = [
  { id: "AUTO", title: "Ngẫu nhiên", sub: "Đổi map mỗi ván", icon: <Shuffle size={16} /> },
  {
    id: "FISH_CATCH",
    title: "Đại dương Bắt cá",
    sub: "Lưới điện • Đại dương",
    icon: <Waves size={16} />,
    bgImage: "/games/word-strike/bg-fish-catch.webp",
  },
  {
    id: "SKY_HUNT",
    title: "Bắn chim Bầu trời",
    sub: "Cung tên • Bầu trời",
    icon: <Sparkles size={16} />,
    bgImage: "/games/word-strike/bg-sky-hunt.webp",
  },
  {
    id: "RUN_AND_SHOOT",
    title: "Thảo nguyên Truy đuổi",
    sub: "Xe tăng • Thảo nguyên",
    icon: <Target size={16} />,
    bgImage: "/games/word-strike/bg-run-shoot.webp",
  },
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
        <span className={`${styles.heroSticker} ${styles.heroSticker1}`} aria-hidden="true">
          <Sparkles size={18} />
        </span>
        <span className={`${styles.heroSticker} ${styles.heroSticker2}`} aria-hidden="true">
          <Crosshair size={20} />
        </span>
        <span className={`${styles.floatingWord} ${styles.floatingWord1}`} aria-hidden="true">rocket</span>
        <span className={`${styles.floatingWord} ${styles.floatingWord2}`} aria-hidden="true">velocity</span>
        <span className={`${styles.floatingWord} ${styles.floatingWord3}`} aria-hidden="true">horizon</span>

        <div className={styles.heroMascotGlow}>
          <div className={styles.heroMascotWrap}>
            <Mascot expression={activeMode.expression} idSuffix="-lobby" className={styles.heroMascot} />
          </div>
        </div>

        <div className={styles.heroText}>
          <span className={styles.heroBadge}>
            {activeMode.icon}
            <span>Chế độ: {activeMode.title}</span>
          </span>
          <h2 className={styles.heroHeading}>Sẵn sàng khai hỏa bộ từ vựng?</h2>
          <p className={styles.heroSub}>{activeMode.desc}</p>
        </div>

        {record && record.totalSessions > 0 && (
          <div className={styles.recordPill}>
            <div className={styles.recordStat}>
              <div className={styles.recordStatRow}>
                <Gauge size={14} className={styles.recordIconCyan} />
                <strong>{record.bestWpm} WPM</strong>
              </div>
              <span>Kỷ lục</span>
            </div>
            <div className={styles.recordStat}>
              <div className={styles.recordStatRow}>
                <Trophy size={14} className={styles.recordIconGold} />
                <strong>{record.bestScore.toLocaleString()}</strong>
              </div>
              <span>Điểm cao nhất</span>
            </div>
            <div className={styles.recordStat}>
              <div className={styles.recordStatRow}>
                <Target size={14} className={styles.recordIconLime} />
                <strong>{record.avgAccuracy}%</strong>
              </div>
              <span>Chính xác TB</span>
            </div>
          </div>
        )}
      </div>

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
              const label = deck.title.includes(countTag) ? deck.title : `${deck.title} ${countTag}`;
              return (
                <option key={deck.id} value={deck.id}>
                  {label}
                </option>
              );
            })}
          </select>
          {error && <p className="account-status-error" style={{ marginTop: 6 }}>{error}</p>}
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
                  <span className={styles.selectedCornerBadge} aria-hidden="true">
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
                  style={t.bgImage ? { backgroundImage: `url(${t.bgImage})` } : undefined}
                  aria-hidden="true"
                />
                <div className={styles.mapCardScrim} aria-hidden="true" />
                {isActive && (
                  <span className={styles.selectedCornerBadge} aria-hidden="true">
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
            {isLoadingWords ? "Đang nạp từ vựng..." : `Bắt đầu bắn (${wordCount} từ sẵn sàng)`}
          </span>
        </Button>
        <div className={styles.shortcutRow}>
          <span><kbd className={styles.kbd}>Esc</kbd> nhả khóa / tạm dừng</span>
          <span><kbd className={styles.kbd}>Tab</kbd> đổi mục tiêu</span>
          <span><kbd className={styles.kbd}>Enter</kbd> bắn EMP</span>
        </div>
      </div>
    </div>
  );
}
