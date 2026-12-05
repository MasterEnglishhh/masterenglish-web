"use client";

import { Mascot, type MascotExpression } from "@/components/mascot";
import type { TypingSessionSummaryDto } from "../../lib/typing-shooter-client";
import { SHOOTER_THEMES } from "../../lib/typing-shooter-themes";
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
  onSelectTheme: (choice: ShooterThemeChoice) => void;
  wordCount: number;
  isLoadingWords: boolean;
  error: string | null;
  record: TypingSessionSummaryDto | null;
  onStart: () => void;
}

const MODES: { id: ShooterMode; title: string; desc: string; expression: MascotExpression }[] = [
  {
    id: "SPEED_STRIKE",
    title: "Speed Strike",
    desc: "Hiện sẵn từ tiếng Anh + nghĩa Việt. Rèn phản xạ gõ nhanh và ghép mặt chữ.",
    expression: "happy",
  },
  {
    id: "RECALL_RAIN",
    title: "Recall Rain",
    desc: "Chỉ hiện nghĩa tiếng Việt + ô trống. Hé lộ dần chữ cái khi rơi sâu để ép nhớ chủ động.",
    expression: "thinking",
  },
  {
    id: "ENDLESS",
    title: "Endless Survival",
    desc: "Không giới hạn màn, tự đưa lại từ vừa sai và tăng tốc để đua kỷ lục WPM.",
    expression: "celebrating",
  },
];

const DIFFICULTIES: { id: ShooterDifficulty; title: string; desc: string }[] = [
  { id: "RELAXED", title: "Thư giãn", desc: "Tốc độ chậm, phù hợp làm quen từ mới." },
  { id: "STANDARD", title: "Tiêu chuẩn", desc: "Nhịp độ cân bằng giữa phản xạ và ghi nhớ." },
  { id: "HARD", title: "Áp lực", desc: "Rơi nhanh, mật độ cao cho người gõ thành thạo." },
];

const THEME_OPTIONS: { id: ShooterThemeChoice; title: string; desc: string }[] = [
  { id: "AUTO", title: "Ngẫu nhiên mỗi ván", desc: "Tự đổi chủ đề khác nhau sau mỗi ván chơi." },
  { id: "STAR_GUARDIAN", title: SHOOTER_THEMES.STAR_GUARDIAN.label, desc: SHOOTER_THEMES.STAR_GUARDIAN.shortDesc },
  { id: "COSMIC_ARCADE", title: SHOOTER_THEMES.COSMIC_ARCADE.label, desc: SHOOTER_THEMES.COSMIC_ARCADE.shortDesc },
  { id: "SKY_BALLOON", title: SHOOTER_THEMES.SKY_BALLOON.label, desc: SHOOTER_THEMES.SKY_BALLOON.shortDesc },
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
  onSelectTheme,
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

      <div>
        <div className={styles.sectionLabel}>1. Chọn bộ thẻ từ vựng</div>
        <select
          className={styles.select}
          value={selectedDeckId}
          onChange={(e) => onSelectDeck(e.target.value)}
          aria-label="Chọn bộ thẻ từ vựng"
        >
          {decks.map((deck) => (
            <option key={deck.id} value={deck.id}>
              {deck.title} ({deck.cardCount} từ)
            </option>
          ))}
        </select>
        {error && <p className="account-status-error" style={{ marginTop: 8 }}>{error}</p>}
      </div>

      <div>
        <div className={styles.sectionLabel}>2. Chọn chế độ chơi</div>
        <div className={styles.optionGrid}>
          {MODES.map((m) => (
            <button
              key={m.id}
              type="button"
              onClick={() => onSelectMode(m.id)}
              className={`${styles.optionCard} ${mode === m.id ? styles.optionCardActive : ""}`}
            >
              <div className={styles.optionTitle}>{m.title}</div>
              <div className={styles.optionDesc}>{m.desc}</div>
            </button>
          ))}
        </div>
      </div>

      <div>
        <div className={styles.sectionLabel}>3. Tốc độ khởi điểm</div>
        <div className={styles.optionGrid}>
          {DIFFICULTIES.map((d) => (
            <button
              key={d.id}
              type="button"
              onClick={() => onSelectDifficulty(d.id)}
              className={`${styles.optionCard} ${difficulty === d.id ? styles.optionCardActive : ""}`}
            >
              <div className={styles.optionTitle}>{d.title}</div>
              <div className={styles.optionDesc}>{d.desc}</div>
            </button>
          ))}
        </div>
      </div>

      <div>
        <div className={styles.sectionLabel}>4. Giao diện sân chơi</div>
        <div className={styles.themeGrid}>
          {THEME_OPTIONS.map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => onSelectTheme(t.id)}
              className={`${styles.optionCard} ${themeChoice === t.id ? styles.optionCardActive : ""}`}
            >
              <div className={styles.optionTitle}>{t.title}</div>
              <div className={styles.optionDesc}>{t.desc}</div>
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
          {isLoadingWords ? "Đang nạp từ vựng..." : `Bắt đầu bắn (${wordCount} từ sẵn sàng)`}
        </button>
        <span style={{ fontSize: "0.84rem", color: "var(--ink-muted, #55597a)" }}>
          Mẹo: Nhấn <strong>Esc</strong> để nhả khóa mục tiêu • <strong>Enter</strong> để bắn EMP khi đầy
        </span>
      </div>
    </div>
  );
}
