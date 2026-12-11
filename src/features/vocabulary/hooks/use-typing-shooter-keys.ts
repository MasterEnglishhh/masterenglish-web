import type { MutableRefObject } from "react";
import { apiErrorMessage } from "../../../lib/http/http";
import { completeTypingSession } from "../lib/typing-shooter-client";
import type { EngineCallbacks, TypingShooterEngine } from "../lib/typing-shooter-engine";
import type { TypingShooterAudio } from "../lib/typing-shooter-audio";
import { MAX_SHIELDS } from "../lib/typing-shooter-utils";
import type { ShooterHudSnapshot, ShooterSessionSummary } from "../types/typing-shooter";

export interface VisualEffectsBridge {
  onShot?: (targetX: number, targetY: number, isOverdrive: boolean) => void;
  onExplosion?: (x: number, y: number, points: number, isPowerUp: boolean) => void;
  onEmpWave?: () => void;
  onShieldLost?: () => void;
}

export const INITIAL_SHOOTER_HUD: ShooterHudSnapshot = {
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

export function createShooterCallbacks(
  audioRef: MutableRefObject<TypingShooterAudio | null>,
  vfxRef: MutableRefObject<VisualEffectsBridge | undefined>
): EngineCallbacks {
  return {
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
  };
}

export const VIETNAMESE_CHAR_RE = /[àáạảãâầấậẩẫăằắặẳẵèéẹẻẽêềếệểễìíịỉĩòóọỏõôồốộổỗơờớợởỡùúụủũưừứựửữỳýỵỷỹđ]/i;

export async function submitShooterSummary(
  sessionId: string,
  finalSummary: ShooterSessionSummary
): Promise<
  | { kind: "saved"; score: number | null }
  | { kind: "error"; message: string }
> {
  const res = await completeTypingSession(sessionId, finalSummary);
  if (res.ok) return { kind: "saved", score: res.data.score };
  if (res.reason === "http" && res.status === 409) return { kind: "saved", score: null };
  return {
    kind: "error",
    message:
      res.reason === "http" && res.problem?.detail
        ? res.problem.detail
        : apiErrorMessage(res),
  };
}

export function processShooterKeyDown(
  e: KeyboardEvent,
  engine: TypingShooterEngine,
  audio: TypingShooterAudio | null,
  onPause: () => void,
  onSyncHud: (hud: ShooterHudSnapshot) => void
): void {
  if (
    e.ctrlKey ||
    e.metaKey ||
    e.altKey ||
    e.isComposing ||
    e.key === "Unidentified" ||
    e.key === "Process"
  )
    return;

  if (VIETNAMESE_CHAR_RE.test(e.key)) {
    e.preventDefault();
    engine.imeWarning = true;
    onSyncHud(engine.getHudSnapshot());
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
      audio?.playCountdownTick(false);
    }
    onSyncHud(engine.getHudSnapshot());
    return;
  }

  if (e.key === "Escape" && engine.lockedEnemyId === null && engine.countdownRemainingMs <= 0) {
    onPause();
    return;
  }

  engine.imeWarning = false;
  engine.handleKey(e.key);
  onSyncHud(engine.getHudSnapshot());
}
