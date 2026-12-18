import { type ThemeMeta, type WaterBubble } from "./types";

const OUTLINE = "#1e293b";
export function drawOceanBackground(
  ctx: CanvasRenderingContext2D,
  theme: ThemeMeta,
  w: number,
  h: number,
  wave: number,
  bubbles: WaterBubble[],
  dt: number,
  timeSec: number,
  isOverdrive: boolean,
  reducedMotion: boolean,
  bgImg?: HTMLImageElement | null
): void {
  if (bgImg && bgImg.complete && bgImg.naturalWidth > 0) {
    ctx.drawImage(bgImg, 0, 0, w, h);
  } else {
    const [topColor, bottomColor] =
      theme.palettes[(wave - 1) % theme.palettes.length];
    const grad = ctx.createLinearGradient(0, 0, 0, h);
    grad.addColorStop(0, topColor);
    grad.addColorStop(1, bottomColor);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);
  }

  const speedScale = reducedMotion ? 0 : isOverdrive ? 2.2 : 1;
  for (const b of bubbles) {
    b.y = (b.y - (b.speed * speedScale * dt) / Math.max(h, 1) + 1) % 1;
    b.x = (b.x - (14 * speedScale * dt) / Math.max(w, 1) + 1) % 1;
    ctx.globalAlpha = b.alpha;
    ctx.strokeStyle = "#e0f2fe";
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.arc(b.x * w, b.y * h, b.r, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
  void timeSec;
}

export function drawMascotSubmarine(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  angle: number,
  recoilPx: number,
  muzzleFlash: number,
  movePhase: number
): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.lineWidth = 2.2;
  ctx.strokeStyle = OUTLINE;

  // Shadow
  ctx.fillStyle = "rgba(0,0,0,0.28)";
  ctx.beginPath();
  ctx.ellipse(0, 26, 44, 9, 0, 0, Math.PI * 2);
  ctx.fill();

  // Glass dome + Mascot pilot inside
  ctx.fillStyle = "rgba(186, 230, 253, 0.45)";
  ctx.beginPath();
  ctx.arc(2, -12, 18, Math.PI, 0);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = "#ffffff";
  ctx.beginPath();
  ctx.arc(2, -11, 10, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#3933a8";
  ctx.beginPath();
  ctx.moveTo(2, -24);
  ctx.lineTo(13, -19);
  ctx.lineTo(2, -15);
  ctx.lineTo(-9, -19);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = OUTLINE;
  ctx.beginPath();
  ctx.arc(6, -12, 1.6, 0, Math.PI * 2);
  ctx.fill();

  // Submarine hull (yellow + teal)
  ctx.fillStyle = "#fbbf24";
  ctx.beginPath();
  ctx.roundRect(-34, -10, 68, 22, 11);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = "#0ea5e9";
  ctx.beginPath();
  ctx.roundRect(-30, 4, 60, 10, 5);
  ctx.fill();
  ctx.stroke();

  // Tracks & 4 rotating wheels
  ctx.fillStyle = "#334155";
  ctx.beginPath();
  ctx.roundRect(-30, 12, 60, 13, 6);
  ctx.fill();
  ctx.stroke();

  for (let i = 0; i < 4; i++) {
    const wx = -20 + i * 13.5;
    ctx.fillStyle = "#94a3b8";
    ctx.beginPath();
    ctx.arc(wx, 18.5, 4.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(wx, 18.5);
    ctx.lineTo(
      wx + Math.cos(movePhase + i) * 3.5,
      18.5 + Math.sin(movePhase + i) * 3.5
    );
    ctx.stroke();
  }

  // Rotating Net Cannon on top
  ctx.translate(-8, -14);
  ctx.rotate(angle);
  ctx.fillStyle = "#f59e0b";
  ctx.beginPath();
  ctx.roundRect(-2 - recoilPx, -5, 30, 10, 4);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = "#38bdf8";
  ctx.fillRect(24 - recoilPx, -6, 6, 12);
  ctx.strokeRect(24 - recoilPx, -6, 6, 12);

  if (muzzleFlash > 0) {
    ctx.fillStyle = "#fef08a";
    ctx.beginPath();
    ctx.arc(34 - recoilPx, 0, 6 + muzzleFlash * 42, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}
