import type { EnemyKind } from "../model/typing-shooter";
import { makeRetinaCanvas, type SpritePair } from "./types";

const OUTLINE = "#1e293b";

function drawBirdFrame(kind: EnemyKind, frame: 0 | 1): HTMLCanvasElement {
  const size = 96;
  const [canvas, ctx] = makeRetinaCanvas(size);
  if (!ctx) return canvas;

  const cx = size / 2;
  const cy = size / 2;
  const flap = frame === 0 ? -12 : 9;
  const scale = kind === "CARRIER" ? 1.24 : kind === "CRUISER" ? 1.05 : 0.92;

  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(scale, scale);
  ctx.lineWidth = 2.1;
  ctx.strokeStyle = OUTLINE;

  if (kind === "CIPHER") {
    // Owl with big yellow eyes & facial disc
    ctx.fillStyle = "#64748b";
    ctx.beginPath();
    ctx.moveTo(-4, -2);
    ctx.quadraticCurveTo(10, -24 + flap, 24, -8 + flap * 0.5);
    ctx.lineTo(8, 6);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = "#94a3b8";
    ctx.beginPath();
    ctx.ellipse(0, 2, 16, 13, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = "#f8fafc";
    ctx.beginPath();
    ctx.arc(-11, -3, 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = "#fde047";
    ctx.beginPath();
    ctx.arc(-13, -3, 3, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = OUTLINE;
    ctx.beginPath();
    ctx.arc(-13.5, -3, 1.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    return canvas;
  }

  const wingColor =
    kind === "CARRIER"
      ? "#78350f"
      : kind === "SCOUT"
        ? "#0284c7"
        : kind === "SUPPLY_DRONE"
          ? "#f59e0b"
          : "#92400e";
  const bodyColor =
    kind === "CARRIER"
      ? "#92400e"
      : kind === "SCOUT"
        ? "#38bdf8"
        : kind === "SUPPLY_DRONE"
          ? "#fde047"
          : "#b45309";

  // Far wing (behind body)
  ctx.fillStyle = wingColor;
  ctx.beginPath();
  ctx.moveTo(-2, -3);
  ctx.quadraticCurveTo(6, -24 + flap * 0.7, 18, -10 + flap * 0.4);
  ctx.lineTo(4, 2);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Tail feathers
  ctx.fillStyle = kind === "CARRIER" ? "#f8fafc" : wingColor;
  ctx.beginPath();
  ctx.moveTo(12, 2);
  ctx.lineTo(26, -4);
  ctx.lineTo(24, 6);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Body
  ctx.fillStyle = bodyColor;
  ctx.beginPath();
  ctx.ellipse(0, 3, 16, 8.5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Head
  ctx.fillStyle = kind === "CARRIER" ? "#ffffff" : bodyColor;
  ctx.beginPath();
  ctx.arc(-13, -2, 7.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Hooked beak
  ctx.fillStyle = "#fbbf24";
  ctx.beginPath();
  ctx.moveTo(-19, -3);
  ctx.lineTo(-27, 0);
  ctx.lineTo(-19, 3);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Eye
  ctx.fillStyle = OUTLINE;
  ctx.beginPath();
  ctx.arc(-15, -3, 1.8, 0, Math.PI * 2);
  ctx.fill();

  // Near wing (layered in front)
  ctx.fillStyle = bodyColor;
  ctx.beginPath();
  ctx.moveTo(0, 1);
  ctx.quadraticCurveTo(10, -20 + flap, 24, -6 + flap * 0.6);
  ctx.lineTo(6, 7);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.restore();
  return canvas;
}

function drawAnimalFrame(kind: EnemyKind, frame: 0 | 1): HTMLCanvasElement {
  const size = 96;
  const [canvas, ctx] = makeRetinaCanvas(size);
  if (!ctx) return canvas;

  const cx = size / 2;
  const cy = size / 2;
  const stride = frame === 0 ? -7 : 7;
  ctx.lineWidth = 2.1;
  ctx.strokeStyle = OUTLINE;

  const coat =
    kind === "CARRIER"
      ? "#f59e0b"
      : kind === "SCOUT"
        ? "#ea580c"
        : kind === "CIPHER"
          ? "#334155"
          : kind === "SUPPLY_DRONE"
            ? "#fbbf24"
            : "#64748b";

  // Bushy / curved tail
  ctx.fillStyle = coat;
  ctx.beginPath();
  ctx.moveTo(16 + cx - 48, cy);
  ctx.quadraticCurveTo(cx + 30, cy - 14 + stride * 0.4, cx + 34, cy - 4);
  ctx.quadraticCurveTo(cx + 28, cy + 6, cx + 16, cy + 4);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  if (kind === "SCOUT") {
    // White tip on fox tail
    ctx.fillStyle = "#ffffff";
    ctx.beginPath();
    ctx.arc(cx + 32, cy - 4, 4, 0, Math.PI * 2);
    ctx.fill();
  }

  // Far legs
  ctx.fillStyle = coat;
  ctx.beginPath();
  ctx.roundRect(cx - 14 - stride * 0.6, cy + 6, 5, 14, 2);
  ctx.roundRect(cx + 8 + stride * 0.6, cy + 6, 5, 14, 2);
  ctx.fill();
  ctx.stroke();

  // Torso
  ctx.fillStyle = coat;
  ctx.beginPath();
  ctx.ellipse(cx, cy + 2, 19, 10, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Near legs
  ctx.beginPath();
  ctx.roundRect(cx - 10 + stride * 0.6, cy + 7, 5.5, 14, 2);
  ctx.roundRect(cx + 12 - stride * 0.6, cy + 7, 5.5, 14, 2);
  ctx.fill();
  ctx.stroke();

  // Lion mane (CARRIER Boss)
  if (kind === "CARRIER") {
    ctx.fillStyle = "#92400e";
    ctx.beginPath();
    ctx.arc(cx - 14, cy - 3, 13, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }

  // Pointed ears
  ctx.fillStyle = coat;
  ctx.beginPath();
  ctx.moveTo(cx - 19, cy - 8);
  ctx.lineTo(cx - 16, cy - 18);
  ctx.lineTo(cx - 11, cy - 9);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Head + snout
  ctx.beginPath();
  ctx.arc(cx - 17, cy - 3, 8.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = kind === "CIPHER" ? "#64748b" : "#fef3c7";
  ctx.beginPath();
  ctx.ellipse(cx - 24, cy - 1, 5.5, 3.8, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Eye
  ctx.fillStyle = kind === "CIPHER" ? "#38bdf8" : OUTLINE;
  ctx.beginPath();
  ctx.arc(cx - 19, cy - 5, 2, 0, Math.PI * 2);
  ctx.fill();

  return canvas;
}

export function createWildlifeSprites(
  themeId: "SKY_HUNT" | "RUN_AND_SHOOT"
): Record<EnemyKind, SpritePair> {
  const fn = themeId === "SKY_HUNT" ? drawBirdFrame : drawAnimalFrame;
  return {
    SCOUT: [fn("SCOUT", 0), fn("SCOUT", 1)],
    CRUISER: [fn("CRUISER", 0), fn("CRUISER", 1)],
    CIPHER: [fn("CIPHER", 0), fn("CIPHER", 1)],
    CARRIER: [fn("CARRIER", 0), fn("CARRIER", 1)],
    SUPPLY_DRONE: [fn("SUPPLY_DRONE", 0), fn("SUPPLY_DRONE", 1)],
  };
}
