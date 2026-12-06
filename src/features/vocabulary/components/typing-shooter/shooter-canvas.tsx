"use client";

import { useEffect, useRef } from "react";
import type { MutableRefObject } from "react";
import { DEFENSE_LINE_X, type TypingShooterEngine } from "../../lib/typing-shooter-engine";
import {
  createBubbles,
  createColorfulFishVariants,
  createThemeSprites,
  drawThemeBackground,
  drawThemeTurret,
  SHOOTER_THEMES,
} from "../../lib/shooter-themes";
import type { ShooterEnemy, ShooterMode, ShooterThemeId } from "../../types/typing-shooter";
import styles from "./typing-shooter.module.css";

interface Particle {
  active: boolean; x: number; y: number; vx: number; vy: number;
  life: number; maxLife: number; color: string; size: number;
}
interface LaserBeam {
  active: boolean;
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  life: number;
  maxLife: number;
  color: string;
  kind: "NET" | "ARROW" | "SHELL";
}
interface CaptureEffect {
  active: boolean; x: number; y: number; life: number; maxLife: number; color: string; isNet: boolean;
}
interface FloatingScore {
  active: boolean; x: number; y: number; text: string; life: number;
}

export interface ShooterCanvasHandle {
  spawnShot: (targetX: number, targetY: number, isOverdrive: boolean) => void;
  spawnExplosion: (x: number, y: number, points: number, isPowerUp: boolean) => void;
  spawnEmpWave: () => void;
  triggerShieldLost: () => void;
}

interface ShooterCanvasProps {
  engineRef: MutableRefObject<TypingShooterEngine | null>;
  mode: ShooterMode;
  themeId: ShooterThemeId;
  canvasHandleRef: MutableRefObject<ShooterCanvasHandle | null>;
}

function drawConeNetBeam(ctx: CanvasRenderingContext2D, b: LaserBeam) {
  const dx = b.x2 - b.x1;
  const dy = b.y2 - b.y1;
  const dist = Math.hypot(dx, dy);
  const baseAngle = Math.atan2(dy, dx);
  const spread = 0.28;

  ctx.save();
  ctx.strokeStyle = "#67e8f9";
  ctx.lineWidth = 1.6;
  ctx.globalAlpha = 0.85;
  for (let i = -3; i <= 3; i++) {
    const a = baseAngle + (i / 3) * spread;
    ctx.beginPath();
    ctx.moveTo(b.x1, b.y1);
    ctx.lineTo(b.x1 + Math.cos(a) * dist, b.y1 + Math.sin(a) * dist);
    ctx.stroke();
  }
  for (let r = 0.25; r <= 1; r += 0.25) {
    ctx.beginPath();
    ctx.arc(b.x1, b.y1, dist * r, baseAngle - spread, baseAngle + spread);
    ctx.stroke();
  }
  ctx.restore();
}

function drawArrowBeam(ctx: CanvasRenderingContext2D, b: LaserBeam) {
  const progress = 1 - b.life / b.maxLife;
  const px = b.x1 + (b.x2 - b.x1) * progress;
  const py = b.y1 + (b.y2 - b.y1) * progress;
  const angle = Math.atan2(b.y2 - b.y1, b.x2 - b.x1);

  ctx.save();
  ctx.globalAlpha = 0.35;
  ctx.strokeStyle = "#fde047";
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(b.x1, b.y1);
  ctx.lineTo(px, py);
  ctx.stroke();

  ctx.globalAlpha = 1;
  ctx.translate(px, py);
  ctx.rotate(angle);
  ctx.strokeStyle = "#fef08a";
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.moveTo(-24, 0);
  ctx.lineTo(6, 0);
  ctx.stroke();

  ctx.fillStyle = "#ffffff";
  ctx.beginPath();
  ctx.moveTo(11, 0);
  ctx.lineTo(2, -4.5);
  ctx.lineTo(2, 4.5);
  ctx.closePath();
  ctx.fill();

  ctx.strokeStyle = "#f8fafc";
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(-22, 0); ctx.lineTo(-27, -4);
  ctx.moveTo(-22, 0); ctx.lineTo(-27, 4);
  ctx.stroke();
  ctx.restore();
}

