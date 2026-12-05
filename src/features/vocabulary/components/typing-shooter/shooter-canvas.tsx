"use client";

import { useEffect, useRef } from "react";
import type { MutableRefObject } from "react";
import type { TypingShooterEngine } from "../../lib/typing-shooter-engine";
import {
  createStarfield,
  createThemeSprites,
  drawThemeBackground,
  drawThemeTurret,
  SHOOTER_THEMES,
} from "../../lib/typing-shooter-themes";
import type { ShooterEnemy, ShooterMode, ShooterThemeId } from "../../types/typing-shooter";
import styles from "./typing-shooter.module.css";

interface Particle {
  active: boolean;
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  color: string;
  size: number;
}

interface LaserBeam {
  active: boolean;
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  life: number;
  color: string;
}

interface ShockwaveRing {
  active: boolean;
  x: number;
  y: number;
  life: number;
  maxLife: number;
  color: string;
}

interface FloatingScore {
  active: boolean;
  x: number;
  y: number;
  text: string;
  life: number;
}

export interface ShooterCanvasHandle {
  spawnShot: (targetX: number, targetY: number, isOverdrive: boolean) => void;
  spawnExplosion: (x: number, y: number, points: number, isPowerUp: boolean) => void;
  spawnEmpWave: () => void;
}

interface ShooterCanvasProps {
  engineRef: MutableRefObject<TypingShooterEngine | null>;
  mode: ShooterMode;
  themeId: ShooterThemeId;
  canvasHandleRef: MutableRefObject<ShooterCanvasHandle | null>;
}

