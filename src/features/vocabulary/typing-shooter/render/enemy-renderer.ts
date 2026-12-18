import { DEFENSE_LINE_X } from "../engine/typing-shooter-engine";
import { createColorfulFishVariants, createThemeSprites } from "./index";
import type {
  ShooterEnemy,
  ShooterMode,
  ShooterThemeId,
} from "../model/typing-shooter";
import { drawEnemyBadgesAndTiles } from "./shooter-effects";
export function createEnemyRenderer(
  ctx: CanvasRenderingContext2D,
  themeId: ShooterThemeId,
  mode: ShooterMode,
  reducedMotion: boolean
) {
  const sprites = createThemeSprites(themeId);
  const colorfulFish =
    themeId === "FISH_CATCH" ? createColorfulFishVariants() : null;
  const drawReticle = (cx: number, cy: number, pulse: number) => {
    const r = 27 + Math.sin(pulse * 6) * 2;
    const arm = 8;
    ctx.strokeStyle = "#fde047";
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(cx - r, cy - r + arm);
    ctx.lineTo(cx - r, cy - r);
    ctx.lineTo(cx - r + arm, cy - r);
    ctx.moveTo(cx + r - arm, cy - r);
    ctx.lineTo(cx + r, cy - r);
    ctx.lineTo(cx + r, cy - r + arm);
    ctx.moveTo(cx - r, cy + r - arm);
    ctx.lineTo(cx - r, cy + r);
    ctx.lineTo(cx - r + arm, cy + r);
    ctx.moveTo(cx + r - arm, cy + r);
    ctx.lineTo(cx + r, cy + r);
    ctx.lineTo(cx + r, cy + r - arm);
    ctx.stroke();
  };

  const drawEnemy = (
    enemy: ShooterEnemy,
    isLocked: boolean,
    w: number,
    timeSec: number
  ) => {
    const word = enemy.word.normalizedWord;
    const swimAmp = reducedMotion ? 0 : themeId === "FISH_CATCH" ? 6.5 : 3.5;
    const swimFreq = themeId === "FISH_CATCH" ? 3.2 : 2.4;
    const swimY = Math.sin(timeSec * swimFreq + enemy.id) * swimAmp;
    const tilt = reducedMotion
      ? 0
      : Math.cos(timeSec * swimFreq + enemy.id) * 0.12;
    const shakeX =
      enemy.shakeRemainingMs > 0
        ? Math.sin(enemy.shakeRemainingMs * 0.25) * 4
        : 0;

    const tileW = 18;
    const gap = 3;
    const totalTilesW = word.length * (tileW + gap) - gap;
    const cardW = Math.max(totalTilesW + 14, 84);
    const centerX = Math.max(
      DEFENSE_LINE_X + cardW / 2 + 6,
      Math.min(enemy.x + enemy.knockbackOffset, w - cardW / 2 - 8)
    );
    const spriteY = enemy.y - 12 + swimY;

    ctx.fillStyle = "rgba(0, 0, 0, 0.22)";
    ctx.beginPath();
    ctx.ellipse(
      centerX,
      spriteY + 19,
      enemy.kind === "CARRIER" ? 30 : 20,
      5.5,
      0,
      0,
      Math.PI * 2
    );
    ctx.fill();

    const frameIdx = reducedMotion
      ? 0
      : Math.floor(timeSec * 6.5 + enemy.id) % 2;
    const sprite =
      colorfulFish && enemy.kind === "SCOUT"
        ? colorfulFish.scout[enemy.id % colorfulFish.scout.length][frameIdx]
        : colorfulFish && enemy.kind === "CRUISER"
          ? colorfulFish.cruiser[enemy.id % colorfulFish.cruiser.length][
              frameIdx
            ]
          : sprites[enemy.kind][frameIdx];
    const drawSize = enemy.kind === "CARRIER" ? 86 : 64;

    ctx.save();
    ctx.translate(centerX, spriteY);
    ctx.rotate(tilt);
    if (enemy.flashRemainingMs > 0) ctx.globalAlpha = 0.65;
    ctx.drawImage(sprite, -drawSize / 2, -drawSize / 2, drawSize, drawSize);
    ctx.restore();
    ctx.globalAlpha = 1;

    if (isLocked) drawReticle(centerX, spriteY, timeSec);

    drawEnemyBadgesAndTiles(ctx, {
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
    });
  };

  return drawEnemy;
}