export function ShooterCanvas({ engineRef, mode, themeId, canvasHandleRef }: ShooterCanvasProps) {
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
      active: false, x: 0, y: 0, vx: 0, vy: 0, life: 0, maxLife: 0.42, color: "#7dd3fc", size: 3,
    })),
  );
  const lasersRef = useRef<LaserBeam[]>(
    Array.from({ length: 24 }, () => ({
      active: false, x1: 0, y1: 0, x2: 0, y2: 0, life: 0, maxLife: 0.1, color: "#2dd4bf", kind: "SHELL",
    })),
  );
  const capturesRef = useRef<CaptureEffect[]>(
    Array.from({ length: 12 }, () => ({
      active: false, x: 0, y: 0, life: 0, maxLife: 0.42, color: "#fde047", isNet: true,
    })),
  );
  const scoresRef = useRef<FloatingScore[]>(
    Array.from({ length: 16 }, () => ({ active: false, x: 0, y: 0, text: "", life: 0 })),
  );

  useEffect(() => {
    const reducedMotion =
      typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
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
          beam.life = theme.useCaptureNet ? 0.14 : themeId === "SKY_HUNT" ? 0.12 : 0.09;
          beam.maxLife = beam.life;
          beam.color = isOverdrive ? theme.overdriveBeamColor : theme.beamColor;
          beam.kind = theme.useCaptureNet ? "NET" : themeId === "SKY_HUNT" ? "ARROW" : "SHELL";
        }
      },
      spawnExplosion: (x, y, points, isPowerUp) => {
        const count = reducedMotion ? 4 : 16;
        let spawned = 0;
        for (const p of particlesRef.current) {
          if (p.active) continue;
          const angle = (Math.PI * 2 * spawned) / count + Math.random() * 0.3;
          const speed = 65 + Math.random() * 130;
          p.active = true; p.x = x; p.y = y - 10;
          p.vx = Math.cos(angle) * speed; p.vy = Math.sin(angle) * speed;
          p.life = 0.44; p.maxLife = 0.44;
          p.color = isPowerUp ? "#fbbf24" : theme.useCaptureNet ? "#bae6fd" : "#fef08a";
          p.size = isPowerUp ? 4 : 3;
          spawned += 1;
          if (spawned >= count) break;
        }
        const cap = capturesRef.current.find((c) => !c.active);
        if (cap && !reducedMotion) {
          cap.active = true; cap.x = x; cap.y = y - 10;
          cap.life = 0.42; cap.maxLife = 0.42;
          cap.color = isPowerUp ? "#fbbf24" : theme.beamColor;
          cap.isNet = theme.useCaptureNet;
        }
        const scoreItem = scoresRef.current.find((s) => !s.active);
        if (scoreItem) {
          scoreItem.active = true; scoreItem.x = x; scoreItem.y = y - 24;
          scoreItem.text = `+${points}`; scoreItem.life = 0.65;
        }
      },
      spawnEmpWave: () => { empWaveRef.current = 0.48; },
      triggerShieldLost: () => {
        damageFlashRef.current = 0.45;
        screenShakeRef.current = 0.28;
      },
    };
    return () => { canvasHandleRef.current = null; };
  }, [canvasHandleRef, themeId]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const theme = SHOOTER_THEMES[themeId];
    const sprites = createThemeSprites(themeId);
    const colorfulFish = themeId === "FISH_CATCH" ? createColorfulFishVariants() : null;
    const bubbles = createBubbles(48);

    const bgImg = new Image();
    bgImg.src = theme.bgImagePath;

    const resizeCanvas = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = canvas.clientWidth || 860;
      const h = canvas.clientHeight || 560;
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
      const r = 27 + Math.sin(pulse * 6) * 2;
      const arm = 8;
      ctx.strokeStyle = "#fde047";
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(cx - r, cy - r + arm); ctx.lineTo(cx - r, cy - r); ctx.lineTo(cx - r + arm, cy - r);
      ctx.moveTo(cx + r - arm, cy - r); ctx.lineTo(cx + r, cy - r); ctx.lineTo(cx + r, cy - r + arm);
      ctx.moveTo(cx - r, cy + r - arm); ctx.lineTo(cx - r, cy + r); ctx.lineTo(cx - r + arm, cy + r);
      ctx.moveTo(cx + r - arm, cy + r); ctx.lineTo(cx + r, cy + r); ctx.lineTo(cx + r, cy + r - arm);
      ctx.stroke();
    };

    const drawEnemy = (enemy: ShooterEnemy, isLocked: boolean, w: number, timeSec: number) => {
      const word = enemy.word.normalizedWord;
      const swimAmp = reducedMotion ? 0 : themeId === "FISH_CATCH" ? 6.5 : 3.5;
      const swimFreq = themeId === "FISH_CATCH" ? 3.2 : 2.4;
      const swimY = Math.sin(timeSec * swimFreq + enemy.id) * swimAmp;
      const tilt = reducedMotion ? 0 : Math.cos(timeSec * swimFreq + enemy.id) * 0.12;
      const shakeX = enemy.shakeRemainingMs > 0 ? Math.sin(enemy.shakeRemainingMs * 0.25) * 4 : 0;

      const tileW = 18;
      const gap = 3;
      const totalTilesW = word.length * (tileW + gap) - gap;
      const cardW = Math.max(totalTilesW + 14, 84);
      const centerX = Math.max(DEFENSE_LINE_X + cardW / 2 + 6, Math.min(enemy.x + enemy.knockbackOffset, w - cardW / 2 - 8));
      const spriteY = enemy.y - 12 + swimY;

      ctx.fillStyle = "rgba(0, 0, 0, 0.22)";
      ctx.beginPath();
      ctx.ellipse(centerX, spriteY + 19, enemy.kind === "CARRIER" ? 30 : 20, 5.5, 0, 0, Math.PI * 2);
      ctx.fill();

      const frameIdx = reducedMotion ? 0 : Math.floor(timeSec * 6.5 + enemy.id) % 2;
      const sprite =
        colorfulFish && enemy.kind === "SCOUT"
          ? colorfulFish.scout[enemy.id % colorfulFish.scout.length][frameIdx]
          : colorfulFish && enemy.kind === "CRUISER"
            ? colorfulFish.cruiser[enemy.id % colorfulFish.cruiser.length][frameIdx]
            : sprites[enemy.kind][frameIdx];
      const drawSize = enemy.kind === "CARRIER" ? 86 : 64;

      ctx.save();
      ctx.translate(centerX, spriteY);
      ctx.rotate(tilt);
      if (enemy.flashRemainingMs > 0) ctx.globalAlpha = 0.65;
      ctx.drawImage(sprite, -drawSize / 2, -drawSize / 2, drawSize, drawSize);
      ctx.restore();
      ctx.globalAlpha = 1;

      if (isLocked) drawReticle(centerX, spriteY, timeSec);

      // Badge nhận diện Boss / Power-up / Tàng hình
      if (enemy.kind === "CARRIER") {
        ctx.font = "800 10px system-ui, sans-serif";
        ctx.textAlign = "center";
        ctx.fillStyle = "#dc2626";
        ctx.beginPath();
        ctx.roundRect(centerX - 22, spriteY - 48, 44, 15, 5);
        ctx.fill();
        ctx.fillStyle = "#ffffff";
        ctx.fillText("BOSS", centerX, spriteY - 40);
      } else if (enemy.kind === "SUPPLY_DRONE" && enemy.powerUp) {
        const badgeLabel =
          enemy.powerUp === "FREEZE"
            ? "ĐÓNG BĂNG"
            : enemy.powerUp === "SHIELD"
              ? "+1 KHIÊN"
              : "GỢI Ý";
        const badgeColor =
          enemy.powerUp === "FREEZE"
            ? "#0284c7"
            : enemy.powerUp === "SHIELD"
              ? "#059669"
              : "#d97706";
        ctx.save();
        ctx.strokeStyle = "rgba(251, 191, 36, 0.75)";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(centerX, spriteY, 30, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();

        ctx.font = "800 10px system-ui, sans-serif";
        ctx.textAlign = "center";
        const bw = ctx.measureText(badgeLabel).width + 12;
        ctx.fillStyle = badgeColor;
        ctx.beginPath();
        ctx.roundRect(centerX - bw / 2, spriteY - 44, bw, 15, 5);
        ctx.fill();
        ctx.fillStyle = "#ffffff";
        ctx.fillText(badgeLabel, centerX, spriteY - 36);
      } else if (enemy.kind === "CIPHER" && enemy.revealedCount < word.length && enemy.typedIndex < 2) {
        ctx.font = "800 10px system-ui, sans-serif";
        ctx.textAlign = "center";
        ctx.fillStyle = "#7c3aed";
        ctx.beginPath();
        ctx.roundRect(centerX - 18, spriteY - 42, 36, 14, 5);
        ctx.fill();
        ctx.fillStyle = "#ffffff";
        ctx.fillText("ẨN", centerX, spriteY - 34.5);
      }

      // Cream-colored wooden Letter Tiles
      const tilesStartX = centerX - totalTilesW / 2;
      const tileY = enemy.y + 15;
      ctx.font = "800 13.5px ui-monospace, SFMono-Regular, Menlo, monospace";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";

      for (let i = 0; i < word.length; i++) {
        const isTyped = i < enemy.typedIndex;
        const isNext = i === enemy.typedIndex && isLocked;
        const isErrorShake = isNext && enemy.shakeRemainingMs > 0;
        const tx = tilesStartX + i * (tileW + gap) + (isErrorShake ? shakeX : 0);

        ctx.fillStyle = isTyped
          ? "#6ee7b7"
          : isErrorShake
            ? "#fca5a5"
            : isNext
              ? "#fde047"
              : "#fef3c7";
        ctx.beginPath(); ctx.roundRect(tx, tileY, tileW, 21, 5); ctx.fill();
        ctx.lineWidth = isNext ? 2 : 1.5;
        ctx.strokeStyle = isTyped ? "#047857" : isErrorShake ? "#b91c1c" : isNext ? "#b45309" : "#78350f";
        ctx.stroke();

        const ch =
          i < enemy.typedIndex || i < enemy.revealedCount
            ? word[i]
            : mode === "RECALL_RAIN" || enemy.kind === "CIPHER" ? "_" : word[i];
        ctx.fillStyle = isTyped ? "#064e3b" : "#1e293b";
        ctx.fillText(ch, tx + tileW / 2, tileY + 11);
      }

      ctx.font = "700 11.5px system-ui, -apple-system, sans-serif";
      const meaning = enemy.word.meaningVi.length > 24 ? `${enemy.word.meaningVi.slice(0, 23)}…` : enemy.word.meaningVi;
      const mW = Math.min(ctx.measureText(meaning).width + 14, cardW + 26);
      ctx.fillStyle = "rgba(15, 23, 42, 0.78)";
      ctx.beginPath(); ctx.roundRect(centerX - mW / 2, tileY + 24, mW, 17, 6); ctx.fill();
      ctx.fillStyle = "#f8fafc";
      ctx.fillText(meaning, centerX, tileY + 32.5);
    };

    const render = (now: number) => {
      const dt = Math.min((now - lastTime) / 1000, 0.05);
      lastTime = now;
      const timeSec = now / 1000;
      const w = canvas.clientWidth || 860;
      const h = canvas.clientHeight || 560;
      const engine = engineRef.current;

      ctx.save();
      if (screenShakeRef.current > 0) {
        screenShakeRef.current = Math.max(0, screenShakeRef.current - dt);
        if (!reducedMotion) {
          const mag = screenShakeRef.current * 24;
          ctx.translate((Math.random() - 0.5) * mag, (Math.random() - 0.5) * mag);
        }
      }

      drawThemeBackground(ctx, theme, w, h, engine?.wave ?? 1, bubbles, dt, timeSec, (engine?.combo ?? 0) >= 25, reducedMotion, bgImg);

      if (engine && engine.freezeRemainingMs > 0) {
        ctx.fillStyle = "rgba(56, 189, 248, 0.15)";
        ctx.fillRect(0, 0, w, h);
      }

      // Vertical Escape Line & danger zone on the left
      const dangerEnemies = engine?.enemies.filter((e) => e.x < 240) ?? [];
      if (dangerEnemies.length > 0) {
        const dangerGrad = ctx.createLinearGradient(0, 0, 140, 0);
        dangerGrad.addColorStop(0, "rgba(239, 68, 68, 0.24)");
        dangerGrad.addColorStop(1, "rgba(239, 68, 68, 0)");
        ctx.fillStyle = dangerGrad;
        ctx.fillRect(0, 0, 140, h);
      }
      ctx.strokeStyle = dangerEnemies.length > 0 ? "rgba(239, 68, 68, 0.85)" : "rgba(255, 255, 255, 0.22)";
      ctx.lineWidth = dangerEnemies.length > 0 ? 2.5 : 1.5;
      ctx.setLineDash([6, 6]);
      ctx.beginPath(); ctx.moveTo(DEFENSE_LINE_X, 16); ctx.lineTo(DEFENSE_LINE_X, h - 16); ctx.stroke();
      ctx.setLineDash([]);

      if (empWaveRef.current > 0) {
        empWaveRef.current = Math.max(0, empWaveRef.current - dt);
        const p = 1 - empWaveRef.current / 0.48;
        ctx.strokeStyle = `rgba(216, 255, 102, ${1 - p})`;
        ctx.lineWidth = 4;
        ctx.beginPath(); ctx.moveTo(DEFENSE_LINE_X + p * w * 0.6, 0); ctx.lineTo(DEFENSE_LINE_X + p * w * 0.6, h); ctx.stroke();
      }

      // Smooth Left-Right Movement for Tank/Submarine along the bottom
      const locked = engine?.enemies.find((e) => e.id === engine.lockedEnemyId) ?? null;
      const patrolX = w * 0.36 + Math.sin(timeSec * 0.7) * (w * 0.14);
      const targetX = themeId === "SKY_HUNT"
        ? w * 0.24
        : locked
          ? Math.max(115, Math.min(locked.x - 140, w - 140))
          : patrolX;
      const prevX = turretXRef.current;
      turretXRef.current += (targetX - prevX) * (1 - Math.exp(-4.5 * dt));
      movePhaseRef.current += (turretXRef.current - prevX) * 0.12;

      const turretX = turretXRef.current;
      const turretY = h - 46;
      const targetAngle = locked ? Math.atan2(locked.y - 10 - (turretY - 10), locked.x - turretX) : -Math.PI / 4;
      turretAngleRef.current += (targetAngle - turretAngleRef.current) * (1 - Math.exp(-26 * dt));

      if (locked) {
        ctx.save();
        ctx.strokeStyle = "rgba(253, 224, 71, 0.34)";
        ctx.lineWidth = 1.6;
        ctx.setLineDash([7, 7]);
        ctx.beginPath();
        ctx.moveTo(turretX + Math.cos(turretAngleRef.current) * 32, turretY - 10 + Math.sin(turretAngleRef.current) * 32);
        ctx.lineTo(locked.x + locked.knockbackOffset, locked.y - 12);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.restore();
      }

      for (const beam of lasersRef.current) {
        if (!beam.active) continue;
        beam.life -= dt;
        if (beam.life <= 0) { beam.active = false; continue; }
        if (beam.kind === "NET") {
          drawConeNetBeam(ctx, beam);
        } else if (beam.kind === "ARROW") {
          drawArrowBeam(ctx, beam);
        } else {
          ctx.globalAlpha = 0.4; ctx.strokeStyle = beam.color; ctx.lineWidth = 7;
          ctx.beginPath(); ctx.moveTo(beam.x1, beam.y1); ctx.lineTo(beam.x2, beam.y2); ctx.stroke();
          ctx.globalAlpha = 1; ctx.strokeStyle = "#ffffff"; ctx.lineWidth = 2;
          ctx.beginPath(); ctx.moveTo(beam.x1, beam.y1); ctx.lineTo(beam.x2, beam.y2); ctx.stroke();
        }
      }

      for (const cap of capturesRef.current) {
        if (!cap.active) continue;
        cap.life -= dt;
        if (cap.life <= 0) { cap.active = false; continue; }
        const p = 1 - cap.life / cap.maxLife;
        const rad = cap.isNet ? 38 - p * 22 : 12 + p * 44;
        ctx.globalAlpha = 1 - p;
        ctx.strokeStyle = cap.color;
        ctx.lineWidth = 2;
        ctx.beginPath(); ctx.arc(cap.x, cap.y, rad, 0, Math.PI * 2); ctx.stroke();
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

      ctx.font = "900 16px system-ui, sans-serif";
      ctx.textAlign = "center";
      for (const s of scoresRef.current) {
        if (!s.active) continue;
        s.life -= dt;
        if (s.life <= 0) { s.active = false; continue; }
        s.y -= 30 * dt;
        ctx.globalAlpha = Math.min(1, s.life * 2);
        ctx.lineWidth = 3;
        ctx.strokeStyle = "#78350f";
        ctx.strokeText(s.text, s.x, s.y);
        ctx.fillStyle = "#fde047";
        ctx.fillText(s.text, s.x, s.y);
        ctx.globalAlpha = 1;
      }

      recoilRef.current *= Math.exp(-32 * dt);
      if (muzzleFlashRef.current > 0) muzzleFlashRef.current = Math.max(0, muzzleFlashRef.current - dt);
      drawThemeTurret(ctx, themeId, turretX, turretY, turretAngleRef.current, recoilRef.current, muzzleFlashRef.current, movePhaseRef.current, timeSec);

      if (damageFlashRef.current > 0) {
        damageFlashRef.current = Math.max(0, damageFlashRef.current - dt);
        const alpha = (damageFlashRef.current / 0.45) * 0.42;
        ctx.fillStyle = `rgba(239, 68, 68, ${alpha})`;
        ctx.fillRect(0, 0, w, h);
      }

      ctx.restore();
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
