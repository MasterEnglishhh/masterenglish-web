import { sanitizeTargetWord } from "../typing-shooter-utils.ts";
import type { GameWordItem } from "../../types/vocab-games.ts";
import type { WordSenseCardDto } from "../../types/vocabulary.ts";

/**
 * Chuẩn hóa thẻ từ vựng từ deck thành dữ liệu dùng chung cho cả 3 game Arcade.
 */
export function normalizeGameWords(cards: WordSenseCardDto[]): GameWordItem[] {
  const seen = new Set<string>();
  const result: GameWordItem[] = [];

  for (const card of cards) {
    const normalized = sanitizeTargetWord(card.lemma);
    if (normalized.length < 2 || normalized.length > 24) continue;
    if (seen.has(normalized)) continue;
    seen.add(normalized);

    result.push({
      wordSenseId: card.wordSenseId,
      headword: card.lemma,
      normalizedWord: normalized,
      meaningVi: card.meaningVi,
      ipa: card.ipa,
      partOfSpeech: card.partOfSpeech,
      audioUrl: card.audioUrl,
      exampleEn: card.examples?.[0]?.exampleEn ?? null,
    });
  }
  return result;
}

/**
 * Chọn đáp án nhiễu không trùng nghĩa tiếng Việt và không trùng từ gốc.
 * Ưu tiên các từ có cùng từ loại (partOfSpeech).
 */
export function pickDistractors(
  target: GameWordItem,
  pool: GameWordItem[],
  count: number,
): GameWordItem[] {
  const candidates = pool.filter(
    (w) =>
      w.wordSenseId !== target.wordSenseId &&
      w.meaningVi.trim().toLowerCase() !== target.meaningVi.trim().toLowerCase(),
  );

  const samePos = candidates.filter((w) => w.partOfSpeech === target.partOfSpeech);
  const otherPos = candidates.filter((w) => w.partOfSpeech !== target.partOfSpeech);
  const ordered = [...shuffleArray(samePos), ...shuffleArray(otherPos)];

  const picked: GameWordItem[] = [];
  const usedMeanings = new Set<string>([target.meaningVi.trim().toLowerCase()]);

  for (const item of ordered) {
    const key = item.meaningVi.trim().toLowerCase();
    if (usedMeanings.has(key)) continue;
    usedMeanings.add(key);
    picked.push(item);
    if (picked.length >= count) break;
  }
  return picked;
}

/**
 * Tạo câu điền từ vào chỗ trống (_____) từ exampleEn nếu chứa headword.
 */
export function buildClozeSentence(word: GameWordItem): string | null {
  if (!word.exampleEn) return null;
  const escaped = word.normalizedWord.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const re = new RegExp(`\\b${escaped}\\b`, "i");
  if (!re.test(word.exampleEn)) return null;
  return word.exampleEn.replace(re, "_____");
}

export function shuffleArray<T>(items: T[]): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}
