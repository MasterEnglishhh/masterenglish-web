"use client";

import {
  Headphones,
  Pause,
  Shield,
  Snowflake,
  Volume2,
  VolumeX,
  Zap,
} from "lucide-react";
import { SHOOTER_THEMES } from "../render/index";
import type {
  ShooterHudSnapshot,
  ShooterThemeId,
} from "../model/typing-shooter";
import styles from "./typing-shooter.module.css";

interface ShooterHudProps {
  hud: ShooterHudSnapshot;
  themeId: ShooterThemeId;
  sfxEnabled: boolean;
  voiceEnabled: boolean;
  onToggleSfx: () => void;
  onToggleVoice: () => void;
  onPause: () => void;
}

export function ShooterHud({
  hud,
  themeId,
  sfxEnabled,
  voiceEnabled,
  onToggleSfx,
  onToggleVoice,
  onPause,
}: ShooterHudProps) {
  const empReady = hud.empCharge >= 100;
  const themeLabel = SHOOTER_THEMES[themeId].label;

  return (
    <div className={styles.hudBar}>
      <div className={styles.hudGroup}>
        <div
          className={styles.shieldRow}
          aria-label={`Còn ${hud.shields} khiên bảo vệ`}
        >
          {Array.from({ length: hud.maxShields }, (_, i) => (
            <Shield
              key={i}
              size={17}
              className={
                i < hud.shields ? styles.shieldActive : styles.shieldLost
              }
            />
          ))}
        </div>
        <span className={styles.hudChip}>Wave {hud.wave}</span>
        <span className={styles.hudScore}>{hud.score.toLocaleString()}</span>
        <span className={styles.hudStat}>{hud.wpm} WPM</span>
        <span className={styles.hudStat}>{hud.accuracy}%</span>
        {hud.combo > 1 && (
          <span
            className={hud.overdrive ? styles.hudOverdrive : styles.hudCombo}
          >
            {hud.combo}x · ×{hud.multiplier}
            {hud.nextComboMilestone ? ` → ${hud.nextComboMilestone}x` : ""}
          </span>
        )}
        {hud.freezeRemainingMs > 0 && (
          <span className={styles.freezeChip}>
            <Snowflake size={13} />
            {(hud.freezeRemainingMs / 1000).toFixed(1)}s
          </span>
        )}
      </div>

      <div className={styles.hudGroup}>
        <span className={styles.themeBadge}>{themeLabel}</span>

        <div
          className={styles.empWrap}
          title="Nhấn Enter khi đầy 100% để kích hoạt EMP"
        >
          <Zap
            size={14}
            className={empReady ? styles.empIconReady : undefined}
          />
          <div
            className={`${styles.empBarWrap} ${empReady ? styles.empReady : ""}`}
          >
            <div
              className={styles.empBarFill}
              style={{ width: `${hud.empCharge}%` }}
            />
          </div>
          {empReady && <span className={styles.empKeyHint}>[Enter]</span>}
        </div>

        <button
          type="button"
          onClick={(e) => {
            e.currentTarget.blur();
            onToggleSfx();
          }}
          aria-label={
            sfxEnabled ? "Tắt hiệu ứng âm thanh" : "Bật hiệu ứng âm thanh"
          }
          title={sfxEnabled ? "SFX: Đang bật" : "SFX: Đang tắt"}
          className={`${styles.hudIconBtn} ${sfxEnabled ? styles.hudIconBtnActive : ""}`}
        >
          {sfxEnabled ? <Volume2 size={16} /> : <VolumeX size={16} />}
        </button>

        <button
          type="button"
          onClick={(e) => {
            e.currentTarget.blur();
            onToggleVoice();
          }}
          aria-label={
            voiceEnabled ? "Tắt giọng đọc từ vựng" : "Bật giọng đọc từ vựng"
          }
          title={voiceEnabled ? "Giọng đọc: Đang bật" : "Giọng đọc: Đang tắt"}
          className={`${styles.hudIconBtn} ${voiceEnabled ? styles.hudIconBtnActive : ""}`}
        >
          <Headphones size={16} />
        </button>

        <button
          type="button"
          onClick={(e) => {
            e.currentTarget.blur();
            onPause();
          }}
          aria-label="Tạm dừng"
          title="Tạm dừng"
          className={styles.hudIconBtn}
        >
          <Pause size={16} />
        </button>
      </div>
    </div>
  );
}
