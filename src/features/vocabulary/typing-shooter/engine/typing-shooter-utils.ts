import type { ShooterDifficulty } from "../model/typing-shooter";

export const LANES = 5;
export const DEFENSE_LINE_X = 48;
export const MAX_SHIELDS = 5;
export const EMP_CHARGE_MAX = 30;
export const OVERDRIVE_STREAK = 35;

export const DIFFICULTY_SPEED_FACTOR: Record<ShooterDifficulty, number> = {
  RELAXED: 0.38,
  STANDARD: 0.5,
  HARD: 0.7,
};

/**
 * Chuẩn hóa từ vựng từ deck để người chơi gõ chính xác trên bàn phím EN.
 * Loại bỏ phần chú thích trong ngoặc đơn như "(v.)", "(n.)" và khoảng trắng thừa.
 */
export function sanitizeTargetWord(raw: string): string {
  return raw
    .replace(/\([^)]*\)/g, " ")
    .replace(/[^a-zA-Z\s'-]/g, "")
    .replace(/\s+/g, " ")
    .trim()
    .toLowerCase();
}

export function getComboMultiplier(combo: number): number {
  if (combo >= 80) return 4;
  if (combo >= 50) return 3;
  if (combo >= 25) return 2;
  if (combo >= 10) return 1.5;
  return 1;
}

export function getNextComboMilestone(combo: number): number | null {
  if (combo < 10) return 10;
  if (combo < 25) return 25;
  if (combo < 50) return 50;
  if (combo < 80) return 80;
  return null;
}

export function shuffleArray<T>(items: readonly T[]): T[] {
  const result = [...items];
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}

export function calculateWpm(
  correctKeystrokes: number,
  elapsedMs: number
): number {
  if (elapsedMs <= 0 || correctKeystrokes <= 0) return 0;
  const minutes = Math.max(elapsedMs / 60000, 1 / 60);
  return Math.round(correctKeystrokes / 5 / minutes);
}

export function calculateAccuracy(
  correctKeystrokes: number,
  totalKeystrokes: number
): number {
  if (totalKeystrokes <= 0) return 100;
  return Math.round((correctKeystrokes / totalKeystrokes) * 100);
}
