import type { EnemyKind, ShooterThemeId } from "../model/typing-shooter";
import type { SpritePair, ThemeMeta, WaterBubble } from "./types";
import { createWildlifeSprites } from "./wildlife-sprites";

const OUTLINE = "#1e293b";

export function createOtherThemeSprites(
  themeId: Exclude<ShooterThemeId, "FISH_CATCH">
): Record<EnemyKind, SpritePair> {
  return createWildlifeSprites(themeId);
}

export function drawOtherBackground(
  ctx: CanvasRenderingContext2D,
  theme: ThemeMeta,
  w: number,
  h: number,
  wave: number,
  stars: WaterBubble[],
  dt: number,
  timeSec: number,
  isOverdrive: boolean,
  reducedMotion: boolean,
  bgImg?: HTMLImageElement | null
): void {
  if (bgImg && bgImg.complete && bgImg.naturalWidth > 0) {
    ctx.drawImage(bgImg, 0, 0, w, h);
    return;
  }

  const [topColor, bottomColor] =
    theme.palettes[(wave - 1) % theme.palettes.length];
  const grad = ctx.createLinearGradient(0, 0, 0, h);
  grad.addColorStop(0, topColor);
  grad.addColorStop(1, bottomColor);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);

  const speedScale = reducedMotion ? 0 : isOverdrive ? 2.2 : 1;
  for (const s of stars) {
    s.x = (s.x - (s.speed * speedScale * dt) / Math.max(w, 1) + 1) % 1;
    ctx.globalAlpha =
      s.alpha *
      (reducedMotion ? 1 : 0.75 + Math.sin(timeSec * 2 + s.phase) * 0.25);
    ctx.fillStyle = "#fef9c3";
    ctx.beginPath();
    ctx.arc(s.x * w, s.y * h, s.r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function drawMascotArcher(
  ctx: CanvasRenderingContext2D,
  angle: number,
  recoilPx: number,
  muzzleFlash: number,
  timeSec: number
) {
  const breathe = Math.sin(timeSec * 4) * 1.8;
  const lookX = Math.cos(angle) * 2;
  const lookY = Math.sin(angle) * 2;

  // Tree stump platform with bark lines
  ctx.fillStyle = "#92400e";
  ctx.beginPath();
  ctx.roundRect(-28, 6, 56, 26, 6);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = "#b45309";
  ctx.beginPath();
  ctx.ellipse(0, 7, 26, 6, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Mascot body
  ctx.save();
  ctx.translate(-4, -14 + breathe);

  // Ears
  ctx.fillStyle = "#ffffff";
  ctx.beginPath();
  ctx.ellipse(-10, -18, 4, 8, -0.3, 0, Math.PI * 2);
  ctx.ellipse(10, -18, 4, 8, 0.3, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Body
  ctx.fillStyle = "#ffffff";
  ctx.beginPath();
  ctx.ellipse(0, 2, 16, 18, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Blush
  ctx.fillStyle = "#ffc9b8";
  ctx.beginPath();
  ctx.ellipse(-8, 3, 3, 2, 0, 0, Math.PI * 2);
  ctx.ellipse(8, 3, 3, 2, 0, 0, Math.PI * 2);
  ctx.fill();

  // Eyes tracking target
  ctx.fillStyle = OUTLINE;
  ctx.beginPath();
  ctx.arc(-5 + lookX, -3 + lookY, 2.2, 0, Math.PI * 2);
  ctx.arc(5 + lookX, -3 + lookY, 2.2, 0, Math.PI * 2);
  ctx.fill();

  // Graduation cap + gold tassel
  ctx.fillStyle = "#3933a8";
  ctx.beginPath();
  ctx.moveTo(0, -26);
  ctx.lineTo(15, -20);
  ctx.lineTo(0, -15);
  ctx.lineTo(-15, -20);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.strokeStyle = "#fbbf24";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(12, -20);
  ctx.lineTo(14, -12);
  ctx.stroke();
  ctx.restore();

  // Bow + taut bowstring + loaded arrow rotating toward target
  ctx.translate(-2, -12);
  ctx.rotate(angle);
  const pull = Math.max(0, 6 - recoilPx);

  // Bowstring
  ctx.strokeStyle = "#e2e8f0";
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(10, -20);
  ctx.lineTo(4 - pull, 0);
  ctx.lineTo(10, 20);
  ctx.stroke();

  // Curved wooden/azure bow
  ctx.strokeStyle = OUTLINE;
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.arc(4, 0, 22, -1.05, 1.05);
  ctx.stroke();
  ctx.strokeStyle = "#38bdf8";
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.arc(4, 0, 22, -1.05, 1.05);
  ctx.stroke();

  // Loaded arrow ready on bow
  ctx.strokeStyle = "#fde047";
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.moveTo(4 - pull, 0);
  ctx.lineTo(30 - pull * 0.3, 0);
  ctx.stroke();
  ctx.fillStyle = "#ffffff";
  ctx.beginPath();
  ctx.moveTo(35 - pull * 0.3, 0);
  ctx.lineTo(27 - pull * 0.3, -4);
  ctx.lineTo(27 - pull * 0.3, 4);
  ctx.closePath();
  ctx.fill();

  if (muzzleFlash > 0) {
    ctx.fillStyle = "#fef08a";
    ctx.beginPath();
    ctx.arc(34, 0, 6 + muzzleFlash * 35, 0, Math.PI * 2);
    ctx.fill();
  }
}

export function drawOtherTurret(
  ctx: CanvasRenderingContext2D,
  themeId: Exclude<ShooterThemeId, "FISH_CATCH">,
  x: number,
  y: number,
  angle: number,
  recoilPx: number,
  muzzleFlash: number,
  movePhase: number,
  timeSec: number
): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.lineWidth = 2.2;
  ctx.strokeStyle = OUTLINE;

  if (themeId === "SKY_HUNT") {
    drawMascotArcher(ctx, angle, recoilPx, muzzleFlash, timeSec);
    ctx.restore();
    return;
  }

  // RUN_AND_SHOOT: Military Green Tank with Mascot Commander
  ctx.fillStyle = "rgba(0,0,0,0.3)";
  ctx.beginPath();
  ctx.ellipse(0, 24, 42, 9, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = "#334155";
  ctx.beginPath();
  ctx.roundRect(-32, 8, 64, 14, 6);
  ctx.fill();
  ctx.stroke();

  for (let i = 0; i < 4; i++) {
    const wx = -21 + i * 14;
    ctx.fillStyle = "#94a3b8";
    ctx.beginPath();
    ctx.arc(wx, 15, 4.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(wx, 15);
    ctx.lineTo(
      wx + Math.cos(movePhase + i) * 3.5,
      15 + Math.sin(movePhase + i) * 3.5
    );
    ctx.stroke();
  }

  ctx.fillStyle = "#4d7c0f";
  ctx.beginPath();
  ctx.roundRect(-28, -8, 56, 18, 6);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = "#ffffff";
  ctx.beginPath();
  ctx.arc(-4, -14, 9, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = "#3933a8";
  ctx.beginPath();
  ctx.moveTo(-4, -27);
  ctx.lineTo(7, -22);
  ctx.lineTo(-4, -18);
  ctx.lineTo(-15, -22);
  ctx.closePath();
  ctx.fill();

  ctx.translate(4, -6);
  ctx.rotate(angle);
  ctx.fillStyle = "#65a30d";
  ctx.beginPath();
  ctx.roundRect(0 - recoilPx, -5, 32, 10, 4);
  ctx.fill();
  ctx.stroke();

  if (muzzleFlash > 0) {
    ctx.fillStyle = "#fb923c";
    ctx.beginPath();
    ctx.arc(36 - recoilPx, 0, 7 + muzzleFlash * 45, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}
