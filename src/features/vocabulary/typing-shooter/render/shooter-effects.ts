import type { ShooterEnemy, ShooterMode } from "../model/typing-shooter";

export interface Particle {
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

export interface LaserBeam {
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

export interface CaptureEffect {
  active: boolean;
  x: number;
  y: number;
  life: number;
  maxLife: number;
  color: string;
  isNet: boolean;
}

export interface FloatingScore {
  active: boolean;
  x: number;
  y: number;
  text: string;
  life: number;
}

export function drawConeNetBeam(
  ctx: CanvasRenderingContext2D,
  b: LaserBeam
): void {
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

export function drawArrowBeam(
  ctx: CanvasRenderingContext2D,
  b: LaserBeam
): void {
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
  ctx.moveTo(-22, 0);
  ctx.lineTo(-27, -4);
  ctx.moveTo(-22, 0);
  ctx.lineTo(-27, 4);
  ctx.stroke();
  ctx.restore();
}

export function drawEnemyBadgesAndTiles(
  ctx: CanvasRenderingContext2D,
  opts: {
    enemy: ShooterEnemy;
    word: string;
    mode: ShooterMode;
    isLocked: boolean;
    centerX: number;
    spriteY: number;
    cardW: number;
    totalTilesW: number;
    tileW: number;
    gap: number;
    shakeX: number;
  }
): void {
  const {
    enemy,
    word,
    mode,
    isLocked,
    centerX,
    spriteY,
    cardW,
    totalTilesW,
    tileW,
    gap,
    shakeX,
  } = opts;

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
  } else if (
    enemy.kind === "CIPHER" &&
    enemy.revealedCount < word.length &&
    enemy.typedIndex < 2
  ) {
    ctx.font = "800 10px system-ui, sans-serif";
    ctx.textAlign = "center";
    ctx.fillStyle = "#7c3aed";
    ctx.beginPath();
    ctx.roundRect(centerX - 18, spriteY - 42, 36, 14, 5);
    ctx.fill();
    ctx.fillStyle = "#ffffff";
    ctx.fillText("ẨN", centerX, spriteY - 34.5);
  }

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
    ctx.beginPath();
    ctx.roundRect(tx, tileY, tileW, 21, 5);
    ctx.fill();
    ctx.lineWidth = isNext ? 2 : 1.5;
    ctx.strokeStyle = isTyped
      ? "#047857"
      : isErrorShake
        ? "#b91c1c"
        : isNext
          ? "#b45309"
          : "#78350f";
    ctx.stroke();

    const ch =
      i < enemy.typedIndex || i < enemy.revealedCount
        ? word[i]
        : mode === "RECALL_RAIN" || enemy.kind === "CIPHER"
          ? "_"
          : word[i];
    ctx.fillStyle = isTyped ? "#064e3b" : "#1e293b";
    ctx.fillText(ch, tx + tileW / 2, tileY + 11);
  }

  ctx.font = "700 11.5px system-ui, -apple-system, sans-serif";
  const meaning =
    enemy.word.meaningVi.length > 24
      ? `${enemy.word.meaningVi.slice(0, 23)}…`
      : enemy.word.meaningVi;
  const mW = Math.min(ctx.measureText(meaning).width + 14, cardW + 26);
  ctx.fillStyle = "rgba(15, 23, 42, 0.78)";
  ctx.beginPath();
  ctx.roundRect(centerX - mW / 2, tileY + 24, mW, 17, 6);
  ctx.fill();
  ctx.fillStyle = "#f8fafc";
  ctx.fillText(meaning, centerX, tileY + 32.5);
}
