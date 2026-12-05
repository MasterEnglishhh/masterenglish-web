import type { EnemyKind, ShooterThemeChoice, ShooterThemeId } from "../types/typing-shooter";

export interface ThemeMeta {
  id: ShooterThemeId;
  label: string;
  shortDesc: string;
  showMascot: boolean;
  beamColor: string;
  overdriveBeamColor: string;
  previewGradient: string;
  palettes: [string, string][];
}

export interface StarDot {
  x: number;
  y: number;
  r: number;
  speed: number;
  alpha: number;
  phase: number;
}

export const SHOOTER_THEMES: Record<ShooterThemeId, ThemeMeta> = {
  STAR_GUARDIAN: {
    id: "STAR_GUARDIAN",
    label: "Hộ vệ Linh vật",
    shortDesc: "Đài thiên văn đêm sao, tinh thể pha lê & linh vật MasterEnglish.",
    showMascot: true,
    beamColor: "#818cf8",
    overdriveBeamColor: "#d8ff66",
    previewGradient: "linear-gradient(135deg, #171d4b 0%, #5a54e8 60%, #a5b4fc 100%)",
    palettes: [
      ["#0b1026", "#1d2252"],
      ["#151036", "#31226e"],
      ["#0a1d30", "#174263"],
      ["#241133", "#4e1d52"],
    ],
  },
  COSMIC_ARCADE: {
    id: "COSMIC_ARCADE",
    label: "Chiến hạm Ngân hà",
    shortDesc: "Tinh vân đổi sắc theo Wave, chiến hạm cánh kép & phi đội tàu.",
    showMascot: false,
    beamColor: "#38bdf8",
    overdriveBeamColor: "#facc15",
    previewGradient: "linear-gradient(135deg, #090d1e 0%, #0284c7 65%, #38bdf8 100%)",
    palettes: [
      ["#080c1a", "#16213e"],
      ["#140d2b", "#291854"],
      ["#091b24", "#123847"],
      ["#260e1f", "#4c1434"],
    ],
  },
  SKY_BALLOON: {
    id: "SKY_BALLOON",
    label: "Xạ thủ Bầu trời",
    shortDesc: "Khinh khí cầu 3D & máy bay giấy lượn qua nền trời mây trôi.",
    showMascot: true,
    beamColor: "#fbbf24",
    overdriveBeamColor: "#34d399",
    previewGradient: "linear-gradient(135deg, #1d4ed8 0%, #7c3aed 55%, #f59e0b 100%)",
    palettes: [
      ["#123254", "#2563eb"],
      ["#29204e", "#7c3aed"],
      ["#3b1c47", "#be4b69"],
      ["#0f172a", "#1e3a5f"],
    ],
  },
};

const THEME_IDS: ShooterThemeId[] = ["STAR_GUARDIAN", "COSMIC_ARCADE", "SKY_BALLOON"];

export function pickNextTheme(
  choice: ShooterThemeChoice,
  previous?: ShooterThemeId,
): ShooterThemeId {
  if (choice !== "AUTO") return choice;
  const pool = previous ? THEME_IDS.filter((id) => id !== previous) : THEME_IDS;
  return pool[Math.floor(Math.random() * pool.length)];
}

export function createStarfield(count = 60): StarDot[] {
  return Array.from({ length: count }, (_, idx) => {
    const layer = (idx % 3) + 1;
    return {
      x: Math.random(),
      y: Math.random(),
      r: layer * 0.7 + 0.45,
      speed: layer * 13,
      alpha: 0.25 + layer * 0.22,
      phase: Math.random() * Math.PI * 2,
    };
  });
}

