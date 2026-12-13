import { z } from "zod";
export const wordSchema = z.object({
  lemma: z.string(),
  ipa: z.string(),
  senses: z.array(z.object({ meaningVi: z.string() })),
});
export const deckSchema = z.object({
  title: z.string(),
  description: z.string(),
  level: z.string(),
});
export const topicSchema = z.object({ name: z.string(), slug: z.string() });
export const lessonSchema = z.object({
  title: z.string(),
  blocks: z.array(z.object({})),
});
export const questionSchema = z.object({
  prompt: z.string(),
  options: z.array(z.string()),
  correctIndex: z.number(),
});
export const groupSchema = z.object({
  title: z.string(),
  partNumber: z.number(),
});
export const practiceSetSchema = z.object({
  title: z.string(),
  category: z.string(),
});
