import type { EnemyKind, ShooterThemeChoice, ShooterThemeId } from "../types/typing-shooter";

export interface ThemeMeta {
  id: ShooterThemeId;
  label: string;
  shortDesc: string;
  showMascot: boolean;
  beamColor: string;
  overdriveBeamColor: string;
  palettes: [string, string][];
}

export interface StarDot {
  x: number;
  y: number;
  r: number;
  speed: number;
  alpha: number;
}

export const SHOOTER_THEMES: Record<ShooterThemeId, ThemeMeta> = {
  STAR_GUARDIAN: {
    id: "STAR_GUARDIAN",
    label: "Hộ vệ Linh vật",
    shortDesc: "Đài thiên văn đêm sao, tinh thể từ vựng & linh vật MasterEnglish.",
    showMascot: true,
    beamColor: "#818cf8",
    overdriveBeamColor: "#d8ff66",
    palettes: [
      ["#0e1329", "#1d2252"],
      ["#161238", "#2d1f66"],
      ["#0c1e33", "#153d5c"],
      ["#241335", "#4c1d4b"],
    ],
  },
  COSMIC_ARCADE: {
    id: "COSMIC_ARCADE",
    label: "Chiến hạm Ngân hà",
    shortDesc: "Tinh vân đổi sắc theo Wave, chiến hạm cánh kép & phi đội tàu.",
    showMascot: false,
    beamColor: "#38bdf8",
    overdriveBeamColor: "#facc15",
    palettes: [
      ["#090d1e", "#16213e"],
      ["#140d2b", "#291854"],
      ["#091b24", "#123847"],
      ["#260e1f", "#4c1434"],
    ],
  },
  SKY_BALLOON: {
    id: "SKY_BALLOON",
    label: "Xạ thủ Bầu trời",
    shortDesc: "Khinh khí cầu & máy bay giấy lượn nhẹ qua nền trời chuyển sắc.",
    showMascot: true,
    beamColor: "#fbbf24",
    overdriveBeamColor: "#34d399",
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

export function createStarfield(count = 54): StarDot[] {
  return Array.from({ length: count }, (_, idx) => {
    const layer = (idx % 3) + 1;
    return {
      x: Math.random(),
      y: Math.random(),
      r: layer * 0.75 + 0.4,
      speed: layer * 14,
      alpha: 0.25 + layer * 0.2,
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
  const colorMap: Record<EnemyKind, string> = {
    SCOUT: "#38bdf8",
    CRUISER: "#a78bfa",
    CIPHER: "#94a3b8",
    CARRIER: "#fb7185",
    SUPPLY_DRONE: "#fbbf24",
  };
  const mainColor = colorMap[kind];

  if (themeId === "STAR_GUARDIAN") {
    const sides = kind === "CARRIER" ? 8 : kind === "CRUISER" ? 6 : 4;
    const r = kind === "CARRIER" ? 21 : kind === "CRUISER" ? 17 : 14;
    ctx.fillStyle = mainColor;
    ctx.globalAlpha = kind === "CIPHER" ? 0.65 : 0.92;
    drawPolygon(ctx, cx, cy, r, r * 1.08, sides);
    ctx.fill();
    ctx.globalAlpha = 1;
    ctx.strokeStyle = "#f8fafc";
    ctx.lineWidth = 1.6;
    ctx.stroke();
    ctx.fillStyle = "#ffffff";
    ctx.beginPath();
    ctx.arc(cx, cy, r * 0.34, 0, Math.PI * 2);
    ctx.fill();
    return canvas;
  }

  if (themeId === "COSMIC_ARCADE") {
    ctx.fillStyle = mainColor;
    ctx.globalAlpha = kind === "CIPHER" ? 0.55 : 0.95;
    ctx.beginPath();
    if (kind === "CARRIER") {
      ctx.moveTo(cx, cy + 20);
      ctx.lineTo(cx - 24, cy - 6);
      ctx.lineTo(cx - 12, cy - 18);
      ctx.lineTo(cx + 12, cy - 18);
      ctx.lineTo(cx + 24, cy - 6);
    } else if (kind === "CRUISER") {
      ctx.moveTo(cx, cy + 18);
      ctx.lineTo(cx - 19, cy - 10);
      ctx.lineTo(cx - 6, cy - 16);
      ctx.lineTo(cx + 6, cy - 16);
      ctx.lineTo(cx + 19, cy - 10);
    } else {
      ctx.moveTo(cx, cy + 16);
      ctx.lineTo(cx - 14, cy - 12);
      ctx.lineTo(cx, cy - 6);
      ctx.lineTo(cx + 14, cy - 12);
    }
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = "#e2e8f0";
    ctx.lineWidth = 1.4;
    ctx.stroke();
    ctx.fillStyle = "#f8fafc";
    ctx.beginPath();
    ctx.arc(cx, cy - 2, 3.5, 0, Math.PI * 2);
    ctx.fill();
    return canvas;
  }

  // SKY_BALLOON
  if (kind === "SCOUT") {
    // Paper plane
    ctx.fillStyle = "#f8fafc";
    ctx.beginPath();
    ctx.moveTo(cx, cy + 15);
    ctx.lineTo(cx - 16, cy - 12);
    ctx.lineTo(cx, cy - 5);
    ctx.lineTo(cx + 16, cy - 12);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = "#38bdf8";
    ctx.lineWidth = 1.5;
    ctx.stroke();
  } else {
    const r = kind === "CARRIER" ? 19 : 15;
    ctx.fillStyle = mainColor;
    ctx.beginPath();
    ctx.arc(cx, cy - 4, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "#ffffff";
    ctx.lineWidth = 1.6;
    ctx.stroke();
    ctx.strokeStyle = "rgba(255,255,255,0.7)";
    ctx.beginPath();
    ctx.moveTo(cx - 6, cy + r - 6);
    ctx.lineTo(cx - 4, cy + r + 4);
    ctx.moveTo(cx + 6, cy + r - 6);
    ctx.lineTo(cx + 4, cy + r + 4);
    ctx.stroke();
    ctx.fillStyle = "#78350f";
    ctx.fillRect(cx - 6, cy + r + 4, 12, 6);
  }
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

export function drawThemeBackground(
  ctx: CanvasRenderingContext2D,
  theme: ThemeMeta,
  w: number,
  h: number,
  wave: number,
  stars: StarDot[],
  dt: number,
  isOverdrive: boolean,
  reducedMotion: boolean,
): void {
  const [topColor, bottomColor] = theme.palettes[(wave - 1) % theme.palettes.length];
  const grad = ctx.createLinearGradient(0, 0, 0, h);
  grad.addColorStop(0, topColor);
  grad.addColorStop(1, bottomColor);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);

  const speedFactor = reducedMotion ? 0 : isOverdrive ? 2.8 : 1;
  for (const s of stars) {
    s.y = (s.y + (s.speed * speedFactor * dt) / Math.max(h, 1)) % 1;
    ctx.globalAlpha = s.alpha;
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
