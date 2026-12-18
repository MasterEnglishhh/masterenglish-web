import type { EnemyKind, ShooterThemeId } from "../model/typing-shooter";

export type SpritePair = [HTMLCanvasElement, HTMLCanvasElement];
export type ThemeSprites = Record<EnemyKind, SpritePair>;

export interface WaterBubble {
  x: number;
  y: number;
  r: number;
  speed: number;
  alpha: number;
  phase: number;
}

export interface ThemeMeta {
  id: ShooterThemeId;
  label: string;
  beamColor: string;
  overdriveBeamColor: string;
  useCaptureNet: boolean;
  bgImagePath: string;
  palettes: [string, string][];
}

export const SHOOTER_THEMES: Record<ShooterThemeId, ThemeMeta> = {
  FISH_CATCH: {
    id: "FISH_CATCH",
    label: "Đại dương Bắt cá",
    beamColor: "#2dd4bf",
    overdriveBeamColor: "#fde047",
    useCaptureNet: true,
    bgImagePath: "/games/word-strike/bg-fish-catch.webp",
    palettes: [
      ["#0284c7", "#0369a1"],
      ["#0891b2", "#0e7490"],
      ["#0ea5e9", "#075985"],
      ["#1d4ed8", "#0f3a6d"],
    ],
  },
  SKY_HUNT: {
    id: "SKY_HUNT",
    label: "Bắn chim Bầu trời",
    beamColor: "#fbbf24",
    overdriveBeamColor: "#fef08a",
    useCaptureNet: false,
    bgImagePath: "/games/word-strike/bg-sky-hunt.webp",
    palettes: [
      ["#4c1d4b", "#f97316"],
      ["#3b1c47", "#be4b69"],
      ["#29204e", "#7c3aed"],
      ["#123254", "#2563eb"],
    ],
  },
  RUN_AND_SHOOT: {
    id: "RUN_AND_SHOOT",
    label: "Thảo nguyên Truy đuổi",
    beamColor: "#fb923c",
    overdriveBeamColor: "#fde047",
    useCaptureNet: false,
    bgImagePath: "/games/word-strike/bg-run-shoot.webp",
    palettes: [
      ["#1e3a2f", "#3f6212"],
      ["#1a2e25", "#4d7c0f"],
      ["#27272a", "#3f6212"],
      ["#2b1e1c", "#422a24"],
    ],
  },
};

export function createThemeQueue(
  previousLast?: ShooterThemeId
): ShooterThemeId[] {
  const order: ShooterThemeId[] = ["FISH_CATCH", "SKY_HUNT", "RUN_AND_SHOOT"];
  for (let i = order.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [order[i], order[j]] = [order[j], order[i]];
  }
  if (previousLast && order[0] === previousLast) {
    order.push(order.shift()!);
  }
  return order;
}

export function createBubbles(count = 48): WaterBubble[] {
  return Array.from({ length: count }, (_, idx) => {
    const layer = (idx % 3) + 1;
    return {
      x: Math.random(),
      y: Math.random(),
      r: layer * 1.1 + 0.8,
      speed: layer * 16,
      alpha: 0.16 + layer * 0.1,
      phase: Math.random() * Math.PI * 2,
    };
  });
}

export function makeRetinaCanvas(
  size = 96
): [HTMLCanvasElement, CanvasRenderingContext2D | null] {
  const canvas = document.createElement("canvas");
  canvas.width = size * 2;
  canvas.height = size * 2;
  const ctx = canvas.getContext("2d");
  if (ctx) ctx.scale(2, 2);
  return [canvas, ctx];
}