function drawPolygon(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  rx: number,
  ry: number,
  sides: number,
) {
  ctx.beginPath();
  for (let i = 0; i < sides; i++) {
    const a = (Math.PI * 2 * i) / sides - Math.PI / 2;
    const px = cx + Math.cos(a) * rx;
    const py = cy + Math.sin(a) * ry;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
}

const KIND_COLORS: Record<EnemyKind, [string, string]> = {
  SCOUT: ["#7dd3fc", "#0284c7"],
  CRUISER: ["#c4b5fd", "#6d28d9"],
  CIPHER: ["#cbd5e1", "#475569"],
  CARRIER: ["#fda4af", "#e11d48"],
  SUPPLY_DRONE: ["#fde68a", "#d97706"],
};

function renderSprite(themeId: ShooterThemeId, kind: EnemyKind): HTMLCanvasElement {
  const size = 64;
  const canvas = document.createElement("canvas");
  canvas.width = size * 2;
  canvas.height = size * 2;
  const ctx = canvas.getContext("2d");
  if (!ctx) return canvas;

  ctx.scale(2, 2);
  const cx = size / 2;
  const cy = size / 2;
  const [light, dark] = KIND_COLORS[kind];

  if (themeId === "STAR_GUARDIAN") {
    const sides = kind === "CARRIER" ? 8 : kind === "CRUISER" ? 6 : 4;
    const r = kind === "CARRIER" ? 21 : kind === "CRUISER" ? 17 : 14;
    const grad = ctx.createLinearGradient(cx - r, cy - r, cx + r, cy + r);
    grad.addColorStop(0, light);
    grad.addColorStop(1, dark);
    ctx.globalAlpha = kind === "CIPHER" ? 0.65 : 0.96;
    ctx.fillStyle = grad;
    drawPolygon(ctx, cx, cy, r, r * 1.1, sides);
    ctx.fill();
    ctx.strokeStyle = "rgba(255,255,255,0.85)";
    ctx.lineWidth = 1.4;
    ctx.stroke();
    ctx.strokeStyle = "rgba(255,255,255,0.35)";
    ctx.beginPath();
    ctx.moveTo(cx, cy - r * 1.1);
    ctx.lineTo(cx, cy + r * 1.1);
    ctx.moveTo(cx - r * 0.7, cy);
    ctx.lineTo(cx + r * 0.7, cy);
    ctx.stroke();
    ctx.globalAlpha = 1;
    ctx.fillStyle = "#ffffff";
    ctx.beginPath();
    ctx.moveTo(cx, cy - 5);
    ctx.lineTo(cx + 2, cy - 2);
    ctx.lineTo(cx + 5, cy);
    ctx.lineTo(cx + 2, cy + 2);
    ctx.lineTo(cx, cy + 5);
    ctx.lineTo(cx - 2, cy + 2);
    ctx.lineTo(cx - 5, cy);
    ctx.lineTo(cx - 2, cy - 2);
    ctx.closePath();
    ctx.fill();
    return canvas;
  }

  if (themeId === "COSMIC_ARCADE") {
    const grad = ctx.createLinearGradient(cx, cy - 20, cx, cy + 20);
    grad.addColorStop(0, dark);
    grad.addColorStop(1, light);
    ctx.globalAlpha = kind === "CIPHER" ? 0.6 : 0.98;
    ctx.fillStyle = grad;
    ctx.beginPath();
    if (kind === "CARRIER") {
      ctx.moveTo(cx, cy + 21);
      ctx.lineTo(cx - 24, cy - 5);
      ctx.lineTo(cx - 12, cy - 18);
      ctx.lineTo(cx + 12, cy - 18);
      ctx.lineTo(cx + 24, cy - 5);
    } else if (kind === "CRUISER") {
      ctx.moveTo(cx, cy + 19);
      ctx.lineTo(cx - 19, cy - 9);
      ctx.lineTo(cx - 7, cy - 16);
      ctx.lineTo(cx + 7, cy - 16);
      ctx.lineTo(cx + 19, cy - 9);
    } else {
      ctx.moveTo(cx, cy + 17);
      ctx.lineTo(cx - 15, cy - 12);
      ctx.lineTo(cx, cy - 6);
      ctx.lineTo(cx + 15, cy - 12);
    }
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = "#f8fafc";
    ctx.lineWidth = 1.2;
    ctx.stroke();
    ctx.fillStyle = "#38bdf8";
    ctx.beginPath();
    ctx.ellipse(cx, cy + 1, 3.2, 5.2, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#fde047";
    ctx.fillRect(cx - 7, cy - 14, 3, 3);
    ctx.fillRect(cx + 4, cy - 14, 3, 3);
    return canvas;
  }

  // SKY_BALLOON
  if (kind === "SCOUT") {
    ctx.fillStyle = "#f8fafc";
    ctx.beginPath();
    ctx.moveTo(cx, cy + 16);
    ctx.lineTo(cx - 16, cy - 12);
    ctx.lineTo(cx, cy - 4);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = "#cbd5e1";
    ctx.beginPath();
    ctx.moveTo(cx, cy + 16);
    ctx.lineTo(cx + 16, cy - 12);
    ctx.lineTo(cx, cy - 4);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = "#38bdf8";
    ctx.lineWidth = 1.2;
    ctx.stroke();
    return canvas;
  }

  const r = kind === "CARRIER" ? 19 : 15;
  const rad = ctx.createRadialGradient(cx - r * 0.3, cy - 4 - r * 0.3, 2, cx, cy - 4, r);
  rad.addColorStop(0, "#ffffff");
  rad.addColorStop(0.35, light);
  rad.addColorStop(1, dark);
  ctx.fillStyle = rad;
  ctx.beginPath();
  ctx.arc(cx, cy - 4, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = "rgba(255,255,255,0.6)";
  ctx.lineWidth = 1.1;
  ctx.beginPath();
  ctx.ellipse(cx, cy - 4, r * 0.45, r, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(cx - 5, cy + r - 6);
  ctx.lineTo(cx - 4, cy + r + 4);
  ctx.moveTo(cx + 5, cy + r - 6);
  ctx.lineTo(cx + 4, cy + r + 4);
  ctx.stroke();
  ctx.fillStyle = "#92400e";
  ctx.fillRect(cx - 6, cy + r + 4, 12, 6);
  return canvas;
}

export function createThemeSprites(themeId: ShooterThemeId): Record<EnemyKind, HTMLCanvasElement> {
  return {
    SCOUT: renderSprite(themeId, "SCOUT"),
    CRUISER: renderSprite(themeId, "CRUISER"),
    CIPHER: renderSprite(themeId, "CIPHER"),
    CARRIER: renderSprite(themeId, "CARRIER"),
    SUPPLY_DRONE: renderSprite(themeId, "SUPPLY_DRONE"),
  };
}

function drawCloud(ctx: CanvasRenderingContext2D, x: number, y: number, scale: number) {
  ctx.fillStyle = "rgba(255, 255, 255, 0.08)";
  ctx.beginPath();
  ctx.arc(x, y, 22 * scale, 0, Math.PI * 2);
  ctx.arc(x + 18 * scale, y - 6 * scale, 18 * scale, 0, Math.PI * 2);
  ctx.arc(x + 36 * scale, y, 20 * scale, 0, Math.PI * 2);
  ctx.fill();
}

export function drawThemeBackground(
  ctx: CanvasRenderingContext2D,
  theme: ThemeMeta,
  w: number,
  h: number,
  wave: number,
  stars: StarDot[],
  dt: number,
  timeSec: number,
  isOverdrive: boolean,
  reducedMotion: boolean,
): void {
  const [topColor, bottomColor] = theme.palettes[(wave - 1) % theme.palettes.length];
  const grad = ctx.createLinearGradient(0, 0, 0, h);
  grad.addColorStop(0, topColor);
  grad.addColorStop(1, bottomColor);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);

  if (theme.id === "COSMIC_ARCADE") {
    const neb1 = ctx.createRadialGradient(w * 0.2, h * 0.25, 10, w * 0.2, h * 0.25, w * 0.38);
    neb1.addColorStop(0, "rgba(56, 189, 248, 0.16)");
    neb1.addColorStop(1, "rgba(56, 189, 248, 0)");
    ctx.fillStyle = neb1;
    ctx.fillRect(0, 0, w, h);
    const neb2 = ctx.createRadialGradient(w * 0.82, h * 0.65, 10, w * 0.82, h * 0.65, w * 0.35);
    neb2.addColorStop(0, "rgba(168, 85, 247, 0.18)");
    neb2.addColorStop(1, "rgba(168, 85, 247, 0)");
    ctx.fillStyle = neb2;
    ctx.fillRect(0, 0, w, h);
  } else if (theme.id === "STAR_GUARDIAN") {
    const aura = ctx.createRadialGradient(w * 0.5, h * 0.85, 20, w * 0.5, h * 0.85, w * 0.55);
    aura.addColorStop(0, "rgba(90, 84, 232, 0.22)");
    aura.addColorStop(1, "rgba(90, 84, 232, 0)");
    ctx.fillStyle = aura;
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = "rgba(165, 180, 252, 0.08)";
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.arc(w / 2, h, h * 0.55, Math.PI, 0);
    ctx.stroke();
  } else {
    const sun = ctx.createRadialGradient(w * 0.85, h * 0.16, 6, w * 0.85, h * 0.16, 95);
    sun.addColorStop(0, "rgba(253, 224, 71, 0.28)");
    sun.addColorStop(1, "rgba(253, 224, 71, 0)");
    ctx.fillStyle = sun;
    ctx.fillRect(0, 0, w, h);
    const drift = reducedMotion ? 0 : (timeSec * 14) % (w + 160);
    drawCloud(ctx, ((w * 0.15 + drift) % (w + 160)) - 80, h * 0.22, 1.1);
    drawCloud(ctx, ((w * 0.65 + drift * 0.7) % (w + 160)) - 80, h * 0.42, 0.9);
  }

  const speedFactor = reducedMotion ? 0 : isOverdrive ? 2.8 : 1;
  for (const s of stars) {
    s.y = (s.y + (s.speed * speedFactor * dt) / Math.max(h, 1)) % 1;
    const twinkle = reducedMotion ? 1 : 0.72 + Math.sin(timeSec * 2.5 + s.phase) * 0.28;
    ctx.globalAlpha = s.alpha * twinkle;
    ctx.fillStyle = theme.id === "SKY_BALLOON" ? "#fef9c3" : "#e2e8f0";
    ctx.beginPath();
    ctx.arc(s.x * w, s.y * h, s.r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

export function drawThemeTurret(
  ctx: CanvasRenderingContext2D,
  themeId: ShooterThemeId,
  x: number,
  y: number,
  angle: number,
  muzzleFlash: number,
  timeSec: number,
): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle + Math.PI / 2);

  if (themeId === "COSMIC_ARCADE") {
    const flame = 8 + Math.sin(timeSec * 36) * 3;
    ctx.fillStyle = "#38bdf8";
    ctx.fillRect(-11, 10, 4, flame);
    ctx.fillRect(7, 10, 4, flame);
    ctx.fillStyle = "#6366f1";
    ctx.beginPath();
    ctx.moveTo(0, -22);
    ctx.lineTo(16, 12);
    ctx.lineTo(0, 6);
    ctx.lineTo(-16, 12);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = "#e2e8f0";
    ctx.lineWidth = 1.5;
    ctx.stroke();
  } else {
    ctx.fillStyle = themeId === "SKY_BALLOON" ? "#fbbf24" : "#818cf8";
    ctx.beginPath();
    ctx.moveTo(0, -20);
    ctx.lineTo(10, 6);
    ctx.lineTo(-10, 6);
    ctx.closePath();
    ctx.fill();
  }

  if (muzzleFlash > 0) {
    ctx.fillStyle = "#ffffff";
    ctx.beginPath();
    ctx.arc(0, -23, 5 + muzzleFlash * 40, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}
