import type { ShooterThemeId } from "../model/typing-shooter";
import {
  createOceanSprites,
  drawMascotSubmarine,
  drawOceanBackground,
} from "./ocean-net";
import {
  createOtherThemeSprites,
  drawOtherBackground,
  drawOtherTurret,
} from "./other-themes";
import type { ThemeMeta, ThemeSprites, WaterBubble } from "./types";

export { createBubbles, createThemeQueue, SHOOTER_THEMES } from "./types";
export { createColorfulFishVariants } from "./ocean-net";
export type { ThemeMeta, ThemeSprites, WaterBubble } from "./types";

export function createThemeSprites(themeId: ShooterThemeId): ThemeSprites {
  if (themeId === "FISH_CATCH") return createOceanSprites();
  return createOtherThemeSprites(themeId);
}

export function drawThemeBackground(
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
  if (theme.id === "FISH_CATCH") {
    drawOceanBackground(
      ctx,
      theme,
      w,
      h,
      wave,
      bubbles,
      dt,
      timeSec,
      isOverdrive,
      reducedMotion,
      bgImg
    );
  } else {
    drawOtherBackground(
      ctx,
      theme,
      w,
      h,
      wave,
      bubbles,
      dt,
      timeSec,
      isOverdrive,
      reducedMotion,
      bgImg
    );
  }
}

export function drawThemeTurret(
  ctx: CanvasRenderingContext2D,
  themeId: ShooterThemeId,
  x: number,
  y: number,
  angle: number,
  recoilPx: number,
  muzzleFlash: number,
  movePhase: number,
  timeSec: number
): void {
  if (themeId === "FISH_CATCH") {
    drawMascotSubmarine(ctx, x, y, angle, recoilPx, muzzleFlash, movePhase);
  } else {
    drawOtherTurret(
      ctx,
      themeId,
      x,
      y,
      angle,
      recoilPx,
      muzzleFlash,
      movePhase,
      timeSec
    );
  }
}
