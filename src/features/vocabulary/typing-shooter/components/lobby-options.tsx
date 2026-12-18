"use client";

import { Mascot, type MascotExpression } from "@/components/shared/mascot";
import {
  Brain,
  Crosshair,
  Flame,
  Gauge,
  Infinity as InfinityIcon,
  Shuffle,
  Sparkles,
  Target,
  Trophy,
  Waves,
  Wind,
  Zap,
} from "lucide-react";
import type { ReactNode } from "react";
import type { TypingSessionSummaryDto } from "../api/typing-shooter.api";
import type {
  ShooterDifficulty,
  ShooterMode,
  ShooterThemeChoice,
} from "../model/typing-shooter";
import styles from "./typing-shooter.module.css";
export const MODES: {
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

export const DIFFICULTIES: {
  id: ShooterDifficulty;
  title: string;
  icon: ReactNode;
  activeClass: string;
}[] = [
  {
    id: "RELAXED",
    title: "Thư giãn",
    icon: <Wind size={15} />,
    activeClass: styles.diffRelaxedActive,
  },
  {
    id: "STANDARD",
    title: "Tiêu chuẩn",
    icon: <Crosshair size={15} />,
    activeClass: styles.diffStandardActive,
  },
  {
    id: "HARD",
    title: "Áp lực",
    icon: <Flame size={15} />,
    activeClass: styles.diffHardActive,
  },
];

export const THEMES: {
  id: ShooterThemeChoice;
  title: string;
  sub: string;
  icon: ReactNode;
  bgImage?: string;
}[] = [
  {
    id: "AUTO",
    title: "Ngẫu nhiên",
    sub: "Đổi map mỗi ván",
    icon: <Shuffle size={16} />,
  },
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

export function LobbyBanner({
  mode,
  record,
}: {
  mode: ShooterMode;
  record: TypingSessionSummaryDto | null;
}) {
  const activeMode = MODES.find((m) => m.id === mode) ?? MODES[0];

  return (
    <div className={styles.heroBanner}>
      <span
        className={`${styles.heroSticker} ${styles.heroSticker1}`}
        aria-hidden="true"
      >
        <Sparkles size={18} />
      </span>
      <span
        className={`${styles.heroSticker} ${styles.heroSticker2}`}
        aria-hidden="true"
      >
        <Crosshair size={20} />
      </span>
      <span
        className={`${styles.floatingWord} ${styles.floatingWord1}`}
        aria-hidden="true"
      >
        rocket
      </span>
      <span
        className={`${styles.floatingWord} ${styles.floatingWord2}`}
        aria-hidden="true"
      >
        velocity
      </span>
      <span
        className={`${styles.floatingWord} ${styles.floatingWord3}`}
        aria-hidden="true"
      >
        horizon
      </span>

      <div className={styles.heroMascotGlow}>
        <div className={styles.heroMascotWrap}>
          <Mascot
            expression={activeMode.expression}
            idSuffix="-lobby"
            className={styles.heroMascot}
          />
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
  );
}