export function ShooterCanvas({ engineRef, mode, themeId, canvasHandleRef }: ShooterCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const turretAngleRef = useRef(-Math.PI / 2);
  const muzzleFlashRef = useRef(0);
  const empWaveRef = useRef(0);

  const particlesRef = useRef<Particle[]>(
    Array.from({ length: 160 }, () => ({
      active: false, x: 0, y: 0, vx: 0, vy: 0, life: 0, maxLife: 0.4, color: "#5a54e8", size: 3,
    })),
  );
  const lasersRef = useRef<LaserBeam[]>(
    Array.from({ length: 32 }, () => ({
      active: false, x1: 0, y1: 0, x2: 0, y2: 0, life: 0, color: "#38bdf8",
    })),
  );
  const ringsRef = useRef<ShockwaveRing[]>(
    Array.from({ length: 12 }, () => ({
      active: false, x: 0, y: 0, life: 0, maxLife: 0.28, color: "#34d399",
    })),
  );
  const scoresRef = useRef<FloatingScore[]>(
    Array.from({ length: 16 }, () => ({ active: false, x: 0, y: 0, text: "", life: 0 })),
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
        const w = canvas.clientWidth || 860;
        const h = canvas.clientHeight || 520;
        muzzleFlashRef.current = 0.06;
        const beam = lasersRef.current.find((b) => !b.active);
        if (beam) {
          beam.active = true;
          beam.x1 = w / 2;
          beam.y1 = h - 38;
          beam.x2 = targetX;
          beam.y2 = targetY - 12;
          beam.life = 0.085;
          beam.color = isOverdrive ? theme.overdriveBeamColor : theme.beamColor;
        }
      },
      spawnExplosion: (x, y, points, isPowerUp) => {
        const count = reducedMotion ? 4 : 16;
        let spawned = 0;
        for (const p of particlesRef.current) {
          if (p.active) continue;
          const angle = (Math.PI * 2 * spawned) / count + Math.random() * 0.3;
          const speed = 70 + Math.random() * 140;
          p.active = true;
          p.x = x;
          p.y = y - 16;
          p.vx = Math.cos(angle) * speed;
          p.vy = Math.sin(angle) * speed;
          p.life = 0.42;
          p.maxLife = 0.42;
          p.color = isPowerUp ? "#fbbf24" : "#34d399";
          p.size = isPowerUp ? 4 : 3;
          spawned += 1;
          if (spawned >= count) break;
        }
        const ring = ringsRef.current.find((r) => !r.active);
        if (ring && !reducedMotion) {
          ring.active = true;
          ring.x = x;
          ring.y = y - 16;
          ring.life = 0.28;
          ring.maxLife = 0.28;
          ring.color = isPowerUp ? "#fbbf24" : theme.beamColor;
        }
        const scoreItem = scoresRef.current.find((s) => !s.active);
        if (scoreItem) {
          scoreItem.active = true;
          scoreItem.x = x;
          scoreItem.y = y - 24;
          scoreItem.text = `+${points}`;
          scoreItem.life = 0.55;
        }
      },
      spawnEmpWave: () => {
        empWaveRef.current = 0.45;
      },
    };

    return () => {
      canvasHandleRef.current = null;
    };
  }, [canvasHandleRef, themeId]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const theme = SHOOTER_THEMES[themeId];
    const sprites = createThemeSprites(themeId);
    const stars = createStarfield(54);

    const resizeCanvas = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = canvas.clientWidth || 860;
      const h = canvas.clientHeight || 520;
      canvas.width = Math.floor(w * dpr);
      canvas.height = Math.floor(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      engineRef.current?.resize(w, h);
    };

    resizeCanvas();
    window.addEventListener("resize", resizeCanvas);

    let rafId = 0;
    let lastTime = performance.now();

    const drawReticle = (cx: number, cy: number, pulse: number) => {
      const r = 24 + Math.sin(pulse * 6) * 2;
      const arm = 7;
      ctx.strokeStyle = "#d8ff66";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(cx - r, cy - r + arm); ctx.lineTo(cx - r, cy - r); ctx.lineTo(cx - r + arm, cy - r);
      ctx.moveTo(cx + r - arm, cy - r); ctx.lineTo(cx + r, cy - r); ctx.lineTo(cx + r, cy - r + arm);
      ctx.moveTo(cx - r, cy + r - arm); ctx.lineTo(cx - r, cy + r); ctx.lineTo(cx - r + arm, cy + r);
      ctx.moveTo(cx + r - arm, cy + r); ctx.lineTo(cx + r, cy + r); ctx.lineTo(cx + r, cy + r - arm);
      ctx.stroke();
    };

    const drawEnemy = (enemy: ShooterEnemy, isLocked: boolean, w: number, timeSec: number) => {
      const word = enemy.word.normalizedWord;
      const swayX =
        themeId === "SKY_BALLOON" && !reducedMotion ? Math.sin(timeSec * 2.2 + enemy.id) * 6 : 0;
      const shakeX = enemy.shakeRemainingMs > 0 ? Math.sin(enemy.shakeRemainingMs * 0.25) * 4 : 0;
      const drawY = enemy.y - enemy.knockbackOffset;

      const tileW = 17;
      const gap = 3;
      const totalTilesW = word.length * (tileW + gap) - gap;
      const cardW = Math.max(totalTilesW + 16, 86);
      const clampedBoxX = Math.max(8, Math.min(enemy.x + swayX - cardW / 2, w - cardW - 8));
      const centerX = clampedBoxX + cardW / 2;

      const sprite = sprites[enemy.kind];
      const spriteY = drawY - 26;
      if (enemy.flashRemainingMs > 0) ctx.globalAlpha = 0.65;
      ctx.drawImage(sprite, centerX - 24, spriteY - 24, 48, 48);
      ctx.globalAlpha = 1;

      if (isLocked) drawReticle(centerX, spriteY, timeSec);

      // Letter Tiles
      const tilesStartX = centerX - totalTilesW / 2;
      const tileY = drawY + 2;
      ctx.font = "700 13.5px ui-monospace, SFMono-Regular, Menlo, monospace";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";

      for (let i = 0; i < word.length; i++) {
        const isTyped = i < enemy.typedIndex;
        const isNext = i === enemy.typedIndex && isLocked;
        const isErrorShake = isNext && enemy.shakeRemainingMs > 0;
        const tx = tilesStartX + i * (tileW + gap) + (isErrorShake ? shakeX : 0);

        ctx.fillStyle = isTyped
          ? "rgba(16, 185, 129, 0.28)"
          : isErrorShake
            ? "rgba(239, 68, 68, 0.42)"
            : isNext
              ? "rgba(90, 84, 232, 0.35)"
              : "rgba(15, 23, 42, 0.85)";
        ctx.beginPath();
        ctx.roundRect(tx, tileY, tileW, 21, 5);
        ctx.fill();

        ctx.lineWidth = isNext ? 1.6 : 1;
        ctx.strokeStyle = isTyped
          ? "#34d399"
          : isErrorShake
            ? "#f87171"
            : isNext
              ? "#d8ff66"
              : "rgba(148, 163, 184, 0.32)";
        ctx.stroke();

        const ch =
          i < enemy.typedIndex || i < enemy.revealedCount
            ? word[i]
            : mode === "RECALL_RAIN" || enemy.kind === "CIPHER"
              ? "_"
              : word[i];
        ctx.fillStyle = isTyped ? "#6ee7b7" : isNext ? "#d8ff66" : "#f8fafc";
        ctx.fillText(ch, tx + tileW / 2, tileY + 11);
      }

      // Meaning pill
      ctx.font = "600 11px system-ui, -apple-system, sans-serif";
      const meaning =
        enemy.word.meaningVi.length > 24
          ? `${enemy.word.meaningVi.slice(0, 23)}…`
          : enemy.word.meaningVi;
      const mW = Math.min(ctx.measureText(meaning).width + 14, cardW + 24);
      ctx.fillStyle = "rgba(15, 23, 42, 0.72)";
      ctx.beginPath();
      ctx.roundRect(centerX - mW / 2, tileY + 24, mW, 17, 6);
      ctx.fill();
      ctx.fillStyle = "#e2e8f0";
      ctx.fillText(meaning, centerX, tileY + 32.5);
    };

    const render = (now: number) => {
      const dt = Math.min((now - lastTime) / 1000, 0.05);
      lastTime = now;
      const timeSec = now / 1000;
      const w = canvas.clientWidth || 860;
      const h = canvas.clientHeight || 520;
      const engine = engineRef.current;
      const wave = engine?.wave ?? 1;
      const isOverdrive = (engine?.combo ?? 0) >= 25;

      drawThemeBackground(ctx, theme, w, h, wave, stars, dt, timeSec, isOverdrive, reducedMotion);

      if (engine && engine.freezeRemainingMs > 0) {
        ctx.fillStyle = "rgba(56, 189, 248, 0.1)";
        ctx.fillRect(0, 0, w, h);
      }

      // Energy Dome shield line + localized danger glow
      const dangerEnemies = engine?.enemies.filter((e) => e.y > h * 0.68) ?? [];
      ctx.strokeStyle = dangerEnemies.length > 0 ? "rgba(251, 146, 60, 0.72)" : "rgba(129, 140, 248, 0.28)";
      ctx.lineWidth = dangerEnemies.length > 0 ? 2.4 : 1.5;
      ctx.beginPath();
      ctx.moveTo(0, h - 54);
      ctx.quadraticCurveTo(w / 2, h - 82, w, h - 54);
      ctx.stroke();

      for (const de of dangerEnemies) {
        const intensity = Math.min(1, (de.y - h * 0.68) / (h * 0.25));
        const glow = ctx.createRadialGradient(de.x, h - 62, 4, de.x, h - 62, 68);
        glow.addColorStop(0, `rgba(239, 68, 68, ${0.42 * intensity})`);
        glow.addColorStop(1, "rgba(239, 68, 68, 0)");
        ctx.fillStyle = glow;
        ctx.fillRect(de.x - 68, h - 130, 136, 120);
      }

      if (empWaveRef.current > 0) {
        empWaveRef.current = Math.max(0, empWaveRef.current - dt);
        const progress = 1 - empWaveRef.current / 0.45;
        ctx.strokeStyle = `rgba(216, 255, 102, ${1 - progress})`;
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.arc(w / 2, h - 36, progress * w * 0.75, Math.PI, 0);
        ctx.stroke();
      }

      const locked = engine?.enemies.find((e) => e.id === engine.lockedEnemyId) ?? null;
      const targetAngle = locked ? Math.atan2(locked.y - 26 - (h - 36), locked.x - w / 2) : -Math.PI / 2;
      turretAngleRef.current += (targetAngle - turretAngleRef.current) * (1 - Math.exp(-20 * dt));

      if (locked) {
        ctx.strokeStyle = "rgba(216, 255, 102, 0.22)";
        ctx.lineWidth = 1.5;
        ctx.setLineDash([5, 5]);
        ctx.beginPath();
        ctx.moveTo(w / 2, h - 36);
        ctx.lineTo(locked.x, locked.y - 24);
        ctx.stroke();
        ctx.setLineDash([]);
      }

      for (const beam of lasersRef.current) {
        if (!beam.active) continue;
        beam.life -= dt;
        if (beam.life <= 0) { beam.active = false; continue; }
        ctx.globalAlpha = 0.35;
        ctx.strokeStyle = beam.color;
        ctx.lineWidth = 7;
        ctx.beginPath(); ctx.moveTo(beam.x1, beam.y1); ctx.lineTo(beam.x2, beam.y2); ctx.stroke();
        ctx.globalAlpha = 1;
        ctx.strokeStyle = "#ffffff";
        ctx.lineWidth = 2;
        ctx.beginPath(); ctx.moveTo(beam.x1, beam.y1); ctx.lineTo(beam.x2, beam.y2); ctx.stroke();
      }

      for (const ring of ringsRef.current) {
        if (!ring.active) continue;
        ring.life -= dt;
        if (ring.life <= 0) { ring.active = false; continue; }
        const p = 1 - ring.life / ring.maxLife;
        ctx.strokeStyle = ring.color;
        ctx.globalAlpha = 1 - p;
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.arc(ring.x, ring.y, 10 + p * 46, 0, Math.PI * 2);
        ctx.stroke();
        ctx.globalAlpha = 1;
      }

      if (engine) {
        for (const enemy of engine.enemies) drawEnemy(enemy, enemy.id === engine.lockedEnemyId, w, timeSec);
      }

      for (const p of particlesRef.current) {
        if (!p.active) continue;
        p.life -= dt;
        if (p.life <= 0) { p.active = false; continue; }
        p.x += p.vx * dt; p.y += p.vy * dt; p.vx *= 0.94; p.vy *= 0.94;
        ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
        ctx.fillStyle = p.color;
        ctx.beginPath(); ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2); ctx.fill();
        ctx.globalAlpha = 1;
      }

      ctx.font = "800 14px system-ui, sans-serif";
      ctx.textAlign = "center";
      for (const s of scoresRef.current) {
        if (!s.active) continue;
        s.life -= dt;
        if (s.life <= 0) { s.active = false; continue; }
        s.y -= 28 * dt;
        ctx.globalAlpha = Math.min(1, s.life * 2);
        ctx.fillStyle = "#d8ff66";
        ctx.fillText(s.text, s.x, s.y);
        ctx.globalAlpha = 1;
      }

      if (muzzleFlashRef.current > 0) muzzleFlashRef.current = Math.max(0, muzzleFlashRef.current - dt);
      drawThemeTurret(ctx, themeId, w / 2, h - 30, turretAngleRef.current, muzzleFlashRef.current, timeSec);

      rafId = requestAnimationFrame(render);
    };

    rafId = requestAnimationFrame(render);
    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener("resize", resizeCanvas);
    };
  }, [engineRef, mode, themeId]);

  return <canvas ref={canvasRef} className={styles.canvas} aria-label="Sân chơi Word Strike" />;
}
