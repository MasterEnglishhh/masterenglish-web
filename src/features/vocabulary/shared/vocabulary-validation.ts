import { z } from "zod";
import { isRecord, isPageResponse } from "@/lib/http/api-validation";

const text = (v: unknown) => typeof v === "string";
const nullableText = (v: unknown) => v === null || text(v);
const numeric = (v: unknown) => typeof v === "number" && Number.isFinite(v);
const date = (v: unknown) =>
  text(v) && Number.isFinite(Date.parse(v as string));
const rating = (v: unknown) => v === "AGAIN" || v === "HARD" || v === "GOOD";
const exampleSchema = z.object({
  exampleEn: z.string(),
  exampleVi: z.string().nullable(),
});
const example = (v: unknown) => exampleSchema.safeParse(v).success;
const sense = z.object({
  id: z.string(),
  partOfSpeech: z.string(),
  cefrLevel: z.string(),
  meaningVi: z.string(),
});
const wordSchema = z.object({
  id: z.string(),
  lemma: z.string(),
  ipa: z.string().nullable(),
  audioUrl: z.string().nullable(),
  senses: z.array(sense),
});
const word = (v: unknown) => wordSchema.safeParse(v).success;
const detailSchema = wordSchema.extend({
  senses: z.array(sense.extend({ examples: z.array(exampleSchema) })),
});
const detail = (v: unknown) => detailSchema.safeParse(v).success;
const deckSchema = z.object({
  id: z.string(),
  title: z.string(),
  description: z.string().nullable(),
  level: z.string().nullable(),
  cardCount: z.number(),
});
const deck = (v: unknown) => deckSchema.safeParse(v).success;
const progress = (v: unknown) =>
  isRecord(v) &&
  [v.repetitions, v.intervalDays, v.easeFactor, v.version].every(numeric) &&
  date(v.dueAt);
const card = (v: unknown) =>
  isRecord(v) &&
  [
    v.wordSenseId,
    v.wordId,
    v.wordRevisionId,
    v.lemma,
    v.partOfSpeech,
    v.cefrLevel,
    v.meaningVi,
  ].every(text) &&
  nullableText(v.ipa) &&
  nullableText(v.audioUrl) &&
  Array.isArray(v.examples) &&
  v.examples.every(example) &&
  typeof v.isSaved === "boolean" &&
  (v.progress === null || progress(v.progress));

export function isVocabularyResponse(path: string, value: unknown): boolean {
  const url = path.split("?")[0];
  if (url.endsWith("/ticket"))
    return (
      isRecord(value) &&
      text(value.url) &&
      /^https:\/\//i.test(value.url as string)
    );
  if (url.endsWith("/saved-senses"))
    return Array.isArray(value) && value.every(text);
  if (url.endsWith("/reviews/due"))
    return (
      isRecord(value) &&
      numeric(value.totalDue) &&
      Array.isArray(value.cards) &&
      value.cards.every(card)
    );
  if (url.endsWith("/reviews/history"))
    return isPageResponse(
      value,
      (v) =>
        isRecord(v) &&
        text(v.reviewId) &&
        nullableText(v.lemma) &&
        nullableText(v.meaningVi) &&
        rating(v.rating) &&
        date(v.reviewedAt) &&
        date(v.nextDueAt)
    );
  if (url.endsWith("/progress"))
    return (
      isRecord(value) &&
      [
        value.studiedSenses,
        value.masteredSenses,
        value.dueNow,
        value.savedSenses,
        value.totalReviews,
        value.reviewsLast7Days,
      ].every(numeric)
    );
  if (url.endsWith("/reviews"))
    return (
      isRecord(value) &&
      text(value.reviewId) &&
      rating(value.rating) &&
      [
        value.repetitions,
        value.intervalDays,
        value.easeFactor,
        value.progressVersion,
      ].every(numeric) &&
      date(value.nextDueAt)
    );
  if (/\/decks\/[^/]+\/words$/.test(url)) return isPageResponse(value, card);
  if (url.endsWith("/decks")) return isPageResponse(value, deck);
  if (/\/decks\/[^/]+$/.test(url))
    return deck(value) && isRecord(value) && text(value.publishedRevisionId);
  if (url.endsWith("/words")) return isPageResponse(value, word);
  if (/\/words\/[^/]+$/.test(url)) return detail(value);
  if (url.endsWith("/saved-words"))
    return isPageResponse(
      value,
      (v) =>
        isRecord(v) &&
        [
          v.wordSenseId,
          v.wordId,
          v.lemma,
          v.partOfSpeech,
          v.cefrLevel,
          v.meaningVi,
        ].every(text)
    );
  return true; // Các thao tác lưu/bỏ lưu trả 204, không có DTO đọc.
}
