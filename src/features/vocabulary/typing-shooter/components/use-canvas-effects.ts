import { useEffect, useRef } from "react";
import type { MutableRefObject } from "react";
import { type TypingShooterEngine } from "../engine/typing-shooter-engine";
import { SHOOTER_THEMES } from "../render/index";
import type { ShooterMode, ShooterThemeId } from "../model/typing-shooter";
import {
  type CaptureEffect,
  type FloatingScore,
  type LaserBeam,
  type Particle,
} from "../render/shooter-effects";
export interface ShooterCanvasHandle {
  spawnShot: (targetX: number, targetY: number, isOverdrive: boolean) => void;
  spawnExplosion: (
    x: number,
    y: number,
    points: number,
    isPowerUp: boolean
  ) => void;
  spawnEmpWave: () => void;
  triggerShieldLost: () => void;
}

interface ShooterCanvasProps {
  engineRef: MutableRefObject<TypingShooterEngine | null>;
  mode: ShooterMode;
  themeId: ShooterThemeId;
  canvasHandleRef: MutableRefObject<ShooterCanvasHandle | null>;
}
export function useCanvasEffects({
  themeId,
  canvasHandleRef,
}: ShooterCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const turretXRef = useRef(220);
  const turretAngleRef = useRef(-Math.PI / 4);
  const movePhaseRef = useRef(0);
  const recoilRef = useRef(0);
  const muzzleFlashRef = useRef(0);
  const empWaveRef = useRef(0);
  const damageFlashRef = useRef(0);
  const screenShakeRef = useRef(0);

  const particlesRef = useRef<Particle[]>(
    Array.from({ length: 140 }, () => ({
      active: false,
      x: 0,
      y: 0,
      vx: 0,
      vy: 0,
      life: 0,
      maxLife: 0.42,
      color: "#7dd3fc",
      size: 3,
    }))
  );
  const lasersRef = useRef<LaserBeam[]>(
    Array.from({ length: 24 }, () => ({
      active: false,
      x1: 0,
      y1: 0,
      x2: 0,
      y2: 0,
      life: 0,
      maxLife: 0.1,
      color: "#2dd4bf",
      kind: "SHELL",
    }))
  );
  const capturesRef = useRef<CaptureEffect[]>(
    Array.from({ length: 12 }, () => ({
      active: false,
      x: 0,
      y: 0,
      life: 0,
      maxLife: 0.42,
      color: "#fde047",
      isNet: true,
    }))
  );
  const scoresRef = useRef<FloatingScore[]>(
    Array.from({ length: 16 }, () => ({
      active: false,
      x: 0,
      y: 0,
      text: "",
      life: 0,
    }))
  );

  useEffect(() => {
    const reducedMotion =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const theme = SHOOTER_THEMES[themeId];

    canvasHandleRef.current = {
      spawnShot: (targetX, targetY, isOverdrive) => {
        const canvas = canvasRef.current;
        if (!canvas) return;
        const h = canvas.clientHeight || 560;
        const tx = turretXRef.current;
        const ty = h - 46;
        recoilRef.current = 6;
        muzzleFlashRef.current = 0.065;
        const beam = lasersRef.current.find((b) => !b.active);
        if (beam) {
          const angle = Math.atan2(targetY - 10 - ty, targetX - tx);
          beam.active = true;
          beam.x1 = tx + Math.cos(angle) * 30;
          beam.y1 = ty - 10 + Math.sin(angle) * 30;
          beam.x2 = targetX;
          beam.y2 = targetY - 10;
          beam.life = theme.useCaptureNet
            ? 0.14
            : themeId === "SKY_HUNT"
              ? 0.12
              : 0.09;
          beam.maxLife = beam.life;
          beam.color = isOverdrive ? theme.overdriveBeamColor : theme.beamColor;
          beam.kind = theme.useCaptureNet
            ? "NET"
            : themeId === "SKY_HUNT"
              ? "ARROW"
              : "SHELL";
        }
      },
      spawnExplosion: (x, y, points, isPowerUp) => {
        const count = reducedMotion ? 4 : 16;
        let spawned = 0;
        for (const p of particlesRef.current) {
          if (p.active) continue;
          const angle = (Math.PI * 2 * spawned) / count + Math.random() * 0.3;
          const speed = 65 + Math.random() * 130;
          p.active = true;
          p.x = x;
          p.y = y - 10;
          p.vx = Math.cos(angle) * speed;
          p.vy = Math.sin(angle) * speed;
          p.life = 0.44;
          p.maxLife = 0.44;
          p.color = isPowerUp
            ? "#fbbf24"
            : theme.useCaptureNet
              ? "#bae6fd"
              : "#fef08a";
          p.size = isPowerUp ? 4 : 3;
          spawned += 1;
          if (spawned >= count) break;
        }
        const cap = capturesRef.current.find((c) => !c.active);
        if (cap && !reducedMotion) {
          cap.active = true;
          cap.x = x;
          cap.y = y - 10;
          cap.life = 0.42;
          cap.maxLife = 0.42;
          cap.color = isPowerUp ? "#fbbf24" : theme.beamColor;
          cap.isNet = theme.useCaptureNet;
        }
        const scoreItem = scoresRef.current.find((s) => !s.active);
        if (scoreItem) {
          scoreItem.active = true;
          scoreItem.x = x;
          scoreItem.y = y - 24;
          scoreItem.text = `+${points}`;
          scoreItem.life = 0.65;
        }
      },
      spawnEmpWave: () => {
        empWaveRef.current = 0.48;
      },
      triggerShieldLost: () => {
        damageFlashRef.current = 0.45;
        screenShakeRef.current = 0.28;
      },
    };
    return () => {
      canvasHandleRef.current = null;
    };
  }, [canvasHandleRef, themeId]);

  return {
    canvasRef,
    turretXRef,
    turretAngleRef,
    movePhaseRef,
    recoilRef,
    muzzleFlashRef,
    empWaveRef,
    damageFlashRef,
    screenShakeRef,
    particlesRef,
    lasersRef,
    capturesRef,
    scoresRef,
  };
}
