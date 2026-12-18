import { z } from "zod";
import type { AttemptHistory } from "@/features/practice";

export const difficultyLabel: Record<string, string> = {
  EASY: "Dễ",
  MEDIUM: "Vừa",
  HARD: "Khó",
};

export const difficultyBadgeTone: Record<string, string> = {
  EASY: "border-transparent bg-mint text-success-ink",
  MEDIUM: "border-transparent bg-peach text-[#7c3f14]",
  HARD: "border-transparent bg-danger-soft text-danger-ink",
};

export const partFilterChips = [
  { value: "", label: "Tất cả" },
  { value: "0", label: "Full Test (Nhiều Part)" },
  { value: "1", label: "Part 1" },
  { value: "2", label: "Part 2" },
  { value: "3", label: "Part 3" },
  { value: "4", label: "Part 4" },
  { value: "5", label: "Part 5" },
  { value: "6", label: "Part 6" },
  { value: "7", label: "Part 7" },
] as const;

export const practiceTimeOptions = [
  5, 10, 15, 20, 30, 45, 60, 90, 120,
] as const;

const toeicQuerySchema = z.object({
  q: z.string().max(100).catch(""),
  part: z.enum(["", "0", "1", "2", "3", "4", "5", "6", "7"]).catch(""),
  difficulty: z.enum(["", "EASY", "MEDIUM", "HARD"]).catch(""),
  page: z
    .string()
    .regex(/^\d+$/)
    .transform((v) => Math.min(Number(v), 100000))
    .catch(0),
});

export type ToeicCatalogQuery = z.infer<typeof toeicQuerySchema>;

export function parseToeicCatalogQuery(
  params: URLSearchParams
): ToeicCatalogQuery {
  return toeicQuerySchema.parse({
    q: params.get("q") ?? "",
    part: params.get("part") ?? "",
    difficulty: params.get("difficulty") ?? "",
    page: params.get("page") ?? "0",
  });
}

export function formatDuration(seconds: number | null | undefined): string {
  if (typeof seconds !== "number" || !Number.isFinite(seconds) || seconds < 0) {
    return "—";
  }
  const rounded = Math.round(seconds);
  if (rounded < 60) return `${rounded} giây`;
  const mins = Math.floor(rounded / 60);
  const secs = rounded % 60;
  return secs > 0 ? `${mins} phút ${secs} giây` : `${mins} phút`;
}

export function formatAttemptModeAndParts(item: AttemptHistory): string {
  if (item.attemptMode === "EXAM") return "Full test";
  const parts = Array.isArray(item.partNumbers)
    ? [...item.partNumbers].sort((a, b) => a - b)
    : [];
  if (parts.length > 0) {
    return `Luyện tập · Part ${parts.join(", ")}`;
  }
  return "Luyện tập";
}
