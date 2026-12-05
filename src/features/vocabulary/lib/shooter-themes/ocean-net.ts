import type { EnemyKind } from "../../types/typing-shooter";
import { makeRetinaCanvas, type SpritePair, type ThemeMeta, type WaterBubble } from "./types";

const OUTLINE = "#1e293b";

const FISH_PALETTES: [string, string][] = [
  ["#fb923c", "#ea580c"], // Cam san hô
  ["#fde047", "#ca8a04"], // Vàng chanh
  ["#f472b6", "#db2777"], // Hồng phấn
  ["#2dd4bf", "#0d9488"], // Xanh ngọc
  ["#a78bfa", "#7c3aed"], // Tím violet
  ["#fb7185", "#e11d48"], // Đỏ ruby
];

function drawCartoonFish(light: string, dark: string, large: boolean, frame: 0 | 1): HTMLCanvasElement {
  const size = 96;
  const [canvas, ctx] = makeRetinaCanvas(size);
  if (!ctx) return canvas;

  const cx = size / 2;
  const cy = size / 2;
  const tailSwing = frame === 0 ? -6 : 6;
  const rx = large ? 24 : 18;
  const ry = large ? 13 : 11;

  ctx.lineWidth = 2.2;
  ctx.strokeStyle = OUTLINE;
  ctx.fillStyle = dark;
  ctx.beginPath();
  ctx.moveTo(cx + rx - 4, cy);
  ctx.lineTo(cx + rx + 13, cy - ry + tailSwing * 0.7);
  ctx.lineTo(cx + rx + 6, cy);
  ctx.lineTo(cx + rx + 13, cy + ry + tailSwing * 0.7);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  const grad = ctx.createLinearGradient(cx - rx, cy - ry, cx + rx, cy + ry);
  grad.addColorStop(0, light);
  grad.addColorStop(1, dark);
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = "rgba(255,255,255,0.92)";
  ctx.fillRect(cx - 5, cy - ry + 2, 4, ry * 2 - 4);
  if (large) {
    ctx.fillStyle = light;
    ctx.beginPath();
    ctx.moveTo(cx - 2, cy - ry + 1);
    ctx.lineTo(cx + 8, cy - ry - 9);
    ctx.lineTo(cx + 10, cy - ry + 2);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }

  ctx.fillStyle = "#ffffff";
  ctx.beginPath();
  ctx.arc(cx - rx + 7, cy - 2, 3.6, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = OUTLINE;
  ctx.beginPath();
  ctx.arc(cx - rx + 6.5, cy - 2, 1.8, 0, Math.PI * 2);
  ctx.fill();
  return canvas;
}

export function createColorfulFishVariants(): { scout: SpritePair[]; cruiser: SpritePair[] } {
  return {
    scout: FISH_PALETTES.map(([l, d]) => [drawCartoonFish(l, d, false, 0), drawCartoonFish(l, d, false, 1)]),
    cruiser: FISH_PALETTES.map(([l, d]) => [drawCartoonFish(l, d, true, 0), drawCartoonFish(l, d, true, 1)]),
  };
}

function drawFishFrame(kind: EnemyKind, frame: 0 | 1): HTMLCanvasElement {
  if (kind === "SCOUT") return drawCartoonFish(FISH_PALETTES[0][0], FISH_PALETTES[0][1], false, frame);
  if (kind === "CRUISER") return drawCartoonFish(FISH_PALETTES[3][0], FISH_PALETTES[3][1], true, frame);

  const size = 96;
  const [canvas, ctx] = makeRetinaCanvas(size);
  if (!ctx) return canvas;
  const cx = size / 2;
  const cy = size / 2;
  const swing = frame === 0 ? -5 : 5;
  ctx.lineWidth = 2.2;
  ctx.strokeStyle = OUTLINE;

  if (kind === "CIPHER") {
    // Pink Cartoon Octopus
    ctx.fillStyle = "#f472b6";
    for (let i = -2; i <= 2; i++) {
      ctx.beginPath();
      ctx.moveTo(cx + i * 5, cy + 6);
      ctx.quadraticCurveTo(cx + i * 7 + swing * 0.5, cy + 20, cx + i * 6 - swing * 0.4, cy + 26);
      ctx.lineWidth = 4;
      ctx.strokeStyle = "#ec4899";
      ctx.stroke();
    }
    ctx.lineWidth = 2.2;
    ctx.strokeStyle = OUTLINE;
    ctx.fillStyle = "#f9a8d4";
    ctx.beginPath();
    ctx.arc(cx, cy - 2, 16, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = OUTLINE;
    ctx.beginPath();
    ctx.arc(cx - 5, cy - 2, 2.2, 0, Math.PI * 2);
    ctx.arc(cx + 5, cy - 2, 2.2, 0, Math.PI * 2);
    ctx.fill();
    return canvas;
  }

  if (kind === "CARRIER") {
    // Great White Shark Boss
    ctx.fillStyle = "#64748b";
    ctx.beginPath();
    ctx.moveTo(cx + 26, cy);
    ctx.lineTo(cx + 44, cy - 18 + swing);
    ctx.lineTo(cx + 35, cy + 2);
    ctx.lineTo(cx + 42, cy + 16 + swing);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    const grad = ctx.createLinearGradient(cx, cy - 18, cx, cy + 18);
    grad.addColorStop(0, "#64748b");
    grad.addColorStop(0.62, "#94a3b8");
    grad.addColorStop(0.63, "#f8fafc");
    grad.addColorStop(1, "#e2e8f0");
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.ellipse(cx, cy, 34, 16, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = "#64748b";
    ctx.beginPath();
    ctx.moveTo(cx - 6, cy - 15);
    ctx.lineTo(cx + 8, cy - 30);
    ctx.lineTo(cx + 12, cy - 13);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = "#ffffff";
    ctx.beginPath();
    ctx.arc(cx - 22, cy - 4, 3.6, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = OUTLINE;
    ctx.beginPath();
    ctx.arc(cx - 22.5, cy - 4, 1.8, 0, Math.PI * 2);
    ctx.fill();
    return canvas;
  }

  // SUPPLY_DRONE: Sea Turtle
  ctx.fillStyle = "#4ade80";
  ctx.beginPath();
  ctx.ellipse(cx - 7, cy - 13 + swing * 0.6, 6, 3.5, -0.5, 0, Math.PI * 2);
  ctx.ellipse(cx - 7, cy + 13 - swing * 0.6, 6, 3.5, 0.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = "#b45309";
  ctx.beginPath();
  ctx.ellipse(cx + 2, cy, 17, 13, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = "#4ade80";
  ctx.beginPath();
  ctx.arc(cx - 17, cy, 6.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  return canvas;
}

export function createOceanSprites(): Record<EnemyKind, SpritePair> {
  return {
    SCOUT: [drawFishFrame("SCOUT", 0), drawFishFrame("SCOUT", 1)],
    CRUISER: [drawFishFrame("CRUISER", 0), drawFishFrame("CRUISER", 1)],
    CIPHER: [drawFishFrame("CIPHER", 0), drawFishFrame("CIPHER", 1)],
    CARRIER: [drawFishFrame("CARRIER", 0), drawFishFrame("CARRIER", 1)],
    SUPPLY_DRONE: [drawFishFrame("SUPPLY_DRONE", 0), drawFishFrame("SUPPLY_DRONE", 1)],
  };
}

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
  bgImg?: HTMLImageElement | null,
): void {
  if (bgImg && bgImg.complete && bgImg.naturalWidth > 0) {
    ctx.drawImage(bgImg, 0, 0, w, h);
  } else {
    const [topColor, bottomColor] = theme.palettes[(wave - 1) % theme.palettes.length];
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
  movePhase: number,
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
  ctx.moveTo(2, -24); ctx.lineTo(13, -19); ctx.lineTo(2, -15); ctx.lineTo(-9, -19); ctx.closePath();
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
    ctx.lineTo(wx + Math.cos(movePhase + i) * 3.5, 18.5 + Math.sin(movePhase + i) * 3.5);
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
