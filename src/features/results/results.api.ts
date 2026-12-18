import { z } from "zod";
import { requestJson } from "@/lib/http/http";
import { toApiResult, type ApiResult } from "@/lib/http/result";

const grammarTopicProgressSchema = z.array(
  z.object({
    topicId: z.string(),
    name: z.string(),
  })
);

export type GrammarTopicProgress = z.infer<
  typeof grammarTopicProgressSchema
>[number];

export async function fetchGrammarTopicsProgress(
  signal?: AbortSignal
): Promise<ApiResult<GrammarTopicProgress[]>> {
  const outcome = await requestJson<GrammarTopicProgress[]>(
    "/api/v1/grammar/progress/topics",
    {
      signal,
      validate: (v) => grammarTopicProgressSchema.safeParse(v).success,
    }
  );
  return toApiResult(outcome);
}
