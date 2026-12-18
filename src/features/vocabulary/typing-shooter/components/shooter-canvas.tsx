"use client";

import { useEffect } from "react";
import type { MutableRefObject } from "react";
import {
  DEFENSE_LINE_X,
  type TypingShooterEngine,
} from "../engine/typing-shooter-engine";
import {
  createBubbles,
  drawThemeBackground,
  drawThemeTurret,
  SHOOTER_THEMES,
} from "../render/index";
import type { ShooterMode, ShooterThemeId } from "../model/typing-shooter";
import { drawArrowBeam, drawConeNetBeam } from "../render/shooter-effects";
import styles from "./typing-shooter.module.css";

import {
  useCanvasEffects,
  type ShooterCanvasHandle,
} from "./use-canvas-effects";
import { createEnemyRenderer } from "../render/enemy-renderer";

export type { ShooterCanvasHandle } from "./use-canvas-effects";
interface ShooterCanvasProps {
  engineRef: MutableRefObject<TypingShooterEngine | null>;
  mode: ShooterMode;
  themeId: ShooterThemeId;
  canvasHandleRef: MutableRefObject<ShooterCanvasHandle | null>;
}

export function ShooterCanvas({
  engineRef,
  mode,
  themeId,
  canvasHandleRef,
}: ShooterCanvasProps) {
  const {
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
  } = useCanvasEffects({ engineRef, mode, themeId, canvasHandleRef });
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const reducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;
    const theme = SHOOTER_THEMES[themeId];
    const drawEnemy = createEnemyRenderer(ctx, themeId, mode, reducedMotion);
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
          ctx.translate(
            (Math.random() - 0.5) * mag,
            (Math.random() - 0.5) * mag
          );
        }
      }

      drawThemeBackground(
        ctx,
        theme,
        w,
        h,
        engine?.wave ?? 1,
        bubbles,
        dt,
        timeSec,
        (engine?.combo ?? 0) >= 25,
        reducedMotion,
        bgImg
      );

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
      ctx.strokeStyle =
        dangerEnemies.length > 0
          ? "rgba(239, 68, 68, 0.85)"
          : "rgba(255, 255, 255, 0.22)";
      ctx.lineWidth = dangerEnemies.length > 0 ? 2.5 : 1.5;
      ctx.setLineDash([6, 6]);
      ctx.beginPath();
      ctx.moveTo(DEFENSE_LINE_X, 16);
      ctx.lineTo(DEFENSE_LINE_X, h - 16);
      ctx.stroke();
      ctx.setLineDash([]);

      if (empWaveRef.current > 0) {
        empWaveRef.current = Math.max(0, empWaveRef.current - dt);
        const p = 1 - empWaveRef.current / 0.48;
        ctx.strokeStyle = `rgba(216, 255, 102, ${1 - p})`;
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.moveTo(DEFENSE_LINE_X + p * w * 0.6, 0);
        ctx.lineTo(DEFENSE_LINE_X + p * w * 0.6, h);
        ctx.stroke();
      }

      // Smooth Left-Right Movement for Tank/Submarine along the bottom
      const locked =
        engine?.enemies.find((e) => e.id === engine.lockedEnemyId) ?? null;
      const patrolX = w * 0.36 + Math.sin(timeSec * 0.7) * (w * 0.14);
      const targetX =
        themeId === "SKY_HUNT"
          ? w * 0.24
          : locked
            ? Math.max(115, Math.min(locked.x - 140, w - 140))
            : patrolX;
      const prevX = turretXRef.current;
      turretXRef.current += (targetX - prevX) * (1 - Math.exp(-4.5 * dt));
      movePhaseRef.current += (turretXRef.current - prevX) * 0.12;

      const turretX = turretXRef.current;
      const turretY = h - 46;
      const targetAngle = locked
        ? Math.atan2(locked.y - 10 - (turretY - 10), locked.x - turretX)
        : -Math.PI / 4;
      turretAngleRef.current +=
        (targetAngle - turretAngleRef.current) * (1 - Math.exp(-26 * dt));

      if (locked) {
        ctx.save();
        ctx.strokeStyle = "rgba(253, 224, 71, 0.34)";
        ctx.lineWidth = 1.6;
        ctx.setLineDash([7, 7]);
        ctx.beginPath();
        ctx.moveTo(
          turretX + Math.cos(turretAngleRef.current) * 32,
          turretY - 10 + Math.sin(turretAngleRef.current) * 32
        );
        ctx.lineTo(locked.x + locked.knockbackOffset, locked.y - 12);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.restore();
      }

      for (const beam of lasersRef.current) {
        if (!beam.active) continue;
        beam.life -= dt;
        if (beam.life <= 0) {
          beam.active = false;
          continue;
        }
        if (beam.kind === "NET") {
          drawConeNetBeam(ctx, beam);
        } else if (beam.kind === "ARROW") {
          drawArrowBeam(ctx, beam);
        } else {
          ctx.globalAlpha = 0.4;
          ctx.strokeStyle = beam.color;
          ctx.lineWidth = 7;
          ctx.beginPath();
          ctx.moveTo(beam.x1, beam.y1);
          ctx.lineTo(beam.x2, beam.y2);
          ctx.stroke();
          ctx.globalAlpha = 1;
          ctx.strokeStyle = "#ffffff";
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.moveTo(beam.x1, beam.y1);
          ctx.lineTo(beam.x2, beam.y2);
          ctx.stroke();
        }
      }

      for (const cap of capturesRef.current) {
        if (!cap.active) continue;
        cap.life -= dt;
        if (cap.life <= 0) {
          cap.active = false;
          continue;
        }
        const p = 1 - cap.life / cap.maxLife;
        const rad = cap.isNet ? 38 - p * 22 : 12 + p * 44;
        ctx.globalAlpha = 1 - p;
        ctx.strokeStyle = cap.color;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(cap.x, cap.y, rad, 0, Math.PI * 2);
        ctx.stroke();
        ctx.globalAlpha = 1;
      }

      if (engine) {
        for (const enemy of engine.enemies)
          drawEnemy(enemy, enemy.id === engine.lockedEnemyId, w, timeSec);
      }

      for (const p of particlesRef.current) {
        if (!p.active) continue;
        p.life -= dt;
        if (p.life <= 0) {
          p.active = false;
          continue;
        }
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.vx *= 0.94;
        p.vy *= 0.94;
        ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.fill();
        ctx.globalAlpha = 1;
      }

      ctx.font = "900 16px system-ui, sans-serif";
      ctx.textAlign = "center";
      for (const s of scoresRef.current) {
        if (!s.active) continue;
        s.life -= dt;
        if (s.life <= 0) {
          s.active = false;
          continue;
        }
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
      if (muzzleFlashRef.current > 0)
        muzzleFlashRef.current = Math.max(0, muzzleFlashRef.current - dt);
      drawThemeTurret(
        ctx,
        themeId,
        turretX,
        turretY,
        turretAngleRef.current,
        recoilRef.current,
        muzzleFlashRef.current,
        movePhaseRef.current,
        timeSec
      );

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
  }, [
    engineRef,
    mode,
    themeId,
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
  ]);

  return (
    <canvas
      ref={canvasRef}
      className={styles.canvas}
      aria-label="Sân chơi Word Strike"
    />
  );
}
